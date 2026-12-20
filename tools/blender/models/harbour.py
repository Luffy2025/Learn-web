"""Harbour extras for the Explore world (docs/design/EXPLORE_WORLD_PRD.md,
Beach & Harbor and River & Lake: the picture's two things not done). A
Model Script: see docs/BLENDER.md. Makes:

  swan           a white swan sitting on the water: a plump body, wings
                 folded and raised a little, a curving neck, an orange beak
                 with its black knob. 0.8 m to the top of its head (the game
                 sizes animals to their "tall": animal.swan in
                 js/world/render/animals.js). Its bottom is the waterline.
                 Facing -y (the game's +z, the way animals walk).
  harbour_kiosk  a seaside kiosk, 3.6 m (docs/SIZES.md: a kiosk 3 to 4 m): sky
                 blue planks, white corners, a serving window with a counter
                 and a blue-and-white striped awning, a sign with a fish and an
                 ice cream, a coral tiled roof, a side door 2 m high, a life
                 ring, crates and a coil of rope (kit.kiosk; where you can't
                 walk comes from its code piece in js/world/render/kits.js).

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 harbour
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()


def lin(hex_colour):
    return tuple(k.colour(hex_colour)[:3])


# ---------------------------------------------------------------------------
# The swan

def swan():
    k.empty_scene()
    white = k.material("swan_white", "#FBFAF6", "cloth", rough=0.8)
    shade = k.material("swan_shade", "#E6E3DC", "cloth", rough=0.85)
    beak = k.material("swan_beak", "#F08A2C", "ceramic", rough=0.5)
    black = k.material("swan_black", "#24232A", "ceramic", rough=0.5)
    # the body: a plump egg, flat underneath (the water), fuller at the back
    k.lathe([(0.0, 0.0), (0.16, 0.0), (0.2, 0.05), (0.2, 0.1), (0.16, 0.16), (0.08, 0.2), (0.0, 0.21)], white,
            at=(0, 0.04, 0), sides=14, rot=(0, 0, 0)).scale = (1.0, 1.55, 1.0)
    # the tail: a little upturned point at the back
    k.lathe([(0.0, 0.0), (0.09, 0.0), (0.05, 0.1), (0.0, 0.13)], white, at=(0, 0.33, 0.07), sides=8, rot=(-1.1, 0, 0))
    # the wings: folded along the sides, raised a little at the back
    for sx in (-1, 1):
        k.sphere(0.13, shade, at=(sx * 0.13, 0.1, 0.15), segments=10, rings=6, scale=(0.45, 1.75, 0.6), rot=(0.25, sx * 0.25, 0))
    # the neck: an S from the front of the body up to the head
    neck = [(0, -0.2, 0.12), (0, -0.25, 0.25), (0, -0.24, 0.4), (0, -0.2, 0.52), (0, -0.2, 0.62), (0, -0.24, 0.7)]
    k.tube(neck, [0.07, 0.055, 0.045, 0.042, 0.043, 0.045], white, sides=10, up=(1, 0, 0))  # (up across the neck: it never twists)
    # the head, the beak with its black knob, eyes
    k.sphere(0.055, white, at=(0, -0.27, 0.72), segments=12, rings=8, scale=(0.85, 1.25, 0.9))
    k.lathe([(0.0, 0.0), (0.024, 0.0), (0.014, 0.08), (0.0, 0.1)], beak, at=(0, -0.32, 0.705), sides=8, rot=(math.pi / 2 + 0.35, 0, 0))
    k.sphere(0.017, black, at=(0, -0.325, 0.722), segments=8, rings=5, scale=(0.9, 1.0, 1.1))
    for sx in (-1, 1):
        k.sphere(0.008, black, at=(sx * 0.036, -0.3, 0.74), segments=8, rings=5)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("swan", opts, budget=1500, smooth_angle=50, keep_origin=True)


# ---------------------------------------------------------------------------
# The harbour kiosk

def plank_picture(name, tone):
    """Painted boards, side by side across the picture (across a wall), a dark line between."""
    rng = random.Random(3)
    c = k.Canvas(128)
    c.fill(tuple(v * 0.7 for v in tone))
    for i in range(4):
        t = rng.uniform(-0.03, 0.03)
        y0 = i * 32
        c.img[y0 + 2:y0 + 31, :, :3] = np.array([v + t for v in tone], np.float32)
        for _ in range(6):  # (a little grain)
            x = rng.uniform(0, 128)
            c.stroke(x, y0 + rng.uniform(8, 24), x + rng.uniform(20, 50), y0 + rng.uniform(8, 24), 1.5, 1.5, tuple(v * 0.94 for v in tone), soft=3)
    return k.picture_material(name, c.image(name), cutout=False, rough=0.85, two_sided=False)


V0, V1 = 0.32, 0.68  # (the sign's picture: the band of it the board shows)


def sign_picture(name):
    """A cream board: a blue fish and an ice cream, a blue border. The board
    shows only the picture's middle band (V0 to V1: it's 2.76 times as wide as
    it's high), so everything is painted in there."""
    S = 256
    c = k.Canvas(S)
    c.fill(lin("#FBF1DC"))
    blue, deep = lin("#4E8FD1"), lin("#2F5F9E")
    y0, y1 = int(V0 * S), int(V1 * S)
    c.img[y0:y0 + 6, :, :3] = c.img[y1 - 6:y1, :, :3] = np.array(blue, np.float32)
    c.img[:, :6, :3] = c.img[:, -6:, :3] = np.array(blue, np.float32)
    # the fish: an oval body, a tail, an eye
    c.oval(90, 128, 46, 26, blue)
    c.stroke(132, 128, 160, 150, 4, 30, blue)
    c.stroke(132, 128, 160, 106, 4, 30, blue)
    c.disc(72, 134, 5, lin("#FFFFFF"))
    c.disc(72, 134, 2.5, deep)
    # the ice cream: a cone and two scoops
    cone = lin("#E3A75A")
    for i in range(10):
        w = 22 - i * 2.1
        c.stroke(205 - w / 2, 126 - i * 3.2, 205 + w / 2, 126 - i * 3.2, 4, 4, cone)
    c.disc(205, 134, 13, lin("#F6A3C1"))
    c.disc(205, 151, 11, lin("#FFF4E0"))
    c.disc(210, 162, 3.5, lin("#E14B4B"))
    return k.picture_material(name, c.image(name), cutout=False, rough=0.7, two_sided=False)


def harbour_kiosk():
    k.empty_scene()
    rng = random.Random(7)
    house = b.Builder(77, tiles=(0.86, 0.42, 0.36), tag="kiosk")
    planks = plank_picture("kiosk_planks", lin("#8EC5EA"))
    house.plaster = planks  # (its gable ends are planks too)
    white = house.white
    dark = k.material("kiosk_inside", "#3A3440", "painted", rough=1.0)
    W, D, H = 1.5, 1.2, 2.5  # (half its width, half its depth, its walls' height)
    WX, WZ0, WZ1 = 0.85, 1.0, 1.95  # (the serving window: half its width, bottom, top)
    # the walls (the front with its window cut out), a stone footing
    house.walls(-W, W, -D, D, 0.15, H, mat=planks, tile=1.0, skip=("front",))
    for x0, x1, z0, z1 in ((-W, W, 0.15, WZ0), (-W, W, WZ1, H), (-W, -WX, WZ0, WZ1), (WX, W, WZ0, WZ1)):
        house.face([(x0, -D, z0), (x1, -D, z0), (x1, -D, z1), (x0, -D, z1)], planks, 1.0)
    k.box((2 * W + 0.12, 2 * D + 0.12, 0.15), house.stone, at=(0, 0, 0.075), bevel=0.02, segments=1)
    # inside: dark, so it's not see-through, and a shelf of jars
    k.box((2 * WX, 0.04, WZ1 - WZ0), dark, at=(0, -D + 0.5, (WZ0 + WZ1) / 2))
    for x0, x1 in ((-WX, -WX + 0.02), (WX - 0.02, WX)):
        k.box((0.04, 0.5, WZ1 - WZ0), dark, at=((x0 + x1) / 2, -D + 0.25, (WZ0 + WZ1) / 2))
    k.box((2 * WX, 0.5, 0.04), dark, at=(0, -D + 0.25, WZ1 - 0.02))
    jar = k.material("kiosk_jar", "#F7D46B", "glass", rough=0.3)
    for i in range(5):
        k.cylinder(0.045, 0.12, jar if i % 2 else k.material("kiosk_jar_pink", "#F49AB5", "glass", rough=0.3), at=(-0.5 + i * 0.25, -D + 0.42, WZ0 + 0.43), sides=8)
    k.box((2 * WX, 0.18, 0.03), white, at=(0, -D + 0.42, WZ0 + 0.36))
    # white corners, a frame round the window, the counter
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.1, 0.1, H - 0.15), white, at=(sx * W, sy * D, (H + 0.15) / 2), bevel=0.012, segments=1)
    for z in (WZ0, WZ1):
        k.box((2 * WX + 0.14, 0.08, 0.07), white, at=(0, -D - 0.02, z), bevel=0.01, segments=1)
    for sx in (-1, 1):
        k.box((0.07, 0.08, WZ1 - WZ0), white, at=(sx * (WX + 0.035), -D - 0.02, (WZ0 + WZ1) / 2), bevel=0.01, segments=1)
    k.box((2 * WX + 0.3, 0.4, 0.06), white, at=(0, -D - 0.12, WZ0 + 0.01), bevel=0.015, segments=1)
    for sx in (-1, 1):  # (brackets under the counter)
        k.box((0.05, 0.25, 0.05), white, at=(sx * (WX - 0.1), -D - 0.12, WZ0 - 0.12), rot=(0.7, 0, 0))
    # things on the counter: a bell, a stack of cones
    k.sphere(0.04, house.gold, at=(0.6, -D - 0.12, WZ0 + 0.07), segments=10, rings=6, squash=0.7)
    cone = k.material("kiosk_cone", "#E3A75A", "cloth")
    for i in range(3):
        k.cylinder(0.035, 0.12, cone, at=(-0.62 + i * 0.09, -D - 0.12, WZ0 + 0.1), sides=8, radius_top=0.002, rot=(math.pi, 0, 0))
    # the striped awning over the window, sloping out, a scalloped edge
    c = k.Canvas(128)
    c.fill(lin("#FFFFFF"))
    c.img[:, :64, :3] = np.array(lin("#4E8FD1"), np.float32)
    stripes = k.picture_material("awning_kiosk", c.image("awning_kiosk"), cutout=False, rough=0.85)
    AW = WX + 0.35
    za, zb, yb = WZ1 + 0.42, WZ1 + 0.12, -D - 0.75
    house.face([(-AW, yb, zb), (AW, yb, zb), (AW, -D, za), (-AW, -D, za)], stripes, 0.5)
    house.face([(AW, yb, zb - 0.005), (-AW, yb, zb - 0.005), (-AW, -D, za - 0.005), (AW, -D, za - 0.005)], stripes, 0.5)
    house.face([(-AW, yb, zb - 0.16), (AW, yb, zb - 0.16), (AW, yb, zb), (-AW, yb, zb)], stripes, 0.5)
    blues = [k.material("awning_blue", "#4E8FD1", "cloth"), k.material("awning_white", "#FFFFFF", "cloth")]
    n = 8
    for i in range(n):
        x = -AW + (i + 0.5) * 2 * AW / n
        k.cylinder(AW / n, 0.02, blues[i % 2], at=(x, yb - 0.005, zb - 0.16), rot=(math.pi / 2, 0, 0), sides=12)
    for sx in (-1, 1):  # (its two arms)
        k.tube([(sx * (AW - 0.05), -D, za - 0.35), (sx * (AW - 0.05), yb + 0.05, zb - 0.02)], [0.015, 0.015], house.white, sides=5)
    # the roof: coral tiles, ridge along its width, the sign on its front slope
    house.gable_roof(-W, W, -D, D, H, 0.95, along="x", over_end=0.25, over_eave=0.3, thick=0.12)
    sign = sign_picture("kiosk_sign")
    k.box((1.5, 0.06, 0.62), white, at=(0, -D - 0.2, H + 0.42), rot=(-0.25, 0, 0), bevel=0.02, segments=1)
    # (the picture on a flat face of its own, in front of the board: its UVs are the band painted)
    import bmesh
    import bpy
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    tilt = -0.25
    centre = Vector((0, -D - 0.235, H + 0.42))
    up = Vector((0, -math.sin(tilt), math.cos(tilt)))
    corners = [centre + Vector((x, 0, 0)) + up * z for x, z in ((-0.69, -0.25), (0.69, -0.25), (0.69, 0.25), (-0.69, 0.25))]
    f = bm.faces.new([bm.verts.new(p) for p in corners])
    for loop, st in zip(f.loops, ((0, V0), (1, V0), (1, V1), (0, V1))):
        loop[uv].uv = st
    me = bpy.data.meshes.new("kiosk_sign")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("kiosk_sign", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(sign)
    # a door on its right side, 2 m high
    k.box((0.06, 0.92, 2.06), white, at=(W + 0.02, 0.2, 0.15 + 1.03), bevel=0.012, segments=1)
    k.box((0.06, 0.8, 2.0), house.door_wood, at=(W + 0.04, 0.2, 0.15 + 1.0), bevel=0.01, segments=1)
    k.sphere(0.035, house.gold, at=(W + 0.09, -0.1, 1.15), segments=8, rings=5)
    # a life ring on the left wall: white with four red bands
    red = k.material("kiosk_red", "#E14B4B", "painted")
    k.torus(0.26, 0.07, white, at=(-W - 0.08, 0.1, 1.45), rot=(0, math.pi / 2, 0), sides=20, ring_sides=8)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        k.cylinder(0.078, 0.12, red, at=(-W - 0.08, 0.1 + math.cos(a) * 0.26, 1.45 + math.sin(a) * 0.26), rot=(a, 0, 0), sides=10)
    # crates and a coil of rope by the front
    for x, y, z, r in ((-1.9, -0.6, 0.2, 0.1), (-1.95, -0.0, 0.2, -0.15), (-1.92, -0.35, 0.6, 0.35)):
        k.box((0.45, 0.45, 0.4), house.oak, at=(x, y, z), rot=(0, 0, r), bevel=0.02, segments=1)
        k.box((0.47, 0.03, 0.06), house.oak_dark, at=(x, y, z + 0.1), rot=(0, 0, r))
    rope = k.material("kiosk_rope", "#C9A56E", "cloth", rough=0.95)
    for i in range(3):
        k.torus(0.2 - i * 0.05, 0.035, rope, at=(1.95, -1.2, 0.035 + i * 0.06), sides=16, ring_sides=6)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("harbour_kiosk", opts, budget=8000, keep_origin=True)


which = os.environ.get("SUNRISE_ONLY", "")
for name, fn in (("swan", swan), ("harbour_kiosk", harbour_kiosk)):
    if not which or name in which.split(","):
        fn()

"""The Flower Garden's pavilion and wisteria (the Explore world,
docs/design/EXPLORE_WORLD_PRD.md, stage 5), like the picture. A Model Script:
see docs/BLENDER.md. Makes:

  garden_pavilion  a white garden pavilion in the middle of the Flower Garden:
                   8 m across, 7 m to its top (docs/SIZES.md: a pavilion 5-8 m):
                   a round stone floor two steps up, eight slender white columns,
                   a ring beam, an openwork dome of white ribs with a little
                   lantern on top, pink roses climbing two of the columns.
                   kit.garden_pavilion (js/world/kits.js: where you can't walk,
                   its columns).
  wisteria         a wisteria tree, 4.5 m: a twisting trunk, a few leafy clumps,
                   long purple flower clusters hanging all round (kit.wisteria).

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 flower_garden
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def garden_pavilion():
    k.empty_scene()
    rng = random.Random(21)
    white = k.material("frame_white", "#FBF8F3", "painted")
    stone = k.material("pavilion_stone", "#E8E1D4", "stone")
    gold = k.material("gold", "gold", "metal")
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    rose = k.material("bloom_pink", "#F49AB5", "cloth")
    leaf = k.material("leaf_box", "#5FB85A", "leaves")
    R = 4.0  # (the floor's radius)
    # the floor: two round steps
    k.cylinder(R, 0.2, stone, at=(0, 0, 0.1), sides=32)
    k.cylinder(R - 0.4, 0.2, stone, at=(0, 0, 0.3), sides=32)
    COL_R, TOP = R - 0.8, 3.6  # (where the columns stand; how tall)
    for i in range(8):
        a = (i + 0.5) / 8 * 2 * math.pi
        x, y = math.cos(a) * COL_R, math.sin(a) * COL_R
        k.cylinder(0.2, 0.25, white, at=(x, y, 0.52), sides=10)
        k.cylinder(0.12, TOP - 0.6, white, at=(x, y, 0.4 + (TOP - 0.6) / 2 + 0.25), sides=10)
        k.cylinder(0.2, 0.2, white, at=(x, y, TOP + 0.05), sides=10)
        if i in (2, 5):  # (roses climbing two columns)
            for j in range(10):
                z = 0.8 + j * 0.28
                t = j * 1.3
                k.sphere(rng.uniform(0.12, 0.17), leaf, at=(x + math.cos(t) * 0.17, y + math.sin(t) * 0.17, z), segments=6, rings=4)
                if j % 2 == 0:
                    k.sphere(0.08, rose, at=(x + math.cos(t + 0.8) * 0.2, y + math.sin(t + 0.8) * 0.2, z + 0.1), segments=6, rings=4)
    # the ring beam on the columns, a little scalloped trim under it
    k.torus(COL_R, 0.16, white, at=(0, 0, TOP + 0.25), sides=32, ring_sides=6)
    k.lathe([(COL_R + 0.2, TOP + 0.08), (COL_R + 0.2, TOP + 0.38), (COL_R - 0.2, TOP + 0.38), (COL_R - 0.2, TOP + 0.08)], white, sides=32, wave=(16, 0.02))
    # the openwork dome: 12 curved white ribs up to a ring, a little lantern on top
    D_H = 2.4
    for i in range(12):
        a = i / 12 * 2 * math.pi
        pts = []
        for j in range(9):
            t = j / 8
            r = COL_R * math.cos(t * math.pi / 2) * 0.98 + 0.25 * (1 - t)
            pts.append(Vector((math.cos(a) * r, math.sin(a) * r, TOP + 0.35 + D_H * math.sin(t * math.pi / 2))))
        for p0, p1 in zip(pts, pts[1:]):
            mid = (p0 + p1) / 2
            d = p1 - p0
            o = k.cylinder(0.06, d.length + 0.04, white, at=tuple(mid), sides=6)
            o.rotation_mode = "QUATERNION"
            o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    for z, r in ((TOP + 1.3, COL_R * 0.83), (TOP + 2.0, COL_R * 0.55)):
        k.torus(r, 0.05, white, at=(0, 0, z), sides=24, ring_sides=4)
    k.cylinder(0.35, 0.5, white, at=(0, 0, TOP + 0.35 + D_H + 0.2), sides=10)
    k.sphere(0.22, glow, at=(0, 0, TOP + 0.35 + D_H + 0.65), segments=10, rings=6)
    k.cylinder(0.3, 0.25, gold, at=(0, 0, TOP + 0.35 + D_H + 0.95), sides=10, radius_top=0.05)
    k.sphere(0.08, gold, at=(0, 0, TOP + 0.35 + D_H + 1.15), segments=8, rings=5)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_pavilion", opts, budget=9000, keep_origin=True)


def wisteria():
    k.empty_scene()
    rng = random.Random(33)
    bark = k.material("wisteria_bark", "#8A6A52", "wood")
    leaf = k.material("wisteria_leaves", "#7DAE5A", "leaves", rough=0.9)
    flower = k.material("wisteria_flowers", "#B79BE6", "cloth", rough=0.8)
    flower_dark = k.material("wisteria_flowers_dark", "#9475CF", "cloth", rough=0.8)
    # a gently twisting trunk
    p = Vector((0, 0, 0))
    for j in range(6):
        d = Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 0.55)).normalized() * 0.55
        mid = p + d / 2
        o = k.cylinder(0.2 - j * 0.02, 0.6, bark, at=tuple(mid), sides=8)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
        p = p + d
    top = p
    # the crown: a wide, flat umbrella, mostly purple flower clumps with a little green between
    for i in range(10):
        a = i / 10 * 2 * math.pi + rng.uniform(-0.2, 0.2)
        r = rng.uniform(0.6, 1.5)
        c = top + Vector((math.cos(a) * r, math.sin(a) * r, rng.uniform(0.3, 0.7)))
        k.sphere(rng.uniform(0.65, 0.9), leaf if i % 3 == 0 else (flower if i % 2 else flower_dark), at=tuple(c), segments=10, rings=6, squash=0.6)
    k.sphere(1.0, flower, at=tuple(top + Vector((0, 0, 0.8))), segments=10, rings=6, squash=0.6)
    # long bunches hanging from its edge: beads getting smaller as they go down
    for i in range(22):
        a = i / 22 * 2 * math.pi + rng.uniform(-0.12, 0.12)
        r = rng.uniform(1.3, 2.0)
        n = rng.randint(4, 6)
        for j in range(n):
            t = j / (n - 1)
            c = top + Vector((math.cos(a) * r, math.sin(a) * r, 0.2 - j * 0.24))
            k.sphere(0.2 * (1 - 0.6 * t), flower if (i + j) % 3 else flower_dark, at=tuple(c), segments=6, rings=4, squash=1.2)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("wisteria", opts, budget=7000, keep_origin=True)


garden_pavilion()
wisteria()

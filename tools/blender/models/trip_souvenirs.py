"""The Farm's stage 6b1 (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6b"): each storybook place's decoration,
the last of its four souvenirs, brought home by your pet once that place's postcards are all found (things earned by
play: decision 0012, `farm_trip`). A Model Script: see docs/BLENDER.md. Sunrise's own soft storybook shapes
(docs/SUNRISE_NATURE_ART.md: the farm's painterly colours, never another game's), in proportion to the avatar (about
1.6 m: docs/SIZES.md), each a prop's budget (docs/ASSET_GUIDELINES.md: at most about 1,500 triangles here, 2 to 4
materials, the field's own and the island's "glow" shared). No far version: small props within the budget (section 9's
rule 5), as the merchant's things.

Each model's reference first (what makes it read as itself, from its place's postcards):

  trip_lighthouse        Pebble Bay: a little garden lighthouse (about 1.8 m): a round tower narrowing upward, red and
                         cream bands, a stone foot, a lamp room that glows at night under a red cap, a rail round it.
  trip_sled              Snowcap Village: a wooden sled (about 1.3 m long, low: its seat about 0.25 m): two runners curling up at the
                         front, slats across them, a red pull rope.
  trip_bluebell_barrow   Bluebell Valley: a wooden wheelbarrow (about 1.3 m long) heaped with green leaves and
                         bluebells (little blue bells on stems), its wheel in front, two handles behind.
  trip_lantern_post      Lantern Market: a dark wooden post (about 2.1 m) with a crossbar, four red and orange paper
                         lanterns hanging from it either side of the post, glowing at night, on a stone foot.
  trip_stone_lantern     Mossy Bridge: a stone garden lantern (about 1.1 m): a base, a pillar, a light box glowing
                         through its openings, a flared roof, green moss on its ledges.
  trip_windmill          Windmill Hill: a garden windmill (about 2.4 m: never a landmark's 8 to 14): a cream eight-sided
                         tower narrowing upward, a dark cap, a little door, four lattice sails on a hub.
  trip_hammock           Coral Cove: a beach hammock (about 2.6 m wide): two wooden posts, a striped coral and cream
                         hammock sagging between them on ropes, a little cushion.
  trip_telescope         Starry Dunes: a brass telescope on a wooden tripod (about 1.4 m): three legs, a mount, the
                         brass tube tilted up at the stars, an eyepiece.

Materials: farm_wood, farm_wood_dark, farm_cream, farm_stone (the merchant's things' own), paddock_roof (red), glow (the
island's lamps'), and each model's own colour where it needs one.

Origin: the middle of the foot, the ground at z = 0. Collision: built in (docs/COLLISION.md): each its own boxes or
cylinders, for what you'd bump into.

Build them:  tools\\blender\\make-model.ps1 trip_souvenirs
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def mats():
    return {
        "wood": k.material("farm_wood", "#C99A5B", "wood", rough=0.8),
        "dark": k.material("farm_wood_dark", "#A9793F", "wood", rough=0.85),
        "cream": k.material("farm_cream", "#EFE3C6", "painted", rough=0.7),
        "stone": k.material("farm_stone", "#B4AA9A", "stone", rough=0.9),
        "red": k.material("paddock_roof", "#C0503C", "painted", rough=0.8),
        "glow": k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9),
    }


def lighthouse():
    k.empty_scene()
    m = mats()
    # (the stone foot, the tower in bands (cream, red, cream, red), narrowing upward)
    k.cylinder(0.34, 0.14, m["stone"], at=(0, 0, 0.07), sides=14, radius_top=0.31)
    bands = [(0.14, 0.45, 0.27, 0.235, "cream"), (0.45, 0.76, 0.235, 0.2, "red"), (0.76, 1.07, 0.2, 0.17, "cream"), (1.07, 1.3, 0.17, 0.15, "red")]
    for z0, z1, r0, r1, c in bands:
        k.cylinder(r0, z1 - z0, m[c], at=(0, 0, (z0 + z1) / 2), sides=14, radius_top=r1)
    k.box((0.09, 0.03, 0.18), m["red"], at=(0, -0.24, 0.24), bevel=0.01, segments=1)  # (its little door)
    # (the gallery and its rail, the lamp room glowing, the red cap and its knob)
    k.cylinder(0.22, 0.04, m["cream"], at=(0, 0, 1.32), sides=14)
    k.torus(0.21, 0.012, m["red"], at=(0, 0, 1.42), sides=14, ring_sides=4)
    for i in range(8):
        a = i * math.tau / 8
        k.box((0.015, 0.015, 0.1), m["red"], at=(0.21 * math.cos(a), 0.21 * math.sin(a), 1.37), bevel=0.0, segments=1)
    k.cylinder(0.13, 0.22, m["glow"], at=(0, 0, 1.45), sides=12)
    k.cylinder(0.17, 0.18, m["red"], at=(0, 0, 1.65), sides=12, radius_top=0.02)
    k.sphere(0.03, m["red"], at=(0, 0, 1.76), segments=8, rings=5)
    k.collide_cylinder(0.35, 1.78)
    k.finish("trip_lighthouse", opts, budget=1500)


def sled():
    k.empty_scene()
    m = mats()
    # (two runners, curling up at the front; posts up to the seat)
    for sy in (-1, 1):
        y = sy * 0.2
        k.tube([(0.5, y, 0.03), (0.0, y, 0.02), (-0.4, y, 0.02), (-0.52, y, 0.07), (-0.56, y, 0.16), (-0.5, y, 0.24)], [0.022] * 6, m["dark"], sides=6, name="runner")
        for x in (-0.25, 0.1, 0.42):
            k.box((0.04, 0.04, 0.2), m["dark"], at=(x, y, 0.12), bevel=0.0, segments=1)
    # (the slats across, the seat's side rails, a red pull rope)
    for i in range(6):
        k.box((0.12, 0.5, 0.03), m["wood"], at=(-0.32 + i * 0.15, 0, 0.235), bevel=0.008, segments=1)
    for sy in (-1, 1):
        k.box((0.95, 0.04, 0.04), m["wood"], at=(0.07, sy * 0.24, 0.235), bevel=0.006, segments=1)
    k.tube([(-0.5, -0.2, 0.24), (-0.68, -0.1, 0.12), (-0.74, 0.0, 0.05), (-0.68, 0.1, 0.12), (-0.5, 0.2, 0.24)], [0.012] * 5, m["red"], sides=5, name="rope")
    k.collide_box((1.12, 0.52, 0.3), at=(-0.03, 0, 0))
    k.finish("trip_sled", opts, budget=1500)


def bluebell_barrow():
    k.empty_scene()
    m = mats()
    leaf = k.material("trip_leaf", "#6FA65A", "leaves", rough=0.85)
    bell = k.material("trip_bluebell", "#6F7FD8", "painted", rough=0.7)
    # (the tray: a floor and sides, sloping out a little)
    k.box((0.62, 0.48, 0.04), m["wood"], at=(0.05, 0, 0.42), bevel=0.008, segments=1)
    for sy in (-1, 1):
        k.box((0.66, 0.04, 0.22), m["wood"], at=(0.05, sy * 0.25, 0.53), rot=(sy * 0.12, 0, 0), bevel=0.008, segments=1)
    for sx in (-1, 1):
        k.box((0.04, 0.52, 0.22), m["wood"], at=(0.05 + sx * 0.33, 0, 0.53), rot=(0, -sx * 0.15, 0), bevel=0.008, segments=1)
    # (the wheel in front, two handles behind, two legs)
    k.cylinder(0.16, 0.05, m["dark"], at=(0.5, 0, 0.16), rot=(math.pi / 2, 0, 0), sides=14)
    k.cylinder(0.04, 0.07, m["wood"], at=(0.5, 0, 0.16), rot=(math.pi / 2, 0, 0), sides=8)
    for sy in (-1, 1):
        k.tube([(0.5, sy * 0.06, 0.16), (0.3, sy * 0.2, 0.38), (-0.3, sy * 0.24, 0.42), (-0.72, sy * 0.26, 0.5)], [0.022] * 4, m["dark"], sides=6, name="handle")
        k.box((0.04, 0.04, 0.4), m["dark"], at=(-0.2, sy * 0.22, 0.2), bevel=0.0, segments=1)
    # (heaped: a mound of leaves, bluebells on stems leaning out of it)
    k.sphere(0.3, leaf, at=(0.05, 0, 0.6), segments=12, rings=7, scale=(1.05, 0.8, 0.45))
    for i in range(11):
        a = i * 2.39996
        r = 0.06 + 0.17 * ((i * 0.37) % 1)
        x, y = 0.05 + r * math.cos(a) * 1.1, r * math.sin(a) * 0.8
        z = 0.64 + 0.08 * (1 - r / 0.25)
        # (an arching stem, leaning out; three bells nodding down from its outer side, the lowest the biggest)
        ox, oy = math.cos(a) * 0.05, math.sin(a) * 0.05
        k.tube([(x, y, z), (x + ox * 0.6, y + oy * 0.6, z + 0.16), (x + ox * 1.4, y + oy * 1.4, z + 0.2)], [0.006, 0.005, 0.004], leaf, sides=4, name="stem")
        for j, t in enumerate((0.45, 0.7, 0.95)):
            bx, by, bz = x + ox * (0.4 + t), y + oy * (0.4 + t), z + 0.1 + 0.08 * t
            k.cylinder(0.024 - 0.004 * j, 0.04, bell, at=(bx + ox * 0.3, by + oy * 0.3, bz - 0.03), sides=6, radius_top=0.009)
    k.collide_box((0.75, 0.6, 0.7), at=(0.1, 0, 0))
    k.collide_box((0.5, 0.6, 0.55), at=(-0.5, 0, 0))  # (the handles, at hip height)
    k.finish("trip_bluebell_barrow", opts, budget=1500)


def lantern_post():
    k.empty_scene()
    m = mats()
    paper = k.material("trip_lantern_red", "#E0533F", "cloth", emit="#FF7A4A", emit_strength=0.6)
    paper2 = k.material("trip_lantern_orange", "#F09A3E", "cloth", emit="#FFB347", emit_strength=0.6)
    k.box((0.36, 0.36, 0.14), m["stone"], at=(0, 0, 0.07), bevel=0.02, segments=1)
    k.box((0.11, 0.11, 2.0), m["dark"], at=(0, 0, 1.07), bevel=0.012, segments=1)
    k.box((1.24, 0.08, 0.08), m["dark"], at=(0, 0, 1.95), bevel=0.01, segments=1)
    k.pyramid(0.16, 0.1, m["dark"], at=(0, 0, 2.12))
    # (four paper lanterns on cords along the bar, either side of the post: red and orange, each a round with dark caps)
    for x, p, h in ((-0.54, paper, 1.58), (-0.27, paper2, 1.66), (0.27, paper, 1.62), (0.54, paper2, 1.56)):
        k.cylinder(0.006, 1.95 - h - 0.12, m["dark"], at=(x, 0, (1.95 + h + 0.12) / 2), sides=4)
        k.sphere(0.1, p, at=(x, 0, h), segments=10, rings=7, scale=(1, 1, 1.2))
        for dz in (-0.12, 0.12):
            k.cylinder(0.04, 0.025, m["dark"], at=(x, 0, h + dz), sides=8)
    k.collide_box((0.36, 0.36, 2.1), at=(0, 0, 0))
    k.collide_box((1.3, 0.26, 0.62), at=(0, 0, 1.4))  # (the lanterns, at head height)
    k.finish("trip_lantern_post", opts, budget=1500)


def stone_lantern():
    k.empty_scene()
    m = mats()
    moss = k.material("trip_moss", "#7FAF4E", "leaves", rough=0.9)
    # (a base, a pillar, a ledge, the light box glowing through its openings, a flared roof and its knob)
    k.cylinder(0.3, 0.12, m["stone"], at=(0, 0, 0.06), sides=8)
    k.cylinder(0.11, 0.45, m["stone"], at=(0, 0, 0.345), sides=8)
    k.box((0.42, 0.42, 0.08), m["stone"], at=(0, 0, 0.6), bevel=0.015, segments=1)
    k.box((0.24, 0.24, 0.22), m["glow"], at=(0, 0, 0.75), bevel=0.0, segments=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.07, 0.07, 0.24), m["stone"], at=(sx * 0.13, sy * 0.13, 0.75), bevel=0.01, segments=1)
    k.pyramid(0.6, 0.2, m["stone"], at=(0, 0, 0.97), top=0.08)
    k.sphere(0.06, m["stone"], at=(0, 0, 1.1), segments=8, rings=6)
    # (moss on the ledges and the roof, soft and uneven)
    for x, y, z, s in ((0.14, -0.12, 0.645, 0.09), (-0.16, 0.1, 0.645, 0.08), (0.2, 0.18, 0.95, 0.1), (-0.18, -0.2, 0.96, 0.09), (0.0, 0.25, 0.93, 0.08), (0.22, 0.0, 0.12, 0.08), (-0.2, -0.16, 0.12, 0.07)):
        k.sphere(s, moss, at=(x, y, z), segments=8, rings=5, scale=(1.3, 1.1, 0.45))
    k.collide_cylinder(0.33, 1.12)
    k.finish("trip_stone_lantern", opts, budget=1500)


def windmill():
    k.empty_scene()
    m = mats()
    # (the stone foot, the cream tower of eight sides narrowing upward, a dark cap, a little door)
    k.cylinder(0.52, 0.12, m["stone"], at=(0, 0, 0.06), sides=8)
    k.cylinder(0.46, 1.55, m["cream"], at=(0, 0, 0.895), sides=8, radius_top=0.32)
    k.box((0.18, 0.04, 0.34), m["dark"], at=(0, -0.45, 0.29), bevel=0.012, segments=1)
    k.box((0.12, 0.03, 0.12), m["dark"], at=(0, -0.38, 1.1), bevel=0.0, segments=1)  # (a little window)
    k.cylinder(0.36, 0.34, m["red"], at=(0, 0, 1.84), sides=8, radius_top=0.04)
    # (the hub on the front, four lattice sails: a spar each and a frame)
    hub = (0, -0.4, 1.72)
    k.cylinder(0.07, 0.14, m["dark"], at=hub, rot=(math.pi / 2, 0, 0), sides=10)
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        ca, sa = math.cos(a), math.sin(a)
        mid = 0.42
        k.box((0.04, 0.03, 0.86), m["dark"], at=(hub[0] + mid * sa, hub[1] - 0.05, hub[2] + mid * ca), rot=(0, a, 0), bevel=0.0, segments=1)
        k.box((0.22, 0.02, 0.6), m["cream"], at=(hub[0] + (mid + 0.06) * sa + 0.1 * ca, hub[1] - 0.06, hub[2] + (mid + 0.06) * ca - 0.1 * sa), rot=(0, a, 0), bevel=0.0, segments=1)
    k.collide_cylinder(0.5, 2.05)
    k.collide_box((1.42, 0.22, 1.6), at=(0, -0.45, 0.82))  # (the sails, their tips down to about knee height)
    k.finish("trip_windmill", opts, budget=1500)


def hammock():
    k.empty_scene()
    m = mats()
    coral = k.material("trip_coral", "#E8785E", "cloth", rough=0.9, two_sided=True)  # (the hammock's a single sheet)
    stripe = k.material("trip_hammock_cream", "#EFE3C6", "cloth", rough=0.9, two_sided=True)
    rope = k.material("trip_rope", "#D8C08A", "cloth", rough=0.95)
    span = 1.2
    for sx in (-1, 1):
        k.cylinder(0.06, 1.3, m["dark"], at=(sx * span, 0, 0.65), sides=8)
        k.sphere(0.07, m["dark"], at=(sx * span, 0, 1.31), segments=8, rings=5)
    # (the hammock: a striped sag of coral and cream, ropes from each end to its post)
    pts = 9
    for b in range(4):
        y0, y1 = -0.3 + b * 0.15, -0.3 + (b + 1) * 0.15
        path = []
        for i in range(pts):
            t = i / (pts - 1)
            x = -0.85 + 1.7 * t
            path.append((x, (y0 + y1) / 2, 0.55 - 0.28 * math.sin(math.pi * t)))
        k.ribbon(path, [0.15] * pts, coral if b % 2 == 0 else stripe, side=(0, 1, 0), name="hammock")
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.tube([(sx * span, 0, 1.05), (sx * 0.85, sy * 0.28, 0.55)], [0.01, 0.01], rope, sides=4, name="rope")
    k.sphere(0.12, stripe, at=(-0.62, 0, 0.42), segments=10, rings=6, scale=(1, 1.4, 0.45))
    for sx in (-1, 1):
        k.collide_box((0.16, 0.16, 1.35), at=(sx * span, 0, 0))
    k.collide_box((1.7, 0.66, 0.6), at=(0, 0, 0))
    k.finish("trip_hammock", opts, budget=1500)


def telescope():
    k.empty_scene()
    m = mats()
    brass = k.material("trip_brass", "#C9A24A", "metal")
    # (a wooden tripod: three legs from a mount)
    top = (0, 0, 0.95)
    for i in range(3):
        a = i * math.tau / 3
        k.tube([(0.42 * math.cos(a), 0.42 * math.sin(a), 0.0), top], [0.025, 0.02], m["dark"], sides=6, name="leg")
    k.cylinder(0.07, 0.1, m["dark"], at=(0, 0, 1.0), sides=10)
    # (the brass tube tilted up at the stars, its rings, the eyepiece behind and the wide end in front)
    tilt = 0.55
    ux, uz = math.cos(tilt), math.sin(tilt)
    mid = (0.05, 0, 1.12)
    k.cylinder(0.07, 0.95, brass, at=mid, rot=(0, math.pi / 2 - tilt, 0), sides=14, radius_top=0.09)
    for d in (-0.3, 0.05, 0.38):
        k.torus(0.08 + d * 0.02, 0.012, brass, at=(mid[0] + d * ux, 0, mid[2] + d * uz), rot=(0, math.pi / 2 - tilt, 0), sides=14, ring_sides=4)
    k.cylinder(0.03, 0.12, m["dark"], at=(mid[0] - 0.52 * ux, 0, mid[2] - 0.52 * uz), rot=(0, math.pi / 2 - tilt, 0), sides=8)
    k.collide_cylinder(0.45, 1.45)
    k.finish("trip_telescope", opts, budget=1500)


lighthouse()
sled()
bluebell_barrow()
lantern_post()
stone_lantern()
windmill()
hammock()
telescope()

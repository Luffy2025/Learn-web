"""The Farm's stage 5b3a (docs/design/GARDEN_FARM_PRD.md, "5b3"): six farm things for Build, sold by the travelling
merchant for acorns (things earned by play: decision 0012). A Model Script: see docs/BLENDER.md. Storybook farm things of
Sunrise's own (docs/SUNRISE_NATURE_ART.md: soft shapes, the farm's painterly colours; never another game's), in proportion
to the avatar (about 1.6 m: docs/SIZES.md), each a prop's budget (docs/ASSET_GUIDELINES.md: 500 to 3,000 triangles, 2 to
4 materials, the field's and the paddock's own shared).

Each model's reference first (what makes it read as itself):

  farm_beehive    a straw beehive on its stand (about 0.9 m): a domed coil of straw (banded rings), a dark little door at
                  its foot, on a small wooden stand with four legs.
  farm_sign       a farm sign (about 1.5 m): two wooden posts, a cream board between them with a dark frame, a sheaf
                  of wheat and a red apple painted on it (shapes: no words).
  farm_hay_cart   a hay cart (about 1.7 m long): a wooden box on two big wheels, two handles in front, piled with hay.
  farm_dovecote   a dovecote on a post (about 2.2 m): a tall dark post, a little cream house at the top with a red
                  pointed roof, round dark doorways and a ledge.
  farm_well       a stone well with its roof (about 2 m): a round stone wall, two wooden posts, a red roof, a crank and a
                  little bucket.
  farm_wind_pump  a garden wind pump (about 3 m): a tapering wooden tower of four legs and braces, a wheel of cream
                  blades on a hub at the top, a tail vane.

Materials: farm_wood, farm_wood_dark (the field's own), paddock_straw, paddock_roof (the paddock's), farm_stone,
farm_cream.

Origin: the middle of the foot, the ground at z = 0. Collision: built in (docs/COLLISION.md): each its own boxes or
cylinders, for what you'd bump into.

Build them:  tools\\blender\\make-model.ps1 farm_things
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import farm_kit as fk  # noqa: E402

opts = k.args()


def mats():
    return {
        "wood": k.material("farm_wood", "#C99A5B", "wood", rough=0.8),
        "dark": k.material("farm_wood_dark", "#A9793F", "wood", rough=0.85),
        "straw": k.material("paddock_straw", "#E2C46E", "painted", rough=0.9),
        "roof": k.material("paddock_roof", "#C0503C", "painted", rough=0.8),
        "stone": k.material("farm_stone", "#B4AA9A", "stone", rough=0.9),
        "cream": k.material("farm_cream", "#EFE3C6", "painted", rough=0.7),
    }


def beehive():
    k.empty_scene()
    m = mats()
    # (the stand: four legs and a top board)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.05, 0.05, 0.43), m["dark"], at=(sx * 0.2, sy * 0.2, 0.215), bevel=0.01, segments=1)
    k.box((0.52, 0.52, 0.05), m["wood"], at=(0, 0, 0.455), bevel=0.012, segments=1)
    # (the skep: a dome of coiled straw, its bands, a dark little door)
    k.lathe([(0.0, 0.0), (0.24, 0.0), (0.25, 0.1), (0.23, 0.22), (0.18, 0.32), (0.1, 0.39), (0.0, 0.42)], m["straw"], at=(0, 0, 0.48), sides=20, name="skep")
    for z, r in ((0.08, 0.252), (0.18, 0.24), (0.27, 0.205), (0.35, 0.14)):
        k.torus(r, 0.018, m["straw"], at=(0, 0, 0.48 + z), sides=20, ring_sides=5)
    k.box((0.09, 0.03, 0.06), m["dark"], at=(0, -0.24, 0.51), bevel=0.01, segments=1)
    k.collide_cylinder(0.3, 0.92)
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_beehive", opts, budget=3000)


def farm_sign():
    k.empty_scene()
    m = mats()
    for sx in (-1, 1):
        k.box((0.09, 0.09, 1.5), m["wood"], at=(sx * 0.55, 0, 0.75), bevel=0.015, segments=1)
        k.pyramid(0.11, 0.08, m["wood"], at=(sx * 0.55, 0, 1.5))
    k.box((1.05, 0.05, 0.5), m["cream"], at=(0, 0, 1.08), bevel=0.012, segments=1)
    for z in (0.83, 1.33):
        k.box((1.1, 0.07, 0.05), m["wood"], at=(0, 0, z), bevel=0.008, segments=1)
    for sx in (-1, 1):
        k.box((0.05, 0.07, 0.52), m["wood"], at=(sx * 0.53, 0, 1.08), bevel=0.008, segments=1)
    # (painted on it: a sheaf of wheat and a red apple)
    k.sphere(0.07, m["roof"], at=(0.22, -0.035, 1.08), segments=10, rings=6, scale=(1, 0.35, 1))
    k.box((0.012, 0.012, 0.05), m["wood"], at=(0.22, -0.04, 1.165))
    for i in range(5):
        a = (i - 2) * 0.22
        k.box((0.02, 0.012, 0.3), m["straw"], at=(-0.22 + 0.06 * math.sin(a), -0.035, 1.08), rot=(0, a, 0), bevel=0.0, segments=1)
    k.box((0.12, 0.014, 0.03), m["wood"], at=(-0.22, -0.04, 1.04), bevel=0.0, segments=1)
    k.collide_box((1.2, 0.14, 1.55), at=(0, 0, 0))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_sign", opts, budget=3000)


def hay_cart():
    k.empty_scene()
    m = mats()
    # (the box: a floor and four sides)
    k.box((1.15, 0.78, 0.06), m["wood"], at=(0.1, 0, 0.5), bevel=0.01, segments=1)
    for sy in (-1, 1):
        k.box((1.15, 0.05, 0.3), m["wood"], at=(0.1, sy * 0.39, 0.68), bevel=0.01, segments=1)
    for sx in (-1, 1):
        k.box((0.05, 0.78, 0.3), m["wood"], at=(0.1 + sx * 0.575, 0, 0.68), bevel=0.01, segments=1)
    # (the wheels: big, with a hub)
    for sy in (-1, 1):
        k.cylinder(0.34, 0.06, m["dark"], at=(0.1, sy * 0.46, 0.34), rot=(math.pi / 2, 0, 0), sides=18)
        k.cylinder(0.07, 0.1, m["wood"], at=(0.1, sy * 0.47, 0.34), rot=(math.pi / 2, 0, 0), sides=10)
    k.cylinder(0.03, 1.0, m["dark"], at=(0.1, 0, 0.34), rot=(math.pi / 2, 0, 0), sides=8)
    # (the handles in front, and a leg to stand on)
    for sy in (-1, 1):
        k.box((0.62, 0.05, 0.05), m["dark"], at=(-0.72, sy * 0.3, 0.52), rot=(0, -0.12, 0), bevel=0.008, segments=1)
    k.box((0.05, 0.05, 0.42), m["dark"], at=(-0.42, 0, 0.27), bevel=0.008, segments=1)
    # (heaped with hay)
    k.sphere(0.5, m["straw"], at=(0.1, 0, 0.82), segments=14, rings=8, scale=(1.15, 0.78, 0.42))
    k.collide_box((1.3, 1.0, 1.05), at=(0.1, 0, 0))
    k.collide_box((0.55, 0.7, 0.62), at=(-0.78, 0, 0.0))  # (the handles, at hip height)
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_hay_cart", opts, budget=3000)


def dovecote():
    k.empty_scene()
    m = mats()
    k.box((0.12, 0.12, 1.35), m["dark"], at=(0, 0, 0.675), bevel=0.015, segments=1)
    k.box((0.36, 0.36, 0.06), m["dark"], at=(0, 0, 0.04), bevel=0.01, segments=1)
    # (the little house, its ledge, its round doorways and a red roof)
    k.box((0.56, 0.56, 0.05), m["wood"], at=(0, 0, 1.36), bevel=0.01, segments=1)
    k.box((0.48, 0.48, 0.42), m["cream"], at=(0, 0, 1.6), bevel=0.015, segments=1)
    for i, (dx, dy) in enumerate(((0, -1), (1, 0), (0, 1), (-1, 0))):
        k.cylinder(0.055, 0.02, m["dark"], at=(dx * 0.241, dy * 0.241, 1.62), rot=(math.pi / 2, 0, math.atan2(dx, -dy) if dx else 0), sides=12)
    k.pyramid(0.66, 0.36, m["roof"], at=(0, 0, 1.81 + 0.18))  # (a pyramid's `at` is its middle)
    k.sphere(0.035, m["wood"], at=(0, 0, 2.19), segments=8, rings=5)
    k.collide_box((0.2, 0.2, 1.35), at=(0, 0, 0))
    k.collide_box((0.58, 0.58, 0.72), at=(0, 0, 1.33))  # (its little house, at head height)
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_dovecote", opts, budget=3000)


def well():
    k.empty_scene()
    m = mats()
    water = k.material("farm_well_water", "#3F6E8C", "painted", rough=0.3)
    # (the round stone wall: a ring, its rim, a dark water inside)
    k.lathe([(0.46, 0.0), (0.62, 0.0), (0.62, 0.7), (0.46, 0.7)], m["stone"], sides=24, name="wall")
    k.torus(0.55, 0.06, m["stone"], at=(0, 0, 0.72), sides=24, ring_sides=6)
    k.cylinder(0.46, 0.02, water, at=(0, 0, 0.45), sides=20)
    # (two posts, the crank's bar and its bucket)
    for sx in (-1, 1):
        k.box((0.09, 0.09, 1.25), m["wood"], at=(sx * 0.56, 0, 1.12), bevel=0.012, segments=1)
    k.cylinder(0.035, 1.22, m["wood"], at=(0, 0, 1.4), rot=(0, math.pi / 2, 0), sides=8)
    k.box((0.04, 0.04, 0.18), m["wood"], at=(0.66, 0, 1.33), bevel=0.0, segments=1)
    k.cylinder(0.006, 0.34, m["wood"], at=(0, 0, 1.22), sides=4)
    k.cylinder(0.1, 0.14, m["wood"], at=(0, 0, 1.0), sides=12, radius_top=0.12)
    # (the roof: two red slopes over a ridge)
    for s in (-1, 1):
        k.box((1.4, 0.62, 0.05), m["roof"], at=(0, s * 0.25, 1.93), rot=(-s * 0.62, 0, 0), bevel=0.01, segments=1)
    k.box((1.44, 0.07, 0.07), m["roof"], at=(0, 0, 2.1), bevel=0.01, segments=1)
    k.collide_cylinder(0.63, 0.78)
    for sx in (-1, 1):
        k.collide_box((0.12, 0.12, 1.75), at=(sx * 0.56, 0, 0))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_well", opts, budget=3000)


def wind_pump():
    k.empty_scene()
    m = mats()
    top, low, high = 2.1, 0.32, 0.1  # (the tower's height; its half-width at the foot and at the top)
    half = lambda z: low + (high - low) * z / top
    # (the tower: four straight legs from the foot's corners to the top's, braced where they are)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.tube([(sx * low, sy * low, 0.0), (sx * high, sy * high, top)], [0.03, 0.025], m["dark"], sides=6, name="leg")
    for z in (0.5, 1.05, 1.6):
        w = half(z)
        for sx in (-1, 1):
            k.box((0.035, 2 * w + 0.04, 0.035), m["wood"], at=(sx * w, 0, z), bevel=0.0, segments=1)
            k.box((2 * w + 0.04, 0.035, 0.035), m["wood"], at=(0, sx * w, z), bevel=0.0, segments=1)
    k.box((0.22, 0.22, 0.06), m["wood"], at=(0, 0, top), bevel=0.01, segments=1)
    # (the hub, its wheel of cream blades and their rim, the tail vane)
    hub = (0, -0.16, top + 0.32)
    k.cylinder(0.09, 0.14, m["dark"], at=hub, rot=(math.pi / 2, 0, 0), sides=12)
    k.box((0.06, 0.5, 0.06), m["dark"], at=(0, 0.1, top + 0.32), bevel=0.0, segments=1)
    for i in range(10):
        a = i * math.tau / 10
        k.box((0.1, 0.012, 0.42), m["cream"], at=(hub[0] + 0.36 * math.sin(a), hub[1] - 0.02, hub[2] + 0.36 * math.cos(a)), rot=(0, a, 0.0), bevel=0.0, segments=1)
    k.torus(0.58, 0.015, m["dark"], at=(hub[0], hub[1] - 0.02, hub[2]), rot=(math.pi / 2, 0, 0), sides=24, ring_sides=4)
    k.box((0.02, 0.5, 0.32), m["cream"], at=(0, 0.42, top + 0.34), bevel=0.0, segments=1)
    k.collide_box((0.75, 0.75, 1.75), at=(0, 0, 0))
    fk.storybook()  # (the farm rework, stage 2d: its flat farm colours painted, its shapes kept)
    k.finish("farm_wind_pump", opts, budget=3000)


beehive()
farm_sign()
hay_cart()
dovecote()
well()
wind_pump()

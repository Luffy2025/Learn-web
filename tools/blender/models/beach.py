"""Beach & Harbor (the Explore world, docs/design/EXPLORE_WORLD_PRD.md,
stage 5), like the picture. A Model Script: see docs/BLENDER.md. Makes:

  lighthouse     18.6 m (docs/SIZES.md: 12-18 m): a stone
                 foot, a white tower narrowing as it goes up with two red bands,
                 a door and little windows, a balcony with a railing, a glass lamp
                 room that glows at night, a red dome, a gold top
                 (kit.lighthouse; kit.block_lighthouse's footprint).
  sailboat       a little sailing boat, 6 m long, its mast 7.5 m: a white hull
                 with a blue stripe, a wooden deck, a cream sail, a purple
                 pennant. It floats: its waterline is the model's 0 (kit.sailboat).
  beach_umbrella a beach umbrella, 2.4 m: pink and white stripes (kit.beach_umbrella).
  sun_lounger    a wooden sun lounger with a cushion (kit.sun_lounger).
  surfboard      a surfboard stood up in the sand, 2 m (kit.surfboard).
  palm_tree      a palm, 7 m: a curving ringed trunk, arching fronds, coconuts
                 (kit.palm_tree).

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 beach
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def lighthouse():
    k.empty_scene()
    white = k.material("lighthouse_white", "#F7F4EE", "painted", rough=0.7)
    red = k.material("lighthouse_red", "#D2574A", "painted", rough=0.6)
    stone = k.material("lighthouse_stone", "#BDB6AA", "stone")
    iron = k.material("lamp_iron", "#3A3640", "metal", rough=0.5)
    gold = k.material("lamp_gold", "gold", "metal")
    glass = k.material("lighthouse_glass", "#FFF6DA", "glass", rough=0.1, alpha=0.5)
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    dark = k.material("oak_dark", "#7E5A3C", "wood")
    k.cylinder(3.4, 1.0, stone, at=(0, 0, 0.5), sides=20)
    # the tower: white, narrowing, two red bands (its own pieces, so the bands are crisp)
    H, R0, R1 = 14.0, 3.0, 2.2
    r = lambda z: R0 + (R1 - R0) * (z - 1.0) / (H - 1.0)
    bands = [(1.0, 4.6, white), (4.6, 6.6, red), (6.6, 10.2, white), (10.2, 12.2, red), (12.2, H, white)]
    for z0, z1, m in bands:
        k.cylinder(r(z0), z1 - z0, m, at=(0, 0, (z0 + z1) / 2), sides=20, radius_top=r(z1))
    # a door and little windows up the front
    k.box((1.1, 0.25, 2.0), dark, at=(0, -r(2.0) + 0.05, 2.0), segments=1)
    k.cylinder(0.7, 0.2, red, at=(0, -r(3.0) + 0.05, 3.0), rot=(math.pi / 2, 0, 0), sides=12)
    for z in (5.6, 8.6, 11.2):
        k.box((0.5, 0.2, 0.8), iron, at=(0, -r(z) + 0.02, z), segments=1)
    # the balcony and its railing
    k.cylinder(R1 + 0.7, 0.3, red, at=(0, 0, H + 0.15), sides=20)
    for i in range(20):
        a = i / 20 * 2 * math.pi
        k.box((0.06, 0.06, 0.9), iron, at=(math.cos(a) * (R1 + 0.6), math.sin(a) * (R1 + 0.6), H + 0.75), segments=1)
    k.torus(R1 + 0.6, 0.05, iron, at=(0, 0, H + 1.2), sides=20, ring_sides=4)
    # the lamp room: glass, the lamp glowing in it, a red dome, a gold top
    k.cylinder(1.5, 2.0, glass, at=(0, 0, H + 1.3), sides=12)
    k.sphere(0.6, glow, at=(0, 0, H + 1.3), segments=12, rings=8)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        k.box((0.08, 0.08, 2.0), iron, at=(math.cos(a) * 1.5, math.sin(a) * 1.5, H + 1.3), segments=1)
    k.sphere(1.75, red, at=(0, 0, H + 2.3), segments=16, rings=8, squash=0.8)
    k.cylinder(0.08, 0.9, gold, at=(0, 0, H + 4.0), sides=6)
    k.sphere(0.16, gold, at=(0, 0, H + 4.45), segments=8, rings=6)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("lighthouse", opts, budget=6000, keep_origin=True)


def sailboat():
    k.empty_scene()
    hull = k.material("boat_hull", "#F7F4EE", "painted", rough=0.5)
    stripe = k.material("boat_stripe", "#5E8FB8", "painted", rough=0.5)
    deck = k.material("oak", "oak", "wood")
    sail = k.material("sail_canvas", "#F4EAD6", "cloth", rough=0.85, two_sided=True)
    pennant = k.material("banner_purple", "#7B5BB5", "cloth")
    # the hull: a long rounded shape, mostly under the water's line (the model's 0)
    k.sphere(1.0, hull, at=(0, 0, 0.15), segments=16, rings=8, scale=(1.1, 3.0, 0.8))
    k.box((1.5, 3.8, 0.12), deck, at=(0, 0.1, 0.62), bevel=0.05)
    k.sphere(1.0, stripe, at=(0, 0, 0.35), segments=16, rings=4, scale=(1.12, 3.02, 0.12))
    # the mast and the sail (a triangle), the boom, a pennant
    k.cylinder(0.07, 7.0, deck, at=(0, -0.4, 0.65 + 3.5), sides=8)
    k.cylinder(0.05, 2.6, deck, at=(0, 0.9, 1.6), rot=(math.pi / 2, 0, 0), sides=6)
    k.ribbon([(0, -0.35, 1.6), (0, -0.35, 7.3)], [2.5, 0.02], sail, side=(0, 1, 0))
    # (the ribbon is wide across: shift it so its back edge is on the mast)
    k.box((0.6, 0.02, 0.35), pennant, at=(0.0, -0.1, 7.75))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("sailboat", opts, budget=3000, keep_origin=True)


def beach_umbrella():
    k.empty_scene()
    pink = k.material("umbrella_pink", "#F2A3B8", "cloth", two_sided=True)
    cream = k.material("umbrella_cream", "#FBF4E8", "cloth", two_sided=True)
    pole = k.material("frame_white", "#FBF8F3", "painted")
    k.cylinder(0.035, 2.4, pole, at=(0, 0, 1.2), sides=8)
    for i in range(8):
        k.lathe([(1.4, 1.9), (0.02, 2.45)], pink if i % 2 else cream, sides=2, arc=(i * 45, i * 45 + 45))
    k.sphere(0.06, pole, at=(0, 0, 2.47), segments=8, rings=5)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("beach_umbrella", opts, budget=600, keep_origin=True)


def sun_lounger():
    k.empty_scene()
    wood = k.material("oak", "oak", "wood")
    cushion = k.material("lounger_cushion", "#8FC3E6", "cloth")
    for x in (-0.3, 0.3):
        k.box((0.06, 1.9, 0.06), wood, at=(x, 0, 0.3), segments=1)
        for y in (-0.8, 0.8):
            k.box((0.06, 0.06, 0.3), wood, at=(x, y, 0.15), segments=1)
    k.box((0.62, 1.3, 0.08), cushion, at=(0, 0.3, 0.38), bevel=0.03)
    k.box((0.62, 0.7, 0.08), cushion, at=(0, -0.62, 0.6), rot=(0.6, 0, 0), bevel=0.03)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("sun_lounger", opts, budget=600, keep_origin=True)


def surfboard():
    k.empty_scene()
    board = k.material("surfboard", "#F6C85F", "painted", rough=0.4)
    stripe = k.material("boat_stripe", "#5E8FB8", "painted", rough=0.5)
    k.sphere(1.0, board, at=(0, 0, 1.0), segments=14, rings=8, scale=(0.28, 0.05, 1.0), rot=(0.12, 0, 0))
    k.box((0.06, 0.1, 1.6), stripe, at=(0, -0.01, 1.0), rot=(0.12, 0, 0))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("surfboard", opts, budget=600, keep_origin=True)


def palm_tree():
    k.empty_scene()
    rng = random.Random(41)
    bark = k.material("palm_bark", "#A88866", "wood")
    ring = k.material("palm_ring", "#8C6E50", "wood")
    frond = k.material("palm_fronds", "#5FA84A", "leaves", rough=0.8, two_sided=True)
    nut = k.material("coconut", "#7A5A3A", "wood")
    # a trunk curving gently to one side, ringed
    p = Vector((0, 0, 0))
    n = 12
    for i in range(n):
        t = i / n
        d = Vector((0.12 + t * 0.2, 0, 0.58)).normalized() * 0.58
        mid = p + d / 2
        o = k.cylinder(0.26 - t * 0.08, 0.6, bark, at=tuple(mid), sides=8, radius_top=0.24 - t * 0.08)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
        k.torus(0.25 - t * 0.08, 0.03, ring, at=tuple(p + d), sides=8, ring_sides=3)
        p = p + d
    top = p
    # fronds arching out and down all round
    for i in range(9):
        a = i / 9 * 2 * math.pi + rng.uniform(-0.15, 0.15)
        L = rng.uniform(2.6, 3.2)
        out = Vector((math.cos(a), math.sin(a), 0))
        path = [top + out * (L * t) + Vector((0, 0, 0.6 * math.sin(t * math.pi) - 1.3 * t * t)) for t in (0, 0.25, 0.5, 0.75, 1.0)]
        k.ribbon([tuple(q) for q in path], [0.15, 0.85, 0.8, 0.5, 0.02], frond)
    for i in range(4):
        a = i / 4 * 2 * math.pi
        k.sphere(0.16, nut, at=tuple(top + Vector((math.cos(a) * 0.25, math.sin(a) * 0.25, -0.25))), segments=8, rings=6)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("palm_tree", opts, budget=2500, keep_origin=True)


lighthouse()
sailboat()
beach_umbrella()
sun_lounger()
surfboard()
palm_tree()

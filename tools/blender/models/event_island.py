"""Event Island (the Explore world, docs/design/EXPLORE_WORLD_PRD.md, stage 5),
like the picture: a little island floating 40 m over the north-west sea. A
Model Script: see docs/BLENDER.md. Makes:

  event_island   all of it in one model, its floating part 40 m up from the
                 model's 0 (where it stands on the sea): a rocky underside
                 narrowing to a point, a grassy top 30 m across with a stone
                 path, a big golden crescent moon standing on it (an arch to
                 walk under), two glowing rings round the moon, pink blossom
                 trees, a small white stage with columns, lanterns, and a
                 hot-air balloon floating beside it. kit.event_island
                 (kit.block_event's place).

Blender's -y is the front (the game's +z). Sizes in metres.

Build it:  tools\\blender\\make-model.ps1 event_island
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
UP = 40.0  # (how high the island floats)
R = 15.0  # (its top's radius)


def event_island():
    k.empty_scene()
    rng = random.Random(91)
    rock = k.material("island_rock", "#A79A8A", "stone")
    rock_dark = k.material("island_rock_dark", "#8A7E70", "stone")
    grass = k.material("island_grass", "#8FC26A", "leaves", rough=0.9)
    path = k.material("pavilion_stone", "#E8E1D4", "stone")
    gold = k.material("moon_gold", "#F5C964", "metal", rough=0.3, emit="#F5B942", emit_strength=0.5)
    ring = k.material("magic_ring", "#9FE7F5", "glass", rough=0.1, alpha=0.8, emit="#6FD8F0", emit_strength=1.0)
    white = k.material("frame_white", "#FBF8F3", "painted")
    blossom = k.material("blossom_pink", "#F4B6CB", "leaves", rough=0.8)
    trunk = k.material("wisteria_bark", "#8A6A52", "wood")
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    balloon_a = k.material("balloon_pink", "#F2A3B8", "cloth")
    balloon_b = k.material("balloon_cream", "#FBF4E8", "cloth")
    basket = k.material("oak", "oak", "wood")

    # the floating rock: a lumpy cone pointing down, its top flat; grass on top
    k.lathe([(0.0, UP - 18), (4, UP - 14), (9, UP - 8), (13, UP - 3), (R + 0.4, UP - 0.3), (R, UP), (0.0, UP)], rock, sides=18, wave=(7, 0.06))
    for i in range(14):  # (lumps of rock round its sides)
        a = rng.uniform(0, 2 * math.pi)
        z = UP - rng.uniform(2, 12)
        rr = (R - 1) * (1 - (UP - z) / 18) + 1.5
        k.sphere(rng.uniform(1.6, 2.8), rock_dark if i % 2 else rock, at=(math.cos(a) * rr, math.sin(a) * rr, z), segments=7, rings=5, squash=0.8)
    k.cylinder(R + 0.2, 0.5, grass, at=(0, 0, UP + 0.2), sides=24)
    # a stone path across it, front to back, under the moon
    k.box((2.4, 2 * R - 2, 0.1), path, at=(0, 0, UP + 0.5))
    # the crescent moon: a thick golden arc standing up, its horns pointing up; two glowing rings round it
    M = 7.0  # (its radius)
    k.lathe([(M - 1.2, -0.5), (M, -0.5), (M, 0.5), (M - 1.2, 0.5)], gold, at=(0, 0, UP + 0.45 + M - 1.0), sides=40, arc=(200, 340 + 180), rot=(math.pi / 2, 0, 0))
    for rr, tilt in ((M + 1.5, 0.35), (M + 2.3, -0.5)):
        k.torus(rr, 0.12, ring, at=(0, 0, UP + 0.45 + M - 1.0), rot=(math.pi / 2 + tilt, tilt * 0.6, 0), sides=40, ring_sides=5)
    # the stage at the back: a round floor, six columns, a ring on top
    cy = R - 5.0
    k.cylinder(3.2, 0.4, white, at=(0, cy, UP + 0.65), sides=20)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        k.cylinder(0.15, 3.0, white, at=(math.cos(a) * 2.7, cy + math.sin(a) * 2.7, UP + 2.35), sides=8)
    k.torus(2.7, 0.18, white, at=(0, cy, UP + 3.9), sides=24, ring_sides=5)
    # blossom trees round the edge, lanterns along the path
    for i in range(6):
        a = (i + 0.5) / 6 * 2 * math.pi
        x, y = math.cos(a) * (R - 3.5), math.sin(a) * (R - 3.5)
        if abs(x) < 3:
            continue
        k.cylinder(0.25, 2.4, trunk, at=(x, y, UP + 0.45 + 1.2), sides=7)
        for j in range(4):
            k.sphere(rng.uniform(1.2, 1.6), blossom, at=(x + rng.uniform(-0.9, 0.9), y + rng.uniform(-0.9, 0.9), UP + 3.2 + rng.uniform(0, 1.0)), segments=9, rings=6)
    for y in (-10.0, -5.0, 0.0):
        for sx in (-1.8, 1.8):
            k.cylinder(0.05, 1.8, white, at=(sx, y, UP + 0.45 + 0.9), sides=6)
            k.sphere(0.18, glow, at=(sx, y, UP + 0.45 + 1.9), segments=8, rings=5)
    # a hot-air balloon floating beside it: pink and cream stripes, a basket
    bx, by, bz = R + 6.0, -4.0, UP + 10.0
    for i in range(8):
        k.lathe([(0.0, -3.0), (2.4, -2.0), (3.3, 0.0), (3.0, 2.0), (1.6, 3.4), (0.0, 3.8)], balloon_a if i % 2 else balloon_b, at=(bx, by, bz), sides=3, arc=(i * 45, i * 45 + 45))
    k.box((1.3, 1.3, 1.0), basket, at=(bx, by, bz - 5.2), bevel=0.06)
    for sx in (-0.55, 0.55):
        for sy in (-0.55, 0.55):
            k.cylinder(0.02, 2.2, basket, at=(bx + sx, by + sy, bz - 3.6), sides=4)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("event_island", opts, budget=12000, keep_origin=True)


event_island()

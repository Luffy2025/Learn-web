"""Bluebell Valley: a valley of flowers and a winding stream (the farm's postcards, stage 6a2: level 15). Its six views,
each one postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "Bluebells as far as I can see!"                a meadow carpeted in blue flowers, soft hills, your pet in it
  2 "A little bridge over the stream."              a small arched wooden bridge over a blue stream, your pet on it
  3 "A butterfly landed on my nose."                your pet close, a bright butterfly on its nose
  4 "I rolled all the way down the flowery hill."   a flowery slope behind, your pet at its foot in the flowers
  5 "Busy bees in the wildflowers."                 pink, yellow and white wildflowers, little striped bees
  6 "Stepping stones across the water."             round flat stones across the stream, your pet on one

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet

GRASS = "#8cc46f"


def base(sky=("#9dcff0", "#fdf0d8")):
    pk.scene(sky_top=sky[0], sky_low=sky[1], sun_dir=(50, 0, 30))
    pk.plane((0, 0, 0), (60, 60), pk.mat("grass", GRASS))
    hill = pk.mat("hill", "#79b465")
    for x, y, r in ((-8, 22, 6), (0, 26, 7), (9, 23, 6), (16, 28, 5)):
        pk.ball((x, y, -2.4), r, hill, scale=(1.5, 1, 0.6))
    tree = pk.mat("tree", "#4f8f52")
    for x, y in ((-6, 14), (5, 16), (10, 12)):
        pk.cyl((x, y, 0.5), 0.12, 1.0, pk.mat("trunk", "#7a5a3a"))
        pk.ball((x, y, 1.5), 0.8, tree)


def bluebells(cx, cy, w, d, n, seed):
    rnd = random.Random(seed)
    blue = pk.mat("bluebell", "#5d7fe0", rough=0.7)
    lilac = pk.mat("bluebell_lilac", "#8f86e8", rough=0.7)
    stem = pk.mat("stem", "#4f9a4a")
    for i in range(n):
        x, y = cx + rnd.uniform(-w, w), cy + rnd.uniform(-d, d)
        h = rnd.uniform(0.12, 0.22)
        pk.cyl((x, y, h / 2), 0.008, h, stem, sides=4, smooth=False)
        pk.cone((x, y, h), 0.035, 0.07, blue if i % 3 else lilac, turn=(180, 0, 0), sides=6)


def stream(y, width=1.0):
    water = pk.mat("stream", "#5fb0d8", rough=0.3)
    pk.plane((0, y, 0.01), (40, width), water)
    bank = pk.mat("bank", "#6aa357")
    for side in (-1, 1):
        pk.box((0, y + side * (width / 2 + 0.05), 0.02), (40, 0.12, 0.05), bank)


def build(n, kind):
    random.seed(300 + n)
    if n == 1:
        base()
        bluebells(0, 2.0, 3.5, 2.6, 260, 1)
        make_pet(kind, "stand", at=(0, 0, 0), face=math.radians(-20))
        bluebells(0, -0.4, 1.0, 0.4, 40, 2)
        return (0.5, -2.3, 0.8), (0.0, 1.0, 0.4), 34
    if n == 2:
        base()
        stream(0.3, 1.2)
        wood = pk.mat("bridge", "#a87a4e")
        rail = pk.mat("bridge_rail", "#8a5f38")
        # (a little humped footbridge across the stream: planks rising to the middle, a rail each side on posts)
        for i in range(11):
            t = -1 + i * 0.2
            pk.box((0, 0.3 + t * 0.85, 0.08 + 0.18 * (1 - t * t)), (0.7, 0.16, 0.05), wood, turn=(-math.degrees(math.atan(-0.36 * t * 0.85 / 0.85)), 0, 0))
        for x in (-0.36, 0.36):
            for i in range(5):
                t = -1 + i * 0.5
                pk.cyl((x, 0.3 + t * 0.85, 0.08 + 0.18 * (1 - t * t) + 0.16), 0.02, 0.32, rail)
            for i in range(4):
                t0, t1 = -1 + i * 0.5, -1 + (i + 1) * 0.5
                z0, z1 = 0.08 + 0.18 * (1 - t0 * t0) + 0.32, 0.08 + 0.18 * (1 - t1 * t1) + 0.32
                y0, y1 = 0.3 + t0 * 0.85, 0.3 + t1 * 0.85
                pk.box((x, (y0 + y1) / 2, (z0 + z1) / 2), (0.04, abs(y1 - y0), 0.04), rail, turn=(math.degrees(math.atan2(z1 - z0, y1 - y0)), 0, 0))
        bluebells(-2.0, 2.4, 1.2, 1.0, 60, 3)
        bluebells(2.2, -1.4, 1.0, 0.6, 50, 4)
        make_pet(kind, "stand", at=(0, 0.3, 0.29), face=math.radians(-90))
        return (2.0, -1.6, 1.0), (0.0, 0.3, 0.4), 32
    if n == 3:
        base()
        bluebells(0, 1.5, 3.0, 1.5, 120, 5)
        make_pet(kind, "sit", at=(0, 0, 0), face=math.radians(-10))
        # (the butterfly on its nose: two pairs of bright wings)
        wing = pk.mat("wing", "#4f8ff0", rough=0.5)
        lower = pk.mat("wing_low", "#7fb4ff", rough=0.5)
        spot = pk.mat("wing_spot", "#ffd24d", rough=0.5)
        # (on the tip of its nose, under its eyes: two pairs of wings spread up in a V, small)
        tip = (0.0, -0.38, 0.39)
        for side in (-1, 1):
            up = pk.ball((tip[0] + side * 0.03, tip[1], tip[2] + 0.025), 0.03, wing, scale=(1.2, 0.12, 0.9))
            up.rotation_euler = (0, math.radians(-side * 35), 0)
            lo = pk.ball((tip[0] + side * 0.022, tip[1], tip[2] - 0.004), 0.018, lower, scale=(1.1, 0.12, 0.9))
            lo.rotation_euler = (0, math.radians(side * 20), 0)
            pk.ball((tip[0] + side * 0.034, tip[1] - 0.004, tip[2] + 0.03), 0.008, spot, scale=(1, 0.3, 1))
        pk.cyl((tip[0], tip[1], tip[2] + 0.012), 0.004, 0.04, pk.mat("body", "#3b2b2b"))
        return (0.32, -1.25, 0.5), (0.0, -0.25, 0.4), 42
    if n == 4:
        base()
        slope = pk.mat("slope", "#93c977")
        pk.plane((0, 3.2, 1.0), (10, 5), slope, turn=(25, 0, 0))  # (rising away from the camera)
        flowers = [pk.mat("fl_pink", "#f59ac0"), pk.mat("fl_yellow", "#ffd75e"), pk.mat("fl_white", "#fbf6ee"), pk.mat("fl_blue", "#6d8ce6")]
        rnd = random.Random(7)
        for i in range(160):
            y = rnd.uniform(1.2, 5)
            x = rnd.uniform(-4, 4)
            z = (y - 1.0) * math.tan(math.radians(25)) + 0.04
            pk.ball((x, y, z), 0.04, flowers[i % 4], scale=(1, 1, 0.5))
        bluebells(0, 0, 1.2, 0.6, 60, 8)
        make_pet(kind, "walk", at=(0.1, 0.2, 0), face=math.radians(-35))
        return (0.6, -2.2, 0.8), (0.0, 1.4, 0.6), 34
    if n == 5:
        base()
        rnd = random.Random(9)
        heads = [pk.mat("w_pink", "#f59ac0"), pk.mat("w_yellow", "#ffd75e"), pk.mat("w_white", "#fbf6ee")]
        stem = pk.mat("w_stem", "#4f9a4a")
        for i in range(70):
            x, y = rnd.uniform(-1.8, 1.8), rnd.uniform(-0.6, 2.2)
            h = rnd.uniform(0.18, 0.35)
            pk.cyl((x, y, h / 2), 0.008, h, stem, sides=4, smooth=False)
            pk.ball((x, y, h), 0.05, heads[i % 3], scale=(1, 1, 0.45))
            pk.ball((x, y, h + 0.02), 0.018, pk.mat("w_eye", "#f2a93b"))
        bee_y = pk.mat("bee_yellow", "#f7c83a")
        bee_b = pk.mat("bee_black", "#2b2622")
        bee_w = pk.mat("bee_wing", "#eef6ff", rough=0.4)
        for x, y, z in ((0.5, 0.2, 0.55), (-0.45, 0.5, 0.65), (0.15, 0.9, 0.5)):
            pk.ball((x, y, z), 0.04, bee_y, scale=(1.4, 1, 1))
            pk.box((x, y, z), (0.02, 0.08, 0.085), bee_b)
            for side in (-1, 1):
                pk.ball((x, y + side * 0.04, z + 0.04), 0.03, bee_w, scale=(1, 0.6, 0.2))
        make_pet(kind, "sit", at=(-0.1, -0.1, 0), face=math.radians(-25))
        return (0.4, -2.0, 0.7), (0.0, 0.5, 0.4), 34
    # (6: stepping stones)
    base()
    stream(0.4, 1.6)
    stone = pk.mat("stone", "#a9a49c")
    for i, (x, y) in enumerate(((-0.9, 0.0), (-0.35, 0.3), (0.2, 0.5), (0.75, 0.8), (1.3, 1.0))):
        pk.cyl((x, y, 0.04), 0.2, 0.08, stone, sides=10)
    bluebells(-1.5, -0.9, 1.0, 0.4, 40, 10)
    bluebells(1.5, 2.2, 1.2, 0.6, 50, 11)
    make_pet(kind, "walk", at=(0.2, 0.5, 0.08), face=math.radians(-60))
    return (0.8, -2.2, 1.1), (0.1, 0.5, 0.2), 32


VIEWS = 6
# (stage 6c2: the together postcard: view 1 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 1, "side": 1, "pose": "stand"}

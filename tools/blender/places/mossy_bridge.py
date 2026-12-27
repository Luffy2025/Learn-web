"""Mossy Bridge: a rope bridge in a green rainforest (the farm's postcards, stage 6a2: level 25). Its six views, each
one postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "The rope bridge wobbles. Eek!"         a plank-and-rope bridge between two big trees, your pet in the middle
  2 "Giant leaves, like umbrellas."         huge round leaves overhead on long stems, your pet sheltering under them
  3 "A waterfall behind the ferns."         a white waterfall into a pool, ferns in front, your pet by the pool
  4 "Bright little frogs on a mossy log."   a mossy log with three bright little frogs, your pet looking at them
  5 "A parrot said hello."                  a red, yellow and blue parrot on a low branch beside your pet
  6 "Mushrooms taller than me!"             big red mushrooms with white spots towering over your pet

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet


def base():
    pk.scene(sky_top="#b9e0c8", sky_low="#f3f6d8", sun_dir=(55, 0, 40), sun_colour="#fff7dc", sun_power=2.4)
    pk.plane((0, 0, 0), (60, 60), pk.mat("forest_floor", "#5f8f4a"))
    green = [pk.mat("canopy1", "#3f7a45"), pk.mat("canopy2", "#4f9150"), pk.mat("canopy3", "#2f6640")]
    trunk = pk.mat("rain_trunk", "#6b5240")
    rnd = random.Random(11)
    for i in range(9):
        x, y = rnd.uniform(-7, 7), rnd.uniform(5, 12)
        h = rnd.uniform(3, 5)
        pk.cyl((x, y, h / 2), rnd.uniform(0.2, 0.35), h, trunk)
        pk.ball((x, y, h), rnd.uniform(1.4, 2.0), green[i % 3], scale=(1.2, 1.2, 0.8))


def fern(x, y, s=1.0):
    leaf = pk.mat("fern", "#5aa84f", rough=0.8)
    for i in range(7):
        a = math.radians(i * 360 / 7)
        pk.cone((x + math.cos(a) * 0.18 * s, y + math.sin(a) * 0.18 * s, 0.14 * s), 0.07 * s, 0.5 * s, leaf, turn=(70, 0, math.degrees(a) - 90), sides=4)


def build(n, kind):
    random.seed(500 + n)
    base()
    if n == 1:
        trunk = pk.mat("big_trunk", "#6b5240")
        rope = pk.mat("rope", "#c9a46a")
        plank = pk.mat("rope_plank", "#a8814f")
        # (a stream far below in a rocky gully: the bridge hangs over it)
        pk.plane((0, 0.4, 0.02), (1.4, 30), pk.mat("gully_water", "#4fa2c9", rough=0.3))
        for side in (-1, 1):
            for i in range(8):
                pk.ball((side * 0.85, -3 + i * 1.2, 0.12), 0.35, pk.mat("gully_rock", "#7d7a72"), scale=(1, 1.4, 0.6), smooth=False, detail=1)
        for x in (-2.0, 2.0):
            pk.cyl((x, 0.4, 2.0), 0.4, 4.0, trunk)
        for i in range(15):
            x = -1.6 + i * (3.2 / 14)
            sag = 0.25 * math.cos(math.pi * (x / 3.2))
            pk.box((x, 0.4, 1.2 - sag), (0.18, 0.6, 0.04), plank)
        for side in (-0.3, 0.3):
            for i in range(15):
                x0, x1 = -1.6 + i * (3.2 / 15), -1.6 + (i + 1) * (3.2 / 15)
                z0, z1 = 1.62 - 0.25 * math.cos(math.pi * (x0 / 3.2)), 1.62 - 0.25 * math.cos(math.pi * (x1 / 3.2))
                pk.cyl(((x0 + x1) / 2, 0.4 + side, (z0 + z1) / 2), 0.018, (x1 - x0) * 1.05, rope, turn=(0, 90 - math.degrees(math.atan2(z1 - z0, x1 - x0)), 0), sides=6)
                if i % 3 == 0:
                    pk.cyl((x0, 0.4 + side, (z0 + 1.2 - 0.25 * math.cos(math.pi * (x0 / 3.2))) / 2), 0.012, z0 - (1.2 - 0.25 * math.cos(math.pi * (x0 / 3.2))), rope, sides=4)
        make_pet(kind, "stand", at=(0, 0.4, 0.97), face=math.radians(-20))
        return (0.7, -2.6, 0.9), (0.0, 0.4, 1.0), 32
    if n == 2:
        stalk = pk.mat("leaf_stalk", "#4f8f3f")
        leaf = pk.mat("giant_leaf", "#58a74e", rough=0.7)
        for x, y, h, r in ((-0.4, 0.4, 1.0, 0.55), (0.45, 0.6, 1.2, 0.6), (0.0, 1.0, 0.9, 0.5)):
            pk.cyl((x, y, h / 2), 0.025, h, stalk)
            pk.ball((x, y, h), r, leaf, scale=(1, 1, 0.12))
        fern(-1.2, 0.4)
        fern(1.3, 0.2)
        make_pet(kind, "sit", at=(0, 0.3, 0), face=math.radians(-20))
        return (0.4, -2.0, 0.6), (0.0, 0.5, 0.55), 34
    if n == 3:
        rock = pk.mat("fall_rock", "#7d7a72")
        pk.box((0, 2.6, 1.3), (3.0, 0.8, 2.6), rock, bevel=0.2)
        water = pk.mat("fall", "#e6f6ff", rough=0.2, glow=0.6)
        pk.box((0, 2.15, 1.2), (0.8, 0.06, 2.4), water)
        pool = pk.mat("pool", "#4fa2c9", rough=0.2)
        pk.cyl((0, 1.5, 0.01), 1.1, 0.02, pool, sides=24)
        foam = pk.mat("foam", "#f2fbff")
        for i in range(6):
            pk.ball((-0.3 + i * 0.12, 1.95, 0.04), 0.08, foam, scale=(1, 1, 0.4))
        fern(-0.9, 0.3)
        fern(0.9, 0.1, 1.1)
        make_pet(kind, "sit", at=(0.15, 0.25, 0), face=math.radians(170))
        return (0.5, -1.8, 0.9), (0.0, 1.6, 0.8), 32
    if n == 4:
        log = pk.mat("log", "#6b5240")
        moss = pk.mat("moss", "#6fae4a", rough=1.0)
        pk.cyl((0.4, 0.5, 0.18), 0.18, 1.6, log, turn=(0, 90, 15))
        pk.ball((0.4, 0.5, 0.3), 0.22, moss, scale=(3.6, 0.9, 0.35))
        for x, colour in ((0.0, "#ff6b3d"), (0.4, "#3dd3ff"), (0.8, "#b8f03c")):
            frog = pk.mat("frog_" + colour, colour, rough=0.4)
            fx = x
            fy = 0.5 + (fx - 0.4) * math.tan(math.radians(15))
            pk.ball((fx, fy, 0.4), 0.05, frog, scale=(1.2, 1, 0.8))
            for side in (-1, 1):
                pk.ball((fx + side * 0.03, fy - 0.03, 0.45), 0.016, pk.mat("frog_eye", "#1d1d1d"))
        fern(-1.2, 1.0)
        make_pet(kind, "sit", at=(-0.35, 0.0, 0), face=math.radians(-60))
        return (0.4, -1.8, 0.8), (0.2, 0.4, 0.35), 36
    if n == 5:
        branch = pk.mat("branch", "#6b5240")
        pk.cyl((0.6, 0.4, 0.75), 0.05, 1.4, branch, turn=(0, 80, 10))
        red = pk.mat("parrot_red", "#e53935")
        blue = pk.mat("parrot_blue", "#1e88e5")
        yellow = pk.mat("parrot_yellow", "#fdd835")
        px, py, pz = 0.55, 0.4, 0.92
        pk.ball((px, py, pz), 0.08, red, scale=(0.9, 0.9, 1.3))
        pk.ball((px, py - 0.02, pz + 0.13), 0.06, red)
        pk.cone((px, py - 0.08, pz + 0.12), 0.02, 0.05, pk.mat("beak", "#f2f0e6"), turn=(90, 0, 0), sides=6)
        for side in (-1, 1):
            pk.ball((px + side * 0.07, py + 0.01, pz - 0.01), 0.05, blue, scale=(0.4, 0.8, 1.4))
        pk.cone((px, py + 0.05, pz - 0.18), 0.04, 0.22, yellow, turn=(180, 0, 0), sides=4)
        for side in (-1, 1):
            pk.ball((px + side * 0.025, py - 0.05, pz + 0.16), 0.01, pk.mat("parrot_eye", "#1d1d1d"))
        fern(-1.0, 0.6)
        make_pet(kind, "sit", at=(-0.1, 0.1, 0), face=math.radians(-55))
        return (0.3, -1.9, 0.8), (0.25, 0.3, 0.55), 36
    # (6: mushrooms taller than me)
    stem = pk.mat("mush_stem", "#f2ead8")
    cap = pk.mat("mush_cap", "#d8423a", rough=0.6)
    dot = pk.mat("mush_dot", "#fbf6ee")
    for x, y, h, r in ((-0.6, 0.6, 1.1, 0.45), (0.65, 0.8, 0.9, 0.38), (0.1, 1.5, 1.3, 0.5)):
        pk.cyl((x, y, h / 2), r * 0.3, h, stem)
        pk.ball((x, y, h), r, cap, scale=(1, 1, 0.55))
        for i in range(6):
            a = i * math.pi / 3
            pk.ball((x + math.cos(a) * r * 0.6, y + math.sin(a) * r * 0.6, h + r * 0.3), r * 0.1, dot, scale=(1, 1, 0.5))
    make_pet(kind, "sit", at=(0.05, 0.1, 0), face=math.radians(-20))
    return (0.4, -2.2, 0.6), (0.0, 0.6, 0.7), 32


VIEWS = 6
# (stage 6c2: the together postcard: view 3 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 3, "side": -1, "pose": "sit"}

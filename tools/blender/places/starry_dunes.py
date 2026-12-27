"""Starry Dunes: sand dunes under a sky of stars (the farm's postcards, stage 6a2: level 50). Its six views, each one
postcard (its words: the numbers model's PLACES lines), your pet painted into each. A night place: a deep blue sky full
of stars, the sand pale in the moonlight, a soft fill from the camera's side so your pet is never a silhouette.

  1 "So many stars tonight!"              rolling dunes under a sky full of stars, your pet looking up
  2 "Rolling down a big dune."            a big dune's slope, your pet tumbling at its foot, its trail in the sand
  3 "A tent glowing in the dark."         a little tent lit warm from inside, your pet sitting by its door
  4 "A shooting star! I made a wish."     a bright shooting star with its tail over the dunes, your pet watching
  5 "Flowers by the oasis."               a small pool with two palms and bright desert flowers, your pet beside it
  6 "The moon over the dunes."            a big pale moon low over the dunes, your pet on a crest

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet


def base(seed=1):
    pk.scene(sky_top="#172a5a", sky_low="#4a5f9a", sun_dir=(35, 0, 150), sun_colour="#bcd0ff", sun_power=1.6)
    pk.fill(1.2, "#c8d4ff", (60, 0, -20))
    sand = pk.mat("night_sand", "#d9c8a8")
    pk.plane((0, 0, 0), (80, 80), sand)
    dune = pk.mat("dune", "#cdb994")
    rnd = random.Random(seed)
    for i in range(6):
        pk.ball((rnd.uniform(-14, 14), rnd.uniform(9, 20), -2.2), rnd.uniform(3.5, 5.5), dune, scale=(2.0, 1.2, 0.7))
    pk.stars(70, seed)


def build(n, kind):
    random.seed(800 + n)
    if n == 1:
        base(1)
        make_pet(kind, "sit", at=(0, 0.2, 0), face=math.radians(170))
        return (0.6, -2.2, 0.6), (0.0, 6.0, 1.7), 28
    if n == 2:
        base(2)
        slope = pk.mat("big_dune", "#d2bf9b")
        pk.plane((0, 3.0, 1.0), (10, 5), slope, turn=(24, 0, 0))  # (rising away from the camera)
        trail = pk.mat("trail", "#bfa97f")
        for i in range(8):
            y = 2.6 - i * 0.24
            pk.ball((0.1 + 0.05 * i, y, max(0.01, 1 + (y - 3) * math.tan(math.radians(24)) + 0.02)), 0.09, trail, scale=(1.4, 1, 0.2))
        make_pet(kind, "walk", at=(0.4, 0.1, 0), face=math.radians(-40))
        return (0.6, -2.2, 0.8), (0.1, 1.4, 0.7), 32
    if n == 3:
        base(3)
        canvas = pk.mat("tent", "#e6a65a", glow=0.6)
        pk.cone((0.55, 0.9, 0.45), 0.7, 0.9, canvas, sides=4)
        pk.box((0.55, 0.42, 0.25), (0.28, 0.02, 0.45), pk.mat("tent_door", "#ffd98a", glow=4))
        pk.lamp((0.55, 0.7, 0.4), power=40)
        make_pet(kind, "sit", at=(-0.15, 0.15, 0), face=math.radians(-35))
        return (0.3, -2.0, 0.7), (0.2, 0.6, 0.45), 32
    if n == 4:
        base(4)
        streak = pk.mat("shooting", "#fff4c8", glow=10)
        head = (2.2, 12, 8.5)
        pk.ball(head, 0.35, streak)
        for i in range(1, 9):
            pk.ball((head[0] - i * 0.55, head[1], head[2] + i * 0.22), 0.3 - i * 0.03, streak, scale=(1.6, 1, 0.6))
        make_pet(kind, "sit", at=(0, 0.2, 0), face=math.radians(165))
        return (0.7, -2.2, 0.65), (0.6, 6.0, 1.8), 28
    if n == 5:
        base(5)
        pk.cyl((0.5, 1.0, 0.01), 0.75, 0.02, pk.mat("oasis", "#3f6fa8", rough=0.2), sides=20)
        trunk = pk.mat("oasis_trunk", "#8a6a48")
        frond = pk.mat("oasis_frond", "#3f8a5a")
        for x, y in ((1.3, 1.6), (-0.2, 1.8)):
            pk.cyl((x, y, 0.8), 0.07, 1.6, trunk, sides=8)
            for i in range(6):
                b = math.radians(i * 60)
                pk.ball((x + math.cos(b) * 0.4, y + math.sin(b) * 0.4, 1.55), 0.38, frond, scale=(1.0, 0.25, 0.08)).rotation_euler = (math.radians(-15), 0, b)
        rnd = random.Random(9)
        colours = [pk.mat("desert_pink", "#ff7fb0", glow=0.4), pk.mat("desert_yellow", "#ffd24d", glow=0.4), pk.mat("desert_white", "#fbf6ee", glow=0.4)]
        for i in range(24):
            a = rnd.uniform(0, math.tau)
            r = rnd.uniform(0.8, 1.05)
            pk.ball((0.5 + math.cos(a) * r, 1.0 + math.sin(a) * r * 0.8, 0.06), 0.045, colours[i % 3], scale=(1, 1, 0.5))
        make_pet(kind, "sit", at=(-0.3, 0.1, 0), face=math.radians(-40))
        return (0.3, -1.9, 0.8), (0.3, 0.8, 0.4), 32
    # (6: the moon)
    base(6)
    pk.ball((-1.0, 30, 4.0), 2.6, pk.mat("moon", "#f6f1d8", glow=5))
    crest = pk.mat("crest", "#d6c4a0")
    pk.ball((0, 0.3, -1.0), 1.4, crest, scale=(1.8, 1.2, 0.8))
    make_pet(kind, "sit", at=(0.1, 0.25, 0.1), face=math.radians(165))
    return (0.6, -2.1, 0.6), (-0.4, 8.0, 2.3), 28


VIEWS = 6
# (stage 6c2: the together postcard: view 1 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 1, "side": -1, "pose": "sit", "back": 1.0, "aim": 0.95}

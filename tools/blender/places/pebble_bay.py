"""Pebble Bay: a seaside town of little boats and striped huts (the farm's postcards, stage 6a1: the first place, level
10). Its six views, each one postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "The little boats bob in the harbour."     your pet on a wooden jetty, three little boats on the blue water
  2 "Striped huts all along the beach!"        a row of striped beach huts on the sand, your pet in front
  3 "I found a shell as big as my paw."         your pet beside a big pink scallop shell on the sand
  4 "The lighthouse winks at me."               a red and white lighthouse on the rocks, its light lit, your pet looking up
  5 "A picnic by the water. Yum!"              a checked blanket, a basket and a snack from the bag, your pet sitting
  6 "Waves to chase and sand to dig."           your pet trotting at the water's edge, a little sandcastle and a spade

Each view: build(kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet

SAND = "#f1d9a6"
SEA = "#4fa7c4"
SEA_DEEP = "#3b86a8"


def base(sea_y=2.4, sky=("#8fc3ea", "#fde6c8")):
    pk.scene(sky_top=sky[0], sky_low=sky[1], sun_dir=(48, 0, 28))
    pk.plane((0, -2, 0), (40, 12), pk.mat("sand", SAND))
    pk.plane((0, sea_y + 20, 0.02), (60, 40), pk.mat("sea", SEA, rough=0.35))
    # (soft foam where the sea meets the sand)
    foam = pk.mat("foam", "#f7fbfb", rough=0.6)
    for i in range(14):
        pk.ball((-6 + i * 0.9 + random.uniform(-0.2, 0.2), sea_y + 0.05, 0.02), 0.28, foam, scale=(1.6, 0.35, 0.08))
    # (far hills over the bay, a few pebbles)
    hill = pk.mat("hill", "#9cc58a")
    for x, r in ((-9, 4), (-3, 3), (5, 4.5), (12, 3.5)):
        pk.ball((x, 26, -1), r, hill, scale=(1.4, 1, 0.55))
    peb = pk.mat("pebble", "#b8aea0")
    for i in range(10):
        pk.ball((random.uniform(-3, 3), random.uniform(-1.5, 1.5), 0.02), random.uniform(0.04, 0.08), peb, scale=(1.2, 1, 0.5))


def boat(x, y, colour, turn=0):
    hull = pk.mat("hull_" + colour, colour)
    trim = pk.mat("trim", "#fbf6ee")
    pk.box((x, y, 0.12), (1.1, 0.42, 0.26), hull, turn=(0, 0, turn), bevel=0.06)
    pk.box((x, y, 0.27), (1.12, 0.44, 0.04), trim, turn=(0, 0, turn))
    pk.cyl((x, y, 0.75), 0.025, 1.0, pk.mat("mast", "#7a5a3a"))
    pk.cone((x + 0.18, y, 0.7), 0.3, 0.75, pk.mat("sail", "#fff8ec"), turn=(0, 0, 0), sides=3)


def hut(x, y, colour):
    stripe = pk.mat("stripe_" + colour, colour)
    white = pk.mat("hut_white", "#fbf6ee")
    for i in range(5):
        pk.box((x - 0.36 + i * 0.18, y, 0.6), (0.18, 0.9, 1.2), stripe if i % 2 == 0 else white)
    pk.box((x, y, 1.32), (1.05, 1.05, 0.08), pk.mat("roof", "#e7735c"), turn=(0, 8, 0))
    pk.box((x, y - 0.46, 0.4), (0.36, 0.04, 0.7), pk.mat("door", "#6f8fb8"))


def lighthouse(x, y):
    red = pk.mat("lh_red", "#d9574b")
    white = pk.mat("lh_white", "#fbf6ee")
    rock = pk.mat("rock", "#8f8a82")
    for i in range(4):
        pk.ball((x + random.uniform(-0.7, 0.7), y + random.uniform(-0.5, 0.5), 0.1), random.uniform(0.4, 0.7), rock, scale=(1.2, 1, 0.6), smooth=False, detail=1)
    for i in range(5):
        pk.cyl((x, y, 0.5 + i * 0.6), 0.42 - i * 0.04, 0.6, red if i % 2 == 0 else white, top=0.38 - i * 0.04)
    pk.cyl((x, y, 3.55), 0.3, 0.5, pk.mat("lamp", "#ffe9a3", glow=6))
    pk.cone((x, y, 4.05), 0.42, 0.5, red, sides=16)


def build(n, kind):
    random.seed(100 + n)
    if n == 1:
        base(sea_y=-0.4)
        wood = pk.mat("plank", "#a87a4e")
        for i in range(9):
            pk.box((0, -0.6 + i * 0.32, 0.3), (1.0, 0.28, 0.06), wood)
        for x in (-0.48, 0.48):
            for yy in (-0.6, 0.8, 2.0):
                pk.cyl((x, yy, 0.1), 0.05, 0.6, pk.mat("post", "#7a5a3a"))
        boat(-1.6, 1.6, "#e7735c", turn=20)
        boat(1.7, 2.4, "#6f8fb8", turn=-15)
        boat(0.3, 4.2, "#f2c14e", turn=5)
        make_pet(kind, "sit", at=(0.05, 0.2, 0.33), face=math.radians(160))
        return (2.2, -2.6, 1.6), (0.2, 1.2, 0.4), 34
    if n == 2:
        base(sea_y=5)
        for i, c in enumerate(("#e7735c", "#6f8fb8", "#f2c14e", "#7cbf8e", "#c98bd0")):
            hut(-3 + i * 1.45, 1.6, c)
        make_pet(kind, "stand", at=(0.1, -0.3, 0), face=math.radians(-25))
        return (0.6, -3.6, 1.1), (0.0, 1.2, 0.6), 30
    if n == 3:
        base(sea_y=3)
        shell = pk.mat("shell", "#f4a7a0", rough=0.55)
        ridge = pk.mat("shell_ridge", "#e5857f", rough=0.55)
        cx, cy = 0.42, 0.05
        # (a scallop standing on its hinge, its ribs fanning up and out: as big as the pet's head and more)
        for i in range(11):
            a = math.radians(-75 + i * 15)
            pk.cone((cx + math.sin(a) * 0.13, cy, 0.05 + math.cos(a) * 0.13), 0.05, 0.3, shell if i % 2 else ridge, turn=(0, math.degrees(a), 0), sides=6, smooth=True)
        pk.box((cx, cy, 0.03), (0.12, 0.06, 0.06), ridge, bevel=0.02)
        make_pet(kind, "sit", at=(0.0, 0.05, 0), face=math.radians(-60))
        return (0.35, -1.6, 0.55), (0.25, 0.2, 0.22), 38
    if n == 4:
        base(sea_y=1.5, sky=("#7fb0e0", "#ffd9b0"))
        lighthouse(1.4, 4.4)
        make_pet(kind, "sit", at=(-0.3, 0.2, 0), face=math.radians(160))
        return (-1.4, -2.6, 0.6), (0.4, 2.4, 1.3), 28
    if n == 5:
        base(sea_y=2.2)
        red = pk.mat("check_red", "#e06a5e")
        white = pk.mat("check_white", "#fbf3e6")
        for i in range(4):
            for j in range(4):
                pk.box((-0.6 + i * 0.4, -0.3 + j * 0.4, 0.01), (0.4, 0.4, 0.01), red if (i + j) % 2 == 0 else white)
        basket = pk.mat("basket", "#c4914f")
        pk.cyl((0.55, 0.5, 0.15), 0.22, 0.3, basket, sides=12)
        pk.torus((0.55, 0.5, 0.36), 0.18, 0.025, basket, turn=(90, 0, 0))
        # (a snack from the bag: a potato, an apple-red tomato, a little bread roll)
        pk.ball((0.2, -0.1, 0.06), 0.06, pk.mat("potato", "#c79a5b"), scale=(1.3, 1, 0.8))
        pk.ball((0.05, 0.1, 0.06), 0.055, pk.mat("tomato", "#e0483c"))
        pk.ball((0.3, 0.2, 0.05), 0.07, pk.mat("roll", "#e8b56c"), scale=(1.3, 1, 0.7))
        make_pet(kind, "sit", at=(-0.35, 0.05, 0.02), face=math.radians(150))
        return (0.9, -2.2, 1.3), (0.0, 0.3, 0.2), 34
    # (6: the water's edge)
    base(sea_y=0.5)
    castle = pk.mat("castle", "#e6c78f")
    pk.cyl((-0.9, -0.3, 0.15), 0.25, 0.3, castle, top=0.2, sides=10)
    for a in range(4):
        pk.cyl((-0.9 + math.cos(a * 1.57) * 0.28, -0.3 + math.sin(a * 1.57) * 0.28, 0.2), 0.09, 0.4, castle, top=0.07, sides=8)
    pk.box((-0.5, -0.55, 0.12), (0.06, 0.4, 0.04), pk.mat("spade", "#4aa3d9"), turn=(30, 0, 30))
    make_pet(kind, "walk", at=(0.35, 0.1, 0), face=math.radians(120))
    return (0.2, -2.6, 1.1), (0.0, 0.6, 0.3), 32


VIEWS = 6
# (stage 6c2: the together postcard: view 1 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 1, "side": -1, "pose": "sit", "gap": 0.52, "back": 0.7}

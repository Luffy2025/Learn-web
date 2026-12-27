"""Snowcap Village: a snowy mountain village of wooden houses (the farm's postcards, stage 6a1: the second place, level
10). Its six views, each one postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "Snow up to my nose!"                     your pet sunk in soft snow among snowy pines
  2 "Smoke curls from every chimney."         a row of wooden houses, snow on their roofs, puffs of smoke
  3 "A sled ride down the hill. Whee!"        your pet on a red sled on a snowy slope
  4 "Warm by the fire at the inn."            the inn's lit windows, a crackling fire pit, your pet sitting by it
  5 "The mountains glow pink at sunrise."     big mountains glowing pink, your pet on a snowy rise
  6 "I made a little snow friend."            a little snowman with a carrot nose and a scarf beside your pet

Each view: build(kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet

SNOW = "#f3f6fb"


def base(sky=("#9cc2ea", "#f6e3e8"), sun=(45, 0, 40), mountains=True, pink=False):
    pk.scene(sky_top=sky[0], sky_low=sky[1], sun_dir=sun, sun_colour="#ffc9c9" if pink else "#fff4ea", sun_power=3.2 if pink else 2.6)
    pk.plane((0, 0, 0), (60, 60), pk.mat("snow", SNOW, rough=0.8))
    if mountains:
        rockm = pk.mat("mountain", "#c98fae" if pink else "#8e9bb4")
        cap = pk.mat("cap", "#ffd9e4" if pink else "#fbfdff")
        for x, h in ((-12, 9), (-4, 12), (6, 10), (15, 8)):
            pk.cone((x, 30, h / 2 - 1), h * 0.75, h, rockm, sides=7)
            pk.cone((x, 30, h - 1.6 - h * 0.12), h * 0.3, h * 0.36, cap, sides=7)


def pine(x, y, s=1.0):
    green = pk.mat("pine", "#3f6b52")
    white = pk.mat("pine_snow", "#f8fbff")
    pk.cyl((x, y, 0.2 * s), 0.07 * s, 0.4 * s, pk.mat("bark", "#6b4a32"))
    for i in range(3):
        pk.cone((x, y, (0.55 + i * 0.4) * s), (0.6 - i * 0.15) * s, 0.7 * s, green, sides=9)
        pk.cone((x, y, (0.72 + i * 0.4) * s), (0.32 - i * 0.08) * s, 0.36 * s, white, sides=9)


def house(x, y, w=1.6, smoke=True, lit=False):
    wood = pk.mat("wood", "#a0643c")
    roof = pk.mat("roof_snow", "#f8fbff")
    pk.box((x, y, 0.6), (w, 1.4, 1.2), wood)
    # (the roof: two slabs meeting at the ridge, a little over the walls; the gable's triangle in wood)
    t = math.radians(32)
    half = (w / 2 + 0.12) / math.cos(t)
    for side in (-1, 1):
        pk.box((x + side * (w / 4 + 0.03), y, 1.2 + (w / 4) * math.tan(t) + 0.06), (half, 1.55, 0.12), roof, turn=(0, side * 32, 0))
    pk.cone((x, y, 1.2 + 0.001), w / 2 / math.cos(math.radians(45)), (w / 2) * math.tan(t) * 2, wood, turn=(0, 0, 45), sides=4)
    pk.box((x, y - 0.71, 0.42), (0.34, 0.04, 0.7), pk.mat("door", "#6b3d24"))
    win = pk.mat("window_lit" if lit else "window", "#ffd27a" if lit else "#a9c8e8", glow=3 if lit else 0)
    for dx in (-0.48, 0.48):
        pk.box((x + dx * w / 1.6, y - 0.71, 0.75), (0.28, 0.04, 0.26), win)
    pk.box((x + w * 0.3, y + 0.3, 1.7), (0.22, 0.22, 0.6), pk.mat("chimney", "#8a5a3c"))
    if smoke:
        puff = pk.mat("smoke", "#e8eaf0", rough=1.0)
        for i in range(4):
            pk.ball((x + w * 0.3 + i * 0.12, y + 0.3 + i * 0.05, 2.15 + i * 0.32), 0.14 + i * 0.05, puff)


def build(n, kind):
    random.seed(200 + n)
    if n == 1:
        base()
        for x, y, s in ((-1.4, 1.2, 1.2), (1.5, 1.8, 1.4), (0.4, 3.0, 1.1), (-2.6, 3.4, 1.3)):
            pine(x, y, s)
        make_pet(kind, "stand", at=(0, 0, -0.24), face=math.radians(-20))
        drift = pk.mat("drift", "#eef3fa", rough=0.85)
        for dx, dy in ((-0.22, -0.05), (0.0, -0.16), (0.24, -0.04), (0.05, 0.18)):
            pk.ball((dx, dy, 0.0), 0.26, drift, scale=(1.4, 1.2, 0.6))
        return (0.3, -1.5, 0.6), (0.0, 0.4, 0.3), 36
    if n == 2:
        base()
        house(-2.0, 2.2, smoke=True)
        house(0.2, 2.6, w=1.8, smoke=True)
        house(2.4, 2.0, smoke=True)
        pine(-3.6, 3.6, 1.3)
        make_pet(kind, "stand", at=(0.2, 0.2, 0), face=math.radians(200))
        return (0.4, -3.4, 1.3), (0.0, 2.0, 1.2), 28
    if n == 3:
        base()
        hill = pk.mat("slope", "#eef3fb", rough=0.8)
        pk.plane((0, 4.2, 1.3), (14, 8), hill, turn=(22, 0, 0))  # (rising away from the camera)
        red = pk.mat("sled", "#d8473e")
        pk.box((0, 0.6, 0.12), (0.4, 0.85, 0.05), red, turn=(-12, 0, 0))
        for dx in (-0.18, 0.18):
            pk.box((dx, 0.6, 0.05), (0.03, 0.95, 0.03), pk.mat("runner", "#5b3a26"), turn=(-12, 0, 0))
        pine(-1.8, 2.2, 1.1)
        pine(1.9, 3.0, 1.3)
        make_pet(kind, "sit", at=(0, 0.6, 0.15), face=math.radians(-20))
        return (1.2, -1.9, 0.9), (0.0, 1.0, 0.5), 32
    if n == 4:
        base(sky=("#5a6fa8", "#e7a7a0"), sun=(10, 0, 40), mountains=False)
        house(0.2, 3.2, w=1.8, smoke=True, lit=True)
        log = pk.mat("log", "#6b4a32")
        stone = pk.mat("fire_stone", "#8d8a86")
        for i in range(8):
            a = i * math.pi / 4
            pk.ball((-0.55 + math.cos(a) * 0.26, 0.1 + math.sin(a) * 0.26, 0.04), 0.06, stone, scale=(1.2, 1, 0.7))
        for a in (0, 60, 120):
            pk.cyl((-0.55, 0.1, 0.06), 0.045, 0.42, log, turn=(90, 0, a))
        pk.cone((-0.55, 0.1, 0.24), 0.15, 0.36, pk.mat("flame", "#ff9a3c", glow=8), sides=8)
        pk.cone((-0.55, 0.1, 0.2), 0.08, 0.26, pk.mat("flame_in", "#ffe07a", glow=10), sides=8)
        make_pet(kind, "sit", at=(0.12, -0.05, 0), face=math.radians(-55))
        return (0.5, -2.1, 0.75), (-0.15, 0.6, 0.45), 32
    if n == 5:
        base(sky=("#f4b6c4", "#ffe1c8"), sun=(12, 0, 200), pink=True)
        rise = pk.mat("rise", "#f9e8ee", rough=0.8)
        pk.ball((0, 0.3, -1.1), 1.5, rise, scale=(1.6, 1.2, 0.8))
        make_pet(kind, "sit", at=(0.1, 0.25, 0.08), face=math.radians(150))
        return (0.9, -2.3, 0.75), (0.0, 6.0, 1.8), 30
    # (6: the snow friend)
    base()
    snowman = pk.mat("snowman", "#fbfdff", rough=0.85)
    pk.ball((0.5, 0.2, 0.22), 0.24, snowman)
    pk.ball((0.5, 0.2, 0.58), 0.17, snowman)
    pk.ball((0.5, 0.2, 0.84), 0.12, snowman)
    pk.cone((0.5, 0.06, 0.84), 0.025, 0.14, pk.mat("carrot", "#f08c2a"), turn=(90, 0, 0), sides=8)
    coal = pk.mat("coal", "#2b2b2f")
    for dx in (-0.04, 0.04):
        pk.ball((0.5 + dx, 0.09, 0.88), 0.015, coal)
    pk.torus((0.5, 0.2, 0.72), 0.12, 0.035, pk.mat("scarf", "#3f7fc4"))
    pine(-1.6, 2.2, 1.2)
    pine(1.9, 2.8, 1.3)
    make_pet(kind, "sit", at=(-0.15, 0.1, 0), face=math.radians(160))
    return (0.6, -2.2, 0.9), (0.2, 0.4, 0.45), 34


VIEWS = 6
# (stage 6c2: the together postcard: view 5 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 5, "side": -1, "pose": "sit", "back": 1.0, "aim": 0.95}

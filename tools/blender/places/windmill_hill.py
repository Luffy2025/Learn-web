"""Windmill Hill: a hill of windmills and tulip fields (the farm's postcards, stage 6a2: level 30). Its six views, each
one postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "The windmills wave their arms."        three windmills on a green hill, their sails turning, your pet below
  2 "Rows and rows of tulips."              long stripes of red, yellow and pink tulips, your pet at the front
  3 "A ride in a little wooden cart."       your pet sitting in a small wooden cart with round wheels
  4 "Clogs by the door, just my size."      a cottage door with a pair of little wooden clogs, your pet beside them
  5 "A picnic by the canal."                a canal, a checked cloth with cheese and bread, your pet sitting
  6 "The sails go round and round."         one windmill close, its big sails over your pet looking up

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet


def base():
    pk.scene(sky_top="#8ec5ee", sky_low="#fbe9cf", sun_dir=(48, 0, 30))
    pk.plane((0, 0, 0), (60, 60), pk.mat("meadow", "#93c66f"))
    hill = pk.mat("hill", "#83ba62")
    pk.ball((0, 16, -5), 10, hill, scale=(2.2, 1, 0.65))


def windmill(x, y, s=1.0, turn=0):
    body = pk.mat("mill_body", "#c9724e")
    cap = pk.mat("mill_cap", "#5b3a2a")
    sail = pk.mat("mill_sail", "#fbf3e6")
    frame = pk.mat("mill_frame", "#6b4a32")
    pk.cyl((x, y, 1.2 * s), 0.55 * s, 2.4 * s, body, top=0.38 * s, sides=8)
    pk.cone((x, y, 2.75 * s), 0.5 * s, 0.7 * s, cap, sides=8)
    hub = (x, y - 0.45 * s, 2.25 * s)
    pk.ball(hub, 0.09 * s, frame)
    for i in range(4):
        a = math.radians(turn + i * 90)
        cx, cz = math.cos(a) * 0.85 * s, math.sin(a) * 0.85 * s
        pk.box((hub[0] + cx, hub[1] - 0.04, hub[2] + cz), (0.05 * s, 0.03 * s, 1.6 * s), frame, turn=(0, -math.degrees(a) + 90, 0))
        pk.box((hub[0] + cx * 1.05 + math.sin(a) * 0.14 * s, hub[1] - 0.06, hub[2] + cz * 1.05 - math.cos(a) * 0.14 * s), (0.26 * s, 0.02 * s, 1.3 * s), sail, turn=(0, -math.degrees(a) + 90, 0))
    door = pk.mat("mill_door", "#4a3020")
    pk.box((x, y - 0.5 * s, 0.3 * s), (0.3 * s, 0.05, 0.6 * s), door)


def tulips(cx, cy, w, rows, seed):
    rnd = random.Random(seed)
    colours = [pk.mat("tulip_red", "#e0453b"), pk.mat("tulip_yellow", "#f5c33b"), pk.mat("tulip_pink", "#f08cb3")]
    stem = pk.mat("tulip_stem", "#4f9a4a")
    for r in range(rows):
        colour = colours[r % 3]
        y = cy + r * 0.45
        for i in range(int(w / 0.14)):
            x = cx - w / 2 + i * 0.14 + rnd.uniform(-0.03, 0.03)
            h = rnd.uniform(0.18, 0.24)
            pk.cyl((x, y, h / 2), 0.008, h, stem, sides=4, smooth=False)
            pk.ball((x, y, h), 0.035, colour, scale=(1, 1, 1.3))


def build(n, kind):
    random.seed(600 + n)
    base()
    if n == 1:
        windmill(-2.2, 6, 1.0, 15)
        windmill(0.6, 8, 1.1, 40)
        windmill(3.2, 6.5, 0.95, 70)
        tulips(0, 1.2, 4, 3, 1)
        make_pet(kind, "sit", at=(0, -0.1, 0), face=math.radians(-15))
        return (0.4, -2.6, 0.9), (0.2, 4.0, 1.25), 28
    if n == 2:
        tulips(0, 0.6, 5, 7, 2)
        windmill(2.5, 8, 1.0, 25)
        make_pet(kind, "stand", at=(0, 0.0, 0), face=math.radians(-25))
        return (0.5, -2.2, 1.1), (0.0, 1.6, 0.3), 32
    if n == 3:
        wood = pk.mat("cart", "#a87a4e")
        dark = pk.mat("cart_dark", "#6b4a32")
        pk.box((0, 0.2, 0.32), (0.75, 0.55, 0.06), wood)
        for x in (-0.36, 0.36):
            pk.box((x, 0.2, 0.44), (0.04, 0.55, 0.22), wood)
        for y in (-0.06, 0.46):
            pk.box((0, y, 0.44), (0.75, 0.04, 0.22), wood)
        for x in (-0.4, 0.4):
            pk.cyl((x, 0.2, 0.22), 0.2, 0.05, dark, turn=(0, 90, 0), sides=12)
        pk.box((0.75, 0.2, 0.36), (0.8, 0.04, 0.04), dark, turn=(0, 10, 0))
        tulips(0, 2.0, 4, 3, 3)
        make_pet(kind, "sit", at=(0, 0.22, 0.35), face=math.radians(-25))
        return (0.6, -1.9, 0.9), (0.0, 0.3, 0.5), 32
    if n == 4:
        wall = pk.mat("cottage_wall", "#f2e4cc")
        pk.box((0, 1.0, 1.0), (3.0, 0.4, 2.0), wall)
        pk.box((0, 0.79, 0.5), (0.6, 0.04, 1.0), pk.mat("cottage_door", "#3f7fbf"))
        pk.box((-0.9, 0.79, 1.2), (0.4, 0.04, 0.4), pk.mat("cottage_win", "#a9d0ef"))
        clog = pk.mat("clog", "#f2c14e", rough=0.6)
        inside = pk.mat("clog_inside", "#a8742c")
        # (a pair of little wooden clogs: a rounded toe, an open heel, just the pet's size)
        for dx in (-0.09, 0.09):
            pk.ball((0.55 + dx, 0.52, 0.06), 0.075, clog, scale=(0.8, 1.9, 0.8))
            pk.ball((0.55 + dx, 0.58, 0.1), 0.045, inside, scale=(0.8, 1.3, 0.35))
        tulips(-0.9, 0.55, 1.0, 1, 4)
        make_pet(kind, "sit", at=(0.1, 0.35, 0), face=math.radians(-20))
        return (0.5, -1.6, 0.6), (0.2, 0.6, 0.4), 34
    if n == 5:
        canal = pk.mat("canal", "#5aa6cf", rough=0.4)
        pk.plane((0, 1.5, 0.01), (40, 1.4), canal)
        for side in (-1, 1):
            pk.box((0, 1.5 + side * 0.75, 0.04), (40, 0.12, 0.08), pk.mat("canal_edge", "#b5a48c"))
        red = pk.mat("pc_check_red", "#e06a5e")
        white = pk.mat("pc_check_white", "#fbf3e6")
        for i in range(3):
            for j in range(3):
                pk.box((-0.3 + i * 0.3, -0.2 + j * 0.3, 0.01), (0.3, 0.3, 0.01), red if (i + j) % 2 == 0 else white)
        cheese = pk.mat("cheese", "#f5c84a")
        pk.cyl((0.35, 0.1, 0.06), 0.12, 0.1, cheese, sides=16)
        pk.box((0.35, 0.1, 0.06), (0.24, 0.02, 0.1), white, turn=(0, 0, 30))
        pk.ball((0.1, 0.25, 0.05), 0.07, pk.mat("bread", "#d79a52"), scale=(1.6, 1, 0.7))
        windmill(-2.4, 6, 0.9, 50)
        make_pet(kind, "sit", at=(-0.25, -0.05, 0.02), face=math.radians(-35))
        return (0.7, -1.9, 0.9), (0.0, 0.6, 0.3), 34
    # (6: the sails close)
    windmill(0.3, 2.2, 1.2, 30)
    tulips(-1.5, 0.6, 1.2, 2, 5)
    make_pet(kind, "sit", at=(-0.35, 0.3, 0), face=math.radians(160))
    return (-0.9, -2.4, 0.7), (0.1, 1.4, 1.4), 26


VIEWS = 6
# (stage 6c2: the together postcard: view 6 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 6, "side": 1, "pose": "sit", "back": 0.7}

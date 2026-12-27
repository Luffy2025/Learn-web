"""Coral Cove: a warm cove of palm trees and coral (the farm's postcards, stage 6a2: level 40). Its six views, each one
postcard (its words: the numbers model's PLACES lines), your pet painted into each:

  1 "Palm trees and warm sand."              leaning palms over pale sand, a turquoise sea, your pet in the sun
  2 "Little fish in the rock pools."         a ring of rocks round clear water, little orange fish, your pet peeking in
  3 "A hammock between two palms."           a striped hammock slung between two palms, your pet lying in it
  4 "Coconuts! Thump!"                       coconuts fallen on the sand under a palm, one beside your pet
  5 "A turtle came to say hi."               a green sea turtle on the wet sand, nose to nose with your pet
  6 "The sunset turns the sea orange."       a low orange sun, the sea and sky glowing orange, your pet watching

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet


def base(sky=("#7cc6ee", "#e9f7f2"), sea="#3fc1c9", sun=(55, 0, 30), sun_colour="#fff1d6"):
    pk.scene(sky_top=sky[0], sky_low=sky[1], sun_dir=sun, sun_colour=sun_colour)
    pk.plane((0, -2, 0), (40, 12), pk.mat("cove_sand", "#f6e6be"))
    pk.plane((0, 22, 0.02), (60, 40), pk.mat("cove_sea_" + sea, sea, rough=0.35))
    foam = pk.mat("cove_foam", "#f7fbfb", rough=0.6)
    for i in range(12):
        pk.ball((-6 + i * 1.0, 2.05, 0.02), 0.3, foam, scale=(1.6, 0.35, 0.08))


def palm(x, y, lean=15, turn=0, h=2.2):
    trunk = pk.mat("palm_trunk", "#a07850")
    frond = pk.mat("palm_frond", "#3f9e5a")
    a = math.radians(turn)
    top = None
    # (a gently curving trunk of rings, then a crown of long drooping fronds)
    for i in range(14):
        t = i / 13
        off = math.sin(math.radians(lean)) * h * t * t
        p = (x + math.cos(a) * off, y + math.sin(a) * off, h * t)
        pk.cyl(p, 0.1 - 0.035 * t, h / 13 + 0.03, trunk, sides=8)
        top = p
    for i in range(8):
        b = i * 360 / 8
        d = (math.cos(math.radians(b)), math.sin(math.radians(b)))
        pk.cone((top[0] + d[0] * 0.42, top[1] + d[1] * 0.42, top[2] - 0.12), 0.13, 0.95, frond, turn=(0, 108, b), sides=4)
    for i in range(3):
        pk.ball((top[0] + 0.1 * math.cos(i * 2), top[1] + 0.1 * math.sin(i * 2), top[2] - 0.15), 0.08, pk.mat("coconut", "#6b4a2c"))
    return top


def build(n, kind):
    random.seed(700 + n)
    if n == 1:
        base()
        palm(-1.4, 1.0, 18, 20)
        palm(1.6, 1.6, 22, 160, 2.5)
        make_pet(kind, "stand", at=(0, 0.0, 0), face=math.radians(-25))
        return (0.4, -2.6, 0.9), (0.0, 1.2, 0.8), 30
    if n == 2:
        base()
        rock = pk.mat("pool_rock", "#8f8a82")
        for i in range(12):
            a = i * math.pi / 6
            pk.ball((0.35 + math.cos(a) * 0.5, 0.45 + math.sin(a) * 0.4, 0.06), 0.14, rock, scale=(1.2, 1, 0.7), smooth=False, detail=1)
        pk.cyl((0.35, 0.45, 0.04), 0.48, 0.02, pk.mat("pool_water", "#6fd3e0", rough=0.2), sides=20)
        fish = pk.mat("fish", "#ff8a3c")
        for x, y, a in ((0.25, 0.4, 20), (0.5, 0.55, 140), (0.4, 0.3, 260)):
            pk.ball((x, y, 0.055), 0.04, fish, scale=(1.6, 0.8, 0.5))
            pk.cone((x - 0.06 * math.cos(math.radians(a)), y - 0.06 * math.sin(math.radians(a)), 0.055), 0.03, 0.05, fish, turn=(0, 90, a), sides=3)
        make_pet(kind, "sit", at=(-0.35, 0.1, 0), face=math.radians(-80))
        return (0.2, -1.4, 1.1), (0.15, 0.4, 0.1), 34
    if n == 3:
        base()
        palm(-1.15, 0.8, 4, 180, 1.9)
        palm(1.15, 0.8, 4, 0, 1.9)
        # (the hammock: a sagging striped cloth, its ropes to the two trunks)
        red = pk.mat("hammock_red", "#e8604f")
        white = pk.mat("hammock_white", "#fbf3e6")
        pk.ball((0, 0.8, 0.62), 0.8, red, scale=(1, 0.36, 0.2))
        for dx in (-0.45, 0.0, 0.45):
            pk.ball((dx, 0.8, 0.6 - 0.12 * (1 - abs(dx) / 0.8)), 0.16, white, scale=(0.4, 1.7, 0.6))
        rope = pk.mat("rope", "#c9a46a")
        for side in (-1, 1):
            pk.cyl((side * 0.97, 0.8, 0.78), 0.012, 0.42, rope, turn=(0, side * 70, 0))
        make_pet(kind, "sit", at=(0.0, 0.8, 0.56), face=math.radians(-20))
        return (0.5, -1.7, 1.1), (0.0, 0.8, 0.7), 32
    if n == 4:
        base()
        palm(-0.8, 1.2, 12, 40)
        nut = pk.mat("coconut_big", "#6b4a2c")
        for x, y in ((0.45, 0.0), (0.2, 0.4), (-0.3, 0.6)):
            pk.ball((x, y, 0.08), 0.09, nut, scale=(1, 1, 0.9))
        make_pet(kind, "sit", at=(-0.05, -0.15, 0), face=math.radians(-60))
        return (0.4, -1.7, 0.7), (0.1, 0.2, 0.35), 34
    if n == 5:
        base()
        wet = pk.mat("wet_sand", "#e0c99a")
        pk.plane((0, 1.3, 0.005), (40, 1.4), wet)
        shell = pk.mat("turtle_shell", "#4f8a4a")
        skin = pk.mat("turtle_skin", "#8fbf6a")
        tx, ty = 0.55, 0.35
        pk.ball((tx, ty, 0.08), 0.22, shell, scale=(1.2, 1, 0.45))
        pk.ball((tx - 0.3, ty - 0.08, 0.07), 0.07, skin, scale=(1.3, 1, 0.9))
        for dx, dy in ((-0.15, -0.18), (-0.15, 0.18), (0.18, -0.16), (0.18, 0.16)):
            pk.ball((tx + dx, ty + dy, 0.03), 0.06, skin, scale=(1.4, 0.6, 0.3))
        pk.ball((tx - 0.35, ty - 0.13, 0.09), 0.012, pk.mat("turtle_eye", "#1d1d1d"))
        make_pet(kind, "sit", at=(-0.2, 0.2, 0), face=math.radians(-100))
        return (0.2, -1.7, 0.7), (0.2, 0.3, 0.2), 36
    # (6: the sunset)
    base(sky=("#ff9a62", "#ffd48a"), sea="#f0905a", sun=(8, 0, 180), sun_colour="#ffb070")
    pk.ball((1.0, 30, 2.5), 2.2, pk.mat("sunset_sun", "#ffd36b", glow=6))
    pk.fill(0.9, "#ffd6b8", (60, 0, 20))
    palm(-1.8, 1.0, 15, 30, 2.4)
    make_pet(kind, "sit", at=(0.1, 0.3, 0), face=math.radians(170))
    return (0.6, -2.2, 0.7), (0.3, 8.0, 1.6), 30


VIEWS = 6
# (stage 6c2: the together postcard: view 6 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 6, "side": -1, "pose": "sit", "back": 1.0, "aim": 0.95}

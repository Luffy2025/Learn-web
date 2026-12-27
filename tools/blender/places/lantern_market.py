"""Lantern Market: an evening market under paper lanterns (the farm's postcards, stage 6a2: level 20). Its six views,
each one postcard (its words: the numbers model's PLACES lines), your pet painted into each. An evening place: a warm
dusk sky, the lanterns glowing (they light the scene too), never too dark to read.

  1 "Lanterns glowing all over the square!"   strings of round red and orange lanterns over a paved square, stalls
  2 "A stall full of sweet buns."             a stall with a striped awning, a counter of golden buns, your pet looking
  3 "Someone gave me a paper fish."           your pet with a bright paper fish lantern beside it
  4 "Music and dancing in the lantern light." a big drum, lanterns overhead, your pet mid-dance
  5 "Lanterns bobbing on the river."          little glowing lanterns floating on a dark blue river, your pet on the bank
  6 "A lantern just my size."                 a small round lantern on the ground beside your pet

Each view: build(n, kind) puts the scene and the pet in, and gives the camera (at, look, lens).
"""

import math
import random

import postcard_kit as pk
from pets_kit import make_pet


def base():
    pk.scene(sky_top="#4f5c9e", sky_low="#f2a88a", sun_dir=(18, 0, 210), sun_colour="#ffc89a", sun_power=1.6)
    pk.plane((0, 0, 0), (60, 60), pk.mat("paving", "#b9a48c"))
    joint = pk.mat("joint", "#a38f78")
    for i in range(-12, 13):
        pk.box((i * 0.6, 4, 0.005), (0.03, 30, 0.01), joint)
    # (the houses round the square, their windows lit)
    wall = pk.mat("house", "#d9b48c")
    roof = pk.mat("house_roof", "#8c3b33")
    win = pk.mat("house_window", "#ffd27a", glow=3)
    for x in (-5, -2.6, 0, 2.6, 5):
        pk.box((x, 7, 1.4), (2.2, 1.4, 2.8), wall)
        pk.box((x, 7, 2.95), (2.4, 1.6, 0.3), roof)
        for dx in (-0.5, 0.5):
            pk.box((x + dx, 6.29, 1.6), (0.4, 0.04, 0.5), win)


def lantern(at, r, colour):
    pk.ball(at, r, pk.mat("lantern_" + colour, colour, glow=1.2), scale=(1, 1, 0.85))
    gold = pk.mat("lantern_cap", "#5b3a26")
    pk.cyl((at[0], at[1], at[2] + r * 0.8), r * 0.45, r * 0.15, gold)
    pk.cyl((at[0], at[1], at[2] - r * 0.8), r * 0.45, r * 0.15, gold)


def string(y, z, x0, x1, n, seed):
    rnd = random.Random(seed)
    pk.cyl(((x0 + x1) / 2, y, z + 0.1), 0.008, x1 - x0, pk.mat("cord", "#3a2a22"), turn=(0, 90, 0), sides=4)
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        lantern((x, y, z - 0.05 * math.sin(math.pi * (i + 0.5) / n)), rnd.uniform(0.11, 0.15), ("#d8281c", "#ee7a12", "#e9b31c")[i % 3])
    lamp = bpy_light((x0 + x1) / 2, y, z)
    return lamp


def bpy_light(x, y, z, power=60, colour=(1.0, 0.7, 0.4)):
    import bpy
    light = bpy.data.lights.new("lantern_light", "POINT")
    light.energy = power
    light.color = colour
    o = bpy.data.objects.new("lantern_light", light)
    o.location = (x, y, z - 0.2)
    bpy.context.scene.collection.objects.link(o)
    return o


def stall(x, y, colour):
    wood = pk.mat("stall_wood", "#8a5a3a")
    stripe = pk.mat("awning_" + colour, colour)
    white = pk.mat("awning_white", "#fbf3e6")
    pk.box((x, y, 0.45), (1.4, 0.6, 0.9), wood)
    for i in range(7):
        pk.box((x - 0.6 + i * 0.2, y - 0.05, 1.55), (0.2, 0.8, 0.04), stripe if i % 2 == 0 else white, turn=(-18, 0, 0))
    for dx in (-0.66, 0.66):
        pk.cyl((x + dx, y + 0.25, 0.78), 0.03, 1.55, wood)


def build(n, kind):
    random.seed(400 + n)
    base()
    if n == 1:
        string(1.6, 2.1, -3, 3, 9, 1)
        string(3.0, 2.3, -3, 3, 9, 2)
        stall(-1.9, 2.4, "#e05a4a")
        stall(1.9, 2.6, "#4a86c8")
        make_pet(kind, "sit", at=(0, 0.2, 0), face=math.radians(-15))
        return (0.4, -2.6, 1.0), (0.0, 1.6, 1.0), 30
    if n == 2:
        stall(0.1, 0.9, "#e05a4a")
        bun = pk.mat("bun", "#e3a85a")
        top = pk.mat("bun_top", "#a8622c")
        for i in range(12):
            x = -0.5 + (i % 6) * 0.2
            y = 0.68 + (i // 6) * 0.15
            pk.ball((x + 0.1, y, 0.96), 0.08, bun, scale=(1.1, 1, 0.75))
            pk.ball((x + 0.1, y, 1.01), 0.035, top, scale=(1, 1, 0.4))
        string(0.0, 1.5, -1.6, 1.6, 6, 3)
        make_pet(kind, "stand", at=(-0.25, 0.0, 0), face=math.radians(160))
        return (0.9, -1.9, 1.35), (0.0, 0.8, 0.8), 32
    if n == 3:
        string(0.6, 1.05, -1.4, 1.4, 6, 4)
        # (the paper fish: a striped body, a tail, an eye, glowing softly)
        body = pk.mat("fish_body", "#ff8a5b", glow=2)
        stripe = pk.mat("fish_stripe", "#ffd84d", glow=2)
        fx, fy, fz = 0.45, 0.0, 0.28
        pk.ball((fx, fy, fz), 0.16, body, scale=(1.5, 0.8, 0.9))
        pk.ball((fx + 0.02, fy, fz), 0.165, stripe, scale=(0.25, 0.81, 0.91))
        pk.cone((fx - 0.3, fy, fz), 0.12, 0.2, body, turn=(0, 90, 0), sides=3)
        pk.ball((fx + 0.17, fy - 0.11, fz + 0.04), 0.025, pk.mat("fish_eye", "#2b2622"))
        pk.cyl((fx, fy, fz + 0.3), 0.006, 0.4, pk.mat("fish_stick", "#6b4a32"))
        make_pet(kind, "sit", at=(-0.15, 0.0, 0), face=math.radians(-30))
        return (0.3, -1.8, 0.7), (0.15, 0.2, 0.35), 36
    if n == 4:
        string(0.6, 1.3, -1.8, 1.8, 7, 5)
        drum = pk.mat("drum", "#c0392b")
        skin = pk.mat("drum_skin", "#f2e3c6")
        pk.cyl((0.9, 0.8, 0.35), 0.35, 0.5, drum, turn=(90, 0, 20))
        pk.cyl((0.9 + 0.08, 0.8 - 0.24, 0.35), 0.34, 0.02, skin, turn=(90, 0, 20))
        make_pet(kind, "walk", at=(-0.15, 0.0, 0.05), face=math.radians(-45))
        return (0.4, -2.2, 0.9), (0.2, 0.6, 0.5), 32
    if n == 5:
        river = pk.mat("river", "#2b4a7a", rough=0.75)
        string(0.5, 1.2, -1.8, 1.8, 6, 8)
        pk.plane((0, 2.0, 0.03), (40, 2.6), river)  # (over the paving's lines)
        rnd = random.Random(6)
        for i in range(9):
            x = rnd.uniform(-2.5, 2.5)
            y = rnd.uniform(1.0, 3.0)
            pk.box((x, y, 0.06), (0.12, 0.12, 0.1), pk.mat("float_" + str(i % 3), ("#e9b31c", "#ee7a12", "#d8281c")[i % 3], glow=1.5))
        bpy_light(0, 2.0, 0.8, power=120)
        make_pet(kind, "sit", at=(0, 0.2, 0), face=math.radians(170))
        return (0.6, -1.6, 0.9), (0.0, 2.0, 0.2), 34
    # (6: a lantern just my size)
    string(0.6, 1.05, -1.4, 1.4, 6, 7)
    lantern((0.45, 0.05, 0.22), 0.2, "#d8281c")
    bpy_light(0.45, 0.05, 0.5, power=25)
    make_pet(kind, "sit", at=(-0.15, 0.0, 0), face=math.radians(-35))
    return (0.3, -1.8, 0.65), (0.15, 0.2, 0.35), 36


VIEWS = 6
# (stage 6c2: the together postcard: view 5 with the friend's pet beside yours, across the camera's view on this side (postcards.py -- together))
TOGETHER = {"view": 5, "side": -1, "pose": "sit"}

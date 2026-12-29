"""The Farm's ranch (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5", stage 5a1): the paddock beside the field,
its hay, the animals (5a1: a chicken and a duck), grass and the goods. A Model Script: see docs/BLENDER.md. Storybook
models of Sunrise's own (docs/SUNRISE_NATURE_ART.md's painterly look; cute real animals made round: big heads, short
legs; never another game's). Sizes by SIZES.md (everything in proportion to the avatar, about 1.6 m).

Each model's reference first (what makes it read as itself):

  farm_paddock      a fenced paddock about 4.8 x 3.8 m: open timber rails about 0.8 m high (two rails, posts every metre
                    or so, so a chick shows through), a gate in front, packed earth inside with straw strewn about, a
                    wooden trough by one side (its hay is its own model: farm_paddock_hay), a little shelter in a back
                    corner (plank walls, a pitched red roof, an open front). Its collision built in: one box over it from
                    the ground to 1.7 m, so nobody walks in among the animals (they're seen and tapped over the fence)
                    and a jump (about 0.9 m) never lands on it.
  farm_paddock_hay  the trough's hay, full (World draws it lower as the trough empties).
  animal_chicken    a cute chicken (about 0.32 m tall): a round cream-white body, a big round head, a red comb and
                    wattle, an orange beak and short orange legs, a little upturned tail, small wings. (Not the duck:
                    upright, a comb, a pointed beak.)
  animal_duck       a cute duck (about 0.3 m tall): a plump white body lying long, a big round head, a flat orange bill,
                    short orange legs, a little upturned tail. (Not the chicken: a long body, a flat bill, no comb.)
  crop_grass        a tuft of long grass (about 0.36 m): many soft blades, fresh green to pale tips. Its _cut: the tuft
                    cut short (about 0.08 m), drawn between its cuts.
  goods_egg, goods_duck_egg  an egg (pale brown) and a duck egg (pale blue-green), each in a little straw nest: the
                    goods' pictures.

Materials: farm_wood, farm_wood_dark (the field's own), paddock_earth, paddock_straw, paddock_roof, hay_own,
chicken_own4, duck_own4, grass_own, egg_own, duck_egg_own.

Stage 5b3b: each animal's picture is two halves (animal_pics.py): its own colouring below, its rare look's above (a
speckled hen: mahogany with cream speckles; a blue duck: slate blue), its UVs in the lower half; the game moves a look's.

Origin: the middle of the foot, the ground at z = 0. Collision: the paddock's box; the rest none (docs/COLLISION.md).

Build them:  tools\\blender\\make-model.ps1 farm_ranch
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, lathe_tilted, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)
from animal_pics import look_bands  # noqa: E402  (stage 5b3b: each animal's picture with its rare look above)

opts = k.args()

W, D = 4.8, 3.8  # (the paddock: grow.js RANCH.paddock)
RAIL_H = (0.4, 0.75)
POST = 0.09


def paddock():
    k.empty_scene()
    rng = random.Random(71)
    wood = k.material("farm_wood", "#C99A5B", "wood", rough=0.8)
    dark = k.material("farm_wood_dark", "#A9793F", "wood", rough=0.85)
    earth = k.material("paddock_earth", "#8A6A44", "stone", rough=0.95)
    straw = k.material("paddock_straw", "#E2C46E", "painted", rough=0.9)
    roof = k.material("paddock_roof", "#C0503C", "painted", rough=0.8)
    hx, hy = W / 2, D / 2
    # (the floor: packed earth a hair over the ground, straw strewn about it)
    k.box((W - 0.1, D - 0.1, 0.03), earth, at=(0, 0, 0.015), bevel=0.01, segments=1)
    # (clumps of loose straw: a few thin strands each, lying every which way)
    for i in range(12):
        x, y = rng.uniform(-hx + 0.4, hx - 0.4), rng.uniform(-hy + 0.4, hy - 0.4)
        for j in range(5):
            k.box((rng.uniform(0.16, 0.3), 0.016, 0.008), straw, at=(x + rng.uniform(-0.08, 0.08), y + rng.uniform(-0.08, 0.08), 0.034 + 0.004 * j), rot=(0, 0, rng.uniform(0, math.pi)), bevel=0.0, segments=1)
    # (the fence: posts about every metre round it, two rails between; a gap at the front middle for the gate)
    gate = 0.9
    def posts(x0, y0, x1, y1, n):
        return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n + 1)]
    sides = [((-hx, -hy), (hx, -hy), 5), ((hx, -hy), (hx, hy), 4), ((hx, hy), (-hx, hy), 5), ((-hx, hy), (-hx, -hy), 4)]
    placed = set()
    for (x0, y0), (x1, y1), n in sides:
        for x, y in posts(x0, y0, x1, y1, n):
            key = (round(x, 2), round(y, 2))
            if key in placed:
                continue
            placed.add(key)
            tilt = (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0)
            k.box((POST, POST, 0.9), wood, at=(x, y, 0.45), rot=tilt, bevel=0.015, segments=1)
        length = math.hypot(x1 - x0, y1 - y0)
        ang = math.atan2(y1 - y0, x1 - x0)
        for z in RAIL_H:
            if abs(y0 - y1) < 1e-6 and y0 < 0:
                # (the front: two lengths of rail either side of the gate's gap; the gate itself, a little open)
                for sx in (-1, 1):
                    seg = hx - gate / 2
                    k.box((seg, 0.05, 0.07), dark, at=(sx * (gate / 2 + seg / 2), y0, z), rot=(0, 0, 0), bevel=0.012, segments=1)
            else:
                k.box((length, 0.05, 0.07), dark, at=((x0 + x1) / 2, (y0 + y1) / 2, z), rot=(0, 0, ang), bevel=0.012, segments=1)
    # (the gate: a little frame of rails swung a touch open, and its two posts)
    for sx in (-1, 1):
        k.box((POST, POST, 0.95), wood, at=(sx * gate / 2, -hy, 0.475), bevel=0.015, segments=1)
    for z in (0.35, 0.7):
        k.box((gate - 0.08, 0.04, 0.06), wood, at=(0.02, -hy - 0.06, z), rot=(0, 0, 0.18), bevel=0.01, segments=1)
    k.box((0.05, 0.04, 0.45), wood, at=(0.02, -hy - 0.06, 0.52), rot=(0, 0.75, 0.18), bevel=0.008, segments=1)
    # (the trough: a long timber box by the left side, on short legs)
    tx, ty = -hx + 0.55, -0.2
    k.box((0.36, 1.1, 0.06), dark, at=(tx, ty, 0.12), bevel=0.01, segments=1)
    for sx in (-1, 1):
        k.box((0.05, 1.1, 0.2), dark, at=(tx + sx * 0.155, ty, 0.24), bevel=0.01, segments=1)
    for sy in (-1, 1):
        k.box((0.36, 0.05, 0.2), dark, at=(tx, ty + sy * 0.525, 0.24), bevel=0.01, segments=1)
    for sy in (-1, 1):
        k.box((0.3, 0.06, 0.1), wood, at=(tx, ty + sy * 0.45, 0.05), bevel=0.01, segments=1)
    # (the shelter: a little plank hut in the back-right corner, open at the front, a pitched red roof)
    sx0, sy0 = hx - 0.75, hy - 0.62
    k.box((1.2, 0.06, 0.75), wood, at=(sx0, sy0 + 0.42, 0.375), bevel=0.01, segments=1)
    for s in (-1, 1):
        k.box((0.06, 0.9, 0.75), wood, at=(sx0 + s * 0.57, sy0, 0.375), bevel=0.01, segments=1)
    for s in (-1, 1):
        k.box((0.68, 1.06, 0.05), roof, at=(sx0 + s * 0.3, sy0, 0.88), rot=(0, s * 0.55, 0), bevel=0.01, segments=1)
    k.box((1.24, 0.06, 0.18), wood, at=(sx0, sy0 + 0.42, 0.85), bevel=0.01, segments=1)
    k.box((1.1, 0.8, 0.03), straw, at=(sx0, sy0, 0.05), bevel=0.01, segments=1)
    # (its collision, by hand: one box over it from the ground to head height)
    k.collide_box((W, D + 0.2, 1.7), at=(0, -0.1, 0))
    k.finish("farm_paddock", opts, budget=4000, smooth_angle=40, keep_origin=True)


def hay():
    """The trough's hay, full: a soft heap of strands filling it (World scales it down as the trough empties)."""
    k.empty_scene()
    rng = random.Random(73)
    img = np.zeros((256, 256, 4), np.float32)
    paint_band(img, 0, 0, 256, 256, rgb("#B8963E"), rgb("#EAD27A"), 74, mottle=0.12, streaks=0.8, power=0.8)
    mat = shaded_material("hay_own", make_image("hay_pic", img), clip=False)
    sh = Sheet("farm_paddock_hay")
    tx, ty = -W / 2 + 0.55, -0.2
    for i in range(5):
        y = ty - 0.44 + i * 0.22
        lathe_grid(sh, [(0.0, 0.0), (0.12, 0.03), (0.13, 0.07), (0.08, 0.11), (0.0, 0.12)], 7, (0, 0, 1, 1), lambda s: 0.75 + 0.25 * s, at=(tx, y, 0.15),
                   wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.12 * math.cos(5 * th + p), 0.01 * math.sin(3 * th + p) * s))
    sh.done(mat)
    k.collide_none()
    k.finish("farm_paddock_hay", opts, budget=600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The animals: one painted picture each (colour bands), their parts lathed and shaped from it

def bands(name, colours):
    """A picture of horizontal bands (bottom to top), each a soft mottled colour: rect (0, v0, 1, v1) for band i."""
    img = np.zeros((256, 256, 4), np.float32)
    n = len(colours)
    for i, (lo, hi) in enumerate(colours):
        y0 = int(256 * i / n)
        y1 = int(256 * (i + 1) / n)
        paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), 80 + i, mottle=0.05, streaks=0.1, power=0.9)
    rects = [(0.0, i / n, 1.0, (i + 1) / n) for i in range(n)]
    return make_image(name, img), rects


def ball(sh, rect, at, r, sides=10, rows=6, squash=1.0, shade=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.7 + 0.3 * s), at=tuple(at))


def chicken():
    k.empty_scene()
    # (its rare look above: a speckled hen, mahogany with cream speckles)
    pic, (BODY, COMB, BEAK, EYE) = look_bands("chicken_pic", [("#EADFC8", "#FFFBF0"), ("#C8242A", "#F0504A"), ("#E07A1A", "#FFAE3C"), ("#1E1410", "#3A2A20")],
                                              [("#6A3C24", "#8E5A38"), ("#C8242A", "#F0504A"), ("#E07A1A", "#FFAE3C"), ("#1E1410", "#3A2A20")],
                                              rare_spots=[(0, "#F4EAD6", 70, 411, 3.0, 6.0)])
    mat = shaded_material("chicken_own4", pic, clip=False)  # (stage 7c2a: four slots a picture: a new name, so a page from before never mixes them)
    sh = Sheet("animal_chicken")
    # (a round body, a little forward-heavy; a big round head on top at the front)
    lathe_grid(sh, [(0.0, 0.05), (0.075, 0.07), (0.1, 0.12), (0.095, 0.17), (0.06, 0.205), (0.0, 0.215)], 12, BODY, lambda s: 0.72 + 0.28 * s, at=(0.0, 0.0, 0.0))
    head = Vector((0.0, -0.06, 0.25))
    ball(sh, BODY, head, 0.07, sides=12, rows=7)
    # (the comb: three red bumps along the top of its head; the wattle under its beak)
    for i, dy in enumerate((-0.03, 0.0, 0.03)):
        ball(sh, COMB, head + Vector((0.0, dy, 0.07 - 0.008 * abs(i - 1))), 0.019, sides=6, rows=4)
    ball(sh, COMB, head + Vector((0.0, -0.075, -0.035)), 0.014, sides=6, rows=4, squash=1.4)
    # (the beak: a short orange cone pointing forward)
    lathe_tilted(sh, [(0.018, 0.0), (0.01, 0.018), (0.0, 0.032)], 6, BEAK, lambda s: 0.8 + 0.2 * s, at=tuple(head + Vector((0.0, -0.062, -0.005))), axis=(1, 0, 0), angle=math.pi / 2)
    # (eyes: two dark dots)
    for sx in (-1, 1):
        ball(sh, EYE, head + Vector((sx * 0.045, -0.045, 0.012)), 0.011, sides=6, rows=4)
    # (the tail: a little upturned tuft at the back; small wings at its sides)
    lathe_tilted(sh, [(0.045, 0.0), (0.03, 0.04), (0.0, 0.07)], 7, BODY, lambda s: 0.75 + 0.25 * s, at=(0.0, 0.07, 0.15), axis=(1, 0, 0), angle=-0.7)
    for sx in (-1, 1):
        leaf(sh, -math.pi / 2 + (0.0 if sx > 0 else math.pi), [(0.0, 0.0), (0.04, 0.0), (0.075, -0.01)], lambda s: 0.01 + 0.06 * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.7,
             2, 3, BODY, lambda s, a: 0.75 + 0.2 * s, cup=0.4, flare=0.1, round_tip=0.8, base=(sx * 0.09, 0.02, 0.13))
    # (short orange legs and feet)
    for sx in (-1, 1):
        stalk(sh, [Vector((sx * 0.035, 0.0, 0.07)), Vector((sx * 0.037, -0.005, 0.0))], [0.009, 0.008], 5, BEAK, lambda s: 0.8)
        for a in (-0.5, 0.0, 0.5):
            leaf(sh, -math.pi / 2 + a, [(0.0, 0.0), (0.02, 0.0), (0.035, 0.0)], lambda s: 0.009 * (1 - 0.6 * s), 1, 2, BEAK, lambda s, a_: 0.8, cup=0.0, base=(sx * 0.037, -0.005, 0.003))
    sh.done(mat)
    k.collide_none()
    k.finish("animal_chicken", opts, budget=800, smooth_angle=60, keep_origin=True)


def duck():
    k.empty_scene()
    # (its rare look above: a blue duck, slate blue, its tail tip darker)
    pic, (BODY, BILL, EYE, TIP) = look_bands("duck_pic", [("#E8E6DE", "#FFFFFF"), ("#E8801C", "#FFB040"), ("#1E1410", "#3A2A20"), ("#CFCBBE", "#ECEAE2")],
                                             [("#5E7EA6", "#8EAED4"), ("#E8801C", "#FFB040"), ("#1E1410", "#3A2A20"), ("#3E5A80", "#5E7AA0")])
    mat = shaded_material("duck_own4", pic, clip=False)  # (stage 7c2a: four slots a picture: a new name, so a page from before never mixes them)
    sh = Sheet("animal_duck")
    # (a plump body lying long, lathed along its length)
    lathe_tilted(sh, [(0.0, -0.15), (0.065, -0.12), (0.09, -0.04), (0.088, 0.05), (0.06, 0.12), (0.0, 0.15)], 12, BODY, lambda s: 0.72 + 0.28 * s, at=(0.0, 0.0, 0.095), axis=(1, 0, 0), angle=math.pi / 2)
    # (the head, big and round, up at the front on a short neck)
    neck = Vector((0.0, -0.1, 0.15))
    ball(sh, BODY, neck, 0.05, sides=10, rows=5)
    head = Vector((0.0, -0.12, 0.22))
    ball(sh, BODY, head, 0.065, sides=12, rows=7)
    # (the bill: flat and wide, orange)
    leaf(sh, -math.pi / 2, [(0.0, 0.0), (0.04, -0.006), (0.08, -0.012)], lambda s: 0.045 + 0.015 * math.sin(math.pi * s), 2, 3, BILL, lambda s, a: 0.85, cup=-0.12, flare=0.0, round_tip=1.1, base=tuple(head + Vector((0.0, -0.045, -0.015))))
    for sx in (-1, 1):
        ball(sh, EYE, head + Vector((sx * 0.042, -0.04, 0.015)), 0.01, sides=6, rows=4)
    # (the tail: a little upturned point at the back)
    lathe_tilted(sh, [(0.04, 0.0), (0.02, 0.035), (0.0, 0.05)], 7, TIP, lambda s: 0.8, at=(0.0, 0.11, 0.14), axis=(1, 0, 0), angle=-1.0)
    # (short orange legs and webbed feet)
    for sx in (-1, 1):
        stalk(sh, [Vector((sx * 0.035, 0.0, 0.05)), Vector((sx * 0.037, -0.01, 0.0))], [0.009, 0.008], 5, BILL, lambda s: 0.8)
        leaf(sh, -math.pi / 2, [(0.0, 0.0), (0.02, 0.0), (0.04, 0.0)], lambda s: 0.01 + 0.03 * s, 2, 2, BILL, lambda s, a: 0.8, cup=0.0, base=(sx * 0.037, -0.01, 0.003))
    sh.done(mat)
    k.collide_none()
    k.finish("animal_duck", opts, budget=800, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# Grass, and the goods

def grass(cut=False):
    k.empty_scene()
    rng = random.Random(91 if not cut else 92)
    img = np.zeros((256, 256, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 256, rgb("#3C7A2C"), rgb("#B8D88A"), rgb("#8CC060"), rgb("#4E8E38"), 93, veins=1, vein_slope=0.0, rib=0.08, rim_w=0.02, vein_w=0.03, mottle=0.08)
    mat = shaded_material("grass_own", make_image("grass_pic", img), clip=True)
    sh = Sheet("crop_grass_cut" if cut else "crop_grass")
    n = 40 if not cut else 26
    for i in range(n):
        a = rng.uniform(0, TAU)
        r = 0.08 * math.sqrt(rng.uniform(0, 1))
        base = (r * math.cos(a), r * math.sin(a), -0.005)
        h = (rng.uniform(0.22, 0.36) if not cut else rng.uniform(0.05, 0.085))
        out = h * rng.uniform(0.25, 0.55)
        leaf(sh, a + rng.uniform(-0.4, 0.4), [(0.0, 0.0), (out * 0.3, h * 0.6), (out, h)], lambda s, w=rng.uniform(0.012, 0.018): w * (1 - 0.85 * s), 1, 3, (0, 0, 1, 1),
             lambda s, a_: 0.6 + 0.4 * s, cup=0.15, flare=0.0, round_tip=0.2, twist=rng.uniform(-0.6, 0.6), base=base)
    sh.done(mat)
    k.collide_none()
    k.finish("crop_grass_cut" if cut else "crop_grass", opts, budget=800, smooth_angle=60, keep_origin=True)


def egg(duck_egg=False):
    k.empty_scene()
    rng = random.Random(95 if not duck_egg else 96)
    pic, (SHELL, NEST) = bands("duck_egg_pic" if duck_egg else "egg_pic", [("#B8D8C8", "#E2F2EA") if duck_egg else ("#C99A6A", "#F0D2AA"), ("#B8963E", "#EAD27A")])
    mat = shaded_material("duck_egg_own" if duck_egg else "egg_own", pic, clip=False)
    sh = Sheet("goods_duck_egg" if duck_egg else "goods_egg")
    # (a little straw nest: a soft round ring, woven a little uneven)
    lathe_grid(sh, [(0.03, 0.0), (0.06, 0.004), (0.072, 0.02), (0.068, 0.036), (0.052, 0.04), (0.04, 0.03)], 14, NEST, lambda s: 0.7 + 0.3 * s, at=(0.0, 0.0, 0.0),
               wobble=lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.06 * math.cos(7 * th + p), 0.004 * math.sin(11 * th + p)))
    # (the egg, egg-shaped: rounder below, a little pointed above)
    L = 0.05 if not duck_egg else 0.056
    lathe_grid(sh, [(0.0, 0.0), (0.026, 0.01), (0.034, 0.028), (0.03, 0.05), (0.018, 0.066), (0.0, 0.072)], 12, SHELL, lambda s: 0.75 + 0.25 * s, at=(0.0, 0.0, 0.012))
    sh.done(mat)
    k.collide_none()
    k.finish("goods_duck_egg" if duck_egg else "goods_egg", opts, budget=800, smooth_angle=60, keep_origin=True)


paddock()
hay()
chicken()
duck()
grass()
grass(cut=True)
egg()
egg(duck_egg=True)

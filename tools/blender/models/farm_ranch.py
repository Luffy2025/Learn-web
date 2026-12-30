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
  animal_chicken    moved to farm_chicken.py (the farm rework's storybook chicken, approved 30 December 2026).
  animal_duck       a cute duck (about 0.3 m tall): a plump white body lying long, a big round head, a flat orange bill,
                    short orange legs, a little upturned tail. (Not the chicken: a long body, a flat bill, no comb.)
  crop_grass        a tuft of long grass (about 0.36 m): many soft blades, fresh green to pale tips. Its _cut: the tuft
                    cut short (about 0.08 m), drawn between its cuts.
  goods_egg, goods_duck_egg  an egg (pale brown) and a duck egg (pale blue-green), each in a little straw nest: the
                    goods' pictures.

Materials: farm_wood, farm_wood_dark (the field's own), paddock_earth, paddock_straw, paddock_roof, hay_own,
duck_own4, grass_own, egg_own, duck_egg_own.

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
import farm_kit as fk  # noqa: E402
from crop_kit import (TAU, UP, Sheet, lathe_grid, lathe_tilted, leaf, make_image, noise, paint_band, paint_leaf, rgb,  # noqa: E402
                      shaded_material, smooth, stalk)
from animal_pics import look_bands  # noqa: E402  (stage 5b3b: each animal's picture with its rare look above)

opts = k.args()

W, D = 4.8, 3.8  # (the paddock: grow.js RANCH.paddock)
RAIL_H = (0.4, 0.75)
POST = 0.09


# (the paddock's one painted picture, paddock_own (the farm rework, stage 2c): bands bottom to top)
P_WOOD = (0.0, 0.0, 1.0, 0.125)
P_DARK = (0.0, 0.125, 1.0, 0.25)
P_EARTH = (0.0, 0.25, 1.0, 0.75)
P_STRAW = (0.0, 0.75, 1.0, 0.8125)
P_ROOF = (0.0, 0.8125, 1.0, 0.9375)
P_WINDOW = (0.0, 0.9375, 1.0, 1.0)


def paddock_picture():
    S = 256
    img = np.zeros((S, S, 4), np.float32)
    q = S // 8
    fk.paint_wood(img, 0, 0, S, q, "#F4B868", "#C07E3C", "#FFDC9C", 41)
    fk.paint_wood(img, 0, q, S, q, "#D8964E", "#96602E", "#F0B062", 42)
    fk.paint_soil(img, 0, 2 * q, S, 4 * q, "#8A6440", "#5E4128", "#B08A62", 43, clods=0.35)
    fk.paint_straw(img, 0, 6 * q, S, q // 2, "#E8C670", "#B8913E", "#FBE6A0", 44)
    fk.paint_roof(img, 0, 6 * q + q // 2, S, q, "#D0644A", "#8E3424", "#F09A78", 45)
    fk.paint_wood(img, 0, 7 * q + q // 2, S, q // 2, "#4A3426", "#2E2018", "#6A5040", 46)
    return make_image("paddock_pic", img)


def r_(rect):
    return fk.inset(rect, 2)


BIG = (9.6, 7.6)  # (stage 2c2: the big paddock, where the island has room: paddock-places.js PADDOCK_SIZES)


def paddock(name="farm_paddock", W=W, D=D, budget=4000):
    """The paddock in the farm rework's storybook look (stage 2c): the same size, fence, gate, trough and shelter's place,
    its wood rounded and painted (grain, worn edges), packed earth with small stones, soft straw, and the shelter a
    storybook hut: plank walls, a rounded roof of soft red tiles, a ridge cap (the weathervane stands on it, 1.05 m up),
    its front open up to the roof (the animals walk in) and a little window in its side. One material, paddock_own.
    Stage 2c2: at either size (W x D): the big one's trough and shelter at the same edge and corner, moved out with them;
    the fence the same height, a post about every 0.96 m; its floor in more pieces and more straw (the same density)."""
    k.empty_scene()
    rng = random.Random(71)
    mat = shaded_material("paddock_own", paddock_picture())
    mat.use_backface_culling = True
    sh = Sheet(name)
    hx, hy = W / 2, D / 2
    big = W > 6
    # (the floor: packed earth, a hair over the ground, its edge fading down to it)
    def floor(x, y):
        e = min(hx - 0.05 - abs(x), hy - 0.05 - abs(y))
        return 0.004 + 0.026 * min(1.0, max(0.0, e) / 0.15) + 0.003 * math.sin(3 * x + 2 * y)
    fx0, fy0, fx1, fy1 = -hx + 0.05, -hy + 0.05, hx - 0.05, hy - 0.05
    nf = 8 if big else 4
    for i in range(nf):  # (in 4 x 4 pieces (8 x 8 in the big one), each the whole earth band: its clods kept their size)
        for j in range(nf):
            fk.surface(sh, fx0 + (fx1 - fx0) * i / nf, fy0 + (fy1 - fy0) * j / nf, fx0 + (fx1 - fx0) * (i + 1) / nf, fy0 + (fy1 - fy0) * (j + 1) / nf,
                       floor, r_(P_EARTH), nx=3, ny=3, shade=(1.0, 0.8))
    # (clumps of loose straw strewn about: a few thin strands each, lying every which way)
    for i in range(28 if big else 12):
        x, y = rng.uniform(-hx + 0.4, hx - 0.4), rng.uniform(-hy + 0.4, hy - 0.4)
        for j in range(3):
            a = rng.uniform(0, math.pi)
            L = rng.uniform(0.14, 0.26) / 2
            cx, cy = x + rng.uniform(-0.07, 0.07), y + rng.uniform(-0.07, 0.07)
            z = floor(cx, cy) + 0.006 + 0.004 * j
            fk.beam(sh, (cx - L * math.cos(a), cy - L * math.sin(a), z), (cx + L * math.cos(a), cy + L * math.sin(a), z), 0.018, 0.008, r_(P_STRAW),
                    r=0.4, segs=1, corner=1, seed=i * 4 + j, shade=(1.12, 0.85))
    # (the fence: rounded posts about every metre round it, two rounded rails between; a gap at the front middle for the gate)
    gate = 0.9
    post = dict(r=0.3, segs=1, corner=2, shade=(1.0, 0.75))
    rail = dict(r=0.35, segs=3, corner=2, shade=(1.0, 0.75))

    def posts(x0, y0, x1, y1, n):
        return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n + 1)]
    nx, ny = round(W / 0.96), round(D / 0.96)  # (5 and 4 in the small one, 10 and 8 in the big)
    sides = [((-hx, -hy), (hx, -hy), nx), ((hx, -hy), (hx, hy), ny), ((hx, hy), (-hx, hy), nx), ((-hx, hy), (-hx, -hy), ny)]
    placed = set()
    for (x0, y0), (x1, y1), n in sides:
        for x, y in posts(x0, y0, x1, y1, n):
            key = (round(x, 2), round(y, 2))
            if key in placed or (abs(y + hy) < 1e-6 and abs(x) < gate / 2 - 0.01):  # (none in the gate's gap)
                continue
            placed.add(key)
            fk.beam(sh, (x, y, 0.0), (x + rng.uniform(-0.012, 0.012), y + rng.uniform(-0.012, 0.012), 0.9), POST, POST, r_(P_WOOD), seed=len(placed), **post)
        for z in RAIL_H:
            if abs(y0 - y1) < 1e-6 and y0 < 0:
                for sx in (-1, 1):
                    fk.beam(sh, (sx * hx, y0, z), (sx * gate / 2, y0, z), 0.05, 0.07, r_(P_DARK), wobble=0.006, seed=int(z * 100) + sx, **rail)
            else:
                fk.beam(sh, (x0, y0, z), (x1, y1, z), 0.05, 0.07, r_(P_DARK), wobble=0.008, seed=int(z * 100) + n, **rail)
    # (the gate: its two posts, a little frame of rails swung a touch open, a brace across it)
    for sx in (-1, 1):
        fk.beam(sh, (sx * gate / 2, -hy, 0.0), (sx * gate / 2, -hy, 0.95), POST, POST, r_(P_WOOD), seed=90 + sx, **post)
    ga = 0.18
    g0 = Vector((-gate / 2 + 0.06, -hy + 0.012, 0))  # (its hinge a little in, so it swings out no further than the old gate: the paddock's box (the decorations' frame) as before)
    gd = Vector((math.cos(ga), -math.sin(ga), 0)) * (gate - 0.1)
    for z in (0.35, 0.7):
        fk.beam(sh, g0 + Vector((0, 0, z)), g0 + gd + Vector((0, 0, z)), 0.04, 0.06, r_(P_WOOD), seed=int(z * 10), **rail)
    fk.beam(sh, g0 + Vector((0, 0, 0.35)), g0 + gd + Vector((0, 0, 0.7)), 0.035, 0.05, r_(P_WOOD), seed=7, **rail)
    # (the trough: a long timber box by the left side, on short legs)
    tx, ty = -hx + 0.55, -0.2
    box = dict(r=0.25, segs=1, corner=2, shade=(1.0, 0.72))
    fk.beam(sh, (tx, ty - 0.55, 0.12), (tx, ty + 0.55, 0.12), 0.36, 0.06, r_(P_DARK), **box)
    for sx in (-1, 1):
        fk.beam(sh, (tx + sx * 0.155, ty - 0.55, 0.24), (tx + sx * 0.155, ty + 0.55, 0.24), 0.05, 0.2, r_(P_DARK), **box)
    for sy in (-1, 1):
        fk.beam(sh, (tx - 0.155, ty + sy * 0.525, 0.24), (tx + 0.155, ty + sy * 0.525, 0.24), 0.05, 0.2, r_(P_DARK), **box)
        fk.beam(sh, (tx - 0.15, ty + sy * 0.45, 0.05), (tx + 0.15, ty + sy * 0.45, 0.05), 0.06, 0.1, r_(P_WOOD), **box)
    shelter(sh, W / 2 - 0.75, D / 2 - 0.62)
    sh.done(mat)
    # (its collision, by hand: one box over it from the ground to head height)
    k.collide_box((W, D + 0.2, 1.7), at=(0, -0.1, 0))
    k.finish(name, opts, budget=budget, smooth_angle=40, keep_origin=True)


# (the shelter, in the paddock's back right corner (W / 2 - 0.75, D / 2 - 0.62): farm_ranch2.py's weathervane stands on
# its ridge (1.05 m up) and the red lanterns hang just in front of its roof's front edge (0.53 m in front of its middle))
SH_HALF = (0.57, 0.42)       # (its walls, half across and half deep (the back wall at +0.42))
ROOF_HALF = (0.68, 0.53)     # (its roof, half across and half deep)
WALL_H = 0.75
RIDGE = 1.05
EAVE = 0.72


def roof_z(dx):
    """The roof's top at dx from the ridge: rounded (fuller than a straight pitch), from RIDGE down to EAVE."""
    f = min(1.0, abs(dx) / ROOF_HALF[0])
    return EAVE + (RIDGE - EAVE) * (1 - f ** 1.6)


def shelter(sh, x0, y0):
    wx, wy = SH_HALF
    plank = dict(r=0.3, segs=2, corner=2, shade=(1.0, 0.72), wobble=0.004)
    # (plank walls: three planks up the back and each side; posts at its corners)
    for i in range(3):
        z = WALL_H * (i + 0.5) / 3
        h = WALL_H / 3 - 0.012
        fk.beam(sh, (x0 - wx, y0 + wy, z), (x0 + wx, y0 + wy, z), 0.05, h, r_(P_WOOD), seed=200 + i, **plank)
        for s in (-1, 1):
            fk.beam(sh, (x0 + s * wx, y0 - wy, z), (x0 + s * wx, y0 + wy, z), 0.05, h, r_(P_WOOD), seed=210 + i + 5 * s, **plank)
    for sx in (-1, 1):
        for sy in (-1, 1):
            fk.beam(sh, (x0 + sx * wx, y0 + sy * wy, 0.0), (x0 + sx * wx, y0 + sy * wy, roof_z(wx) - 0.03), 0.07, 0.07, r_(P_DARK), r=0.3, segs=1, corner=2, shade=(1.0, 0.72))
    # (the back gable: planks filling it between the back wall's top and the roof, seen from both sides; the front open up
    # to the roof, as before: the alpaca (0.85 m with the floor) walks in under it)
    n = 8
    for yy, bottom, face in ((y0 + wy, WALL_H, 1), (y0 + wy, WALL_H, -1)):
        lo, hi = [], []
        for i in range(n + 1):
            x = x0 - wx + 2 * wx * i / n
            lo.append(Vector((x, yy, bottom)))
            hi.append(Vector((x, yy, roof_z(x - x0) - 0.03)))
        rows = [lo, hi] if face < 0 else [lo[::-1], hi[::-1]]
        u0, v0, u1, v1 = r_(P_WOOD)
        uvs = [[(u0 + (u1 - u0) * i / n, v0) for i in range(n + 1)], [(u0 + (u1 - u0) * i / n, v1) for i in range(n + 1)]]
        g = 0.82 if face < 0 else 0.7
        sh.grid(rows, uvs, [[(g, g, g)] * (n + 1)] * 2)
    # (the roof: soft red tiles over a rounded top, its underside dark, a ridge cap along its top)
    rx, ry = ROOF_HALF
    fk.surface(sh, x0 - rx, y0 - ry, x0 + rx, y0 + ry, lambda x, y: roof_z(x - x0), r_(P_ROOF), nx=12, ny=4, shade=(1.08, 0.72), swap=True)
    fk.surface(sh, x0 - rx, y0 + ry, x0 + rx, y0 - ry, lambda x, y: roof_z(x - x0) - 0.035, r_(P_DARK), nx=12, ny=1, shade=(0.7, 0.6))
    for sx in (-1, 1):
        # (its two eaves: a soft board along each, closing the gap between its top and underside)
        z = roof_z(rx) - 0.0175
        fk.beam(sh, (x0 + sx * rx, y0 - ry, z), (x0 + sx * rx, y0 + ry, z), 0.025, 0.04, r_(P_ROOF), r=0.4, segs=1, corner=2, shade=(1.0, 0.7))
    for sy in (-1, 1):
        # (its front and back edges: a soft rounded board along each)
        pts = [Vector((x0 - rx + 2 * rx * i / 12, y0 + sy * ry, roof_z(-rx + 2 * rx * i / 12) - 0.0175)) for i in range(13)]
        for a, b in zip(pts, pts[1:]):
            fk.beam(sh, a, b, 0.02, 0.04, r_(P_ROOF), r=0.4, segs=1, corner=2, shade=(1.0, 0.7))
    fk.beam(sh, (x0, y0 - ry - 0.02, RIDGE - 0.005), (x0, y0 + ry + 0.02, RIDGE - 0.005), 0.07, 0.04, r_(P_DARK), r=0.45, segs=3, corner=2, shade=(1.05, 0.75))
    # (a little window in its right side: a dark pane in a frame, a cross over it)
    wxp = x0 + wx + 0.028
    wz, ws = 0.45, 0.11
    fk.beam(sh, (wxp, y0 - ws, wz), (wxp, y0 + ws, wz), 0.008, 2 * ws, r_(P_WINDOW), r=0.1, segs=1, corner=2, shade=(0.9, 0.9))
    frame = dict(r=0.3, segs=1, corner=2, shade=(1.0, 0.75))
    for dz in (-ws, ws):
        fk.beam(sh, (wxp + 0.006, y0 - ws - 0.02, wz + dz), (wxp + 0.006, y0 + ws + 0.02, wz + dz), 0.02, 0.03, r_(P_WOOD), **frame)
    for dy in (-ws, ws):
        fk.beam(sh, (wxp + 0.006, y0 + dy, wz - ws), (wxp + 0.006, y0 + dy, wz + ws), 0.02, 0.03, r_(P_WOOD), **frame)
    fk.beam(sh, (wxp + 0.008, y0, wz - ws), (wxp + 0.008, y0, wz + ws), 0.012, 0.016, r_(P_WOOD), **frame)
    fk.beam(sh, (wxp + 0.008, y0 - ws, wz), (wxp + 0.008, y0 + ws, wz), 0.012, 0.016, r_(P_WOOD), **frame)
    # (a soft bed of straw inside)
    fk.surface(sh, x0 - wx + 0.05, y0 - wy + 0.04, x0 + wx - 0.05, y0 + wy - 0.04, lambda x, y: 0.035 + 0.015 * max(0.0, 1 - ((x - x0) / wx) ** 2) * max(0.0, 1 - ((y - y0) / wy) ** 2),
               r_(P_STRAW), nx=4, ny=3, shade=(1.05, 0.8))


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
paddock("farm_paddock_big", *BIG, budget=6000)
hay()
duck()
grass()
grass(cut=True)
egg()
egg(duck_egg=True)

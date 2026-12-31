"""The Farm's ranch, stage 5a2 (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5"): four more animals (a sheep,
a cow, a pig and an alpaca), their goods (for the window's pictures and the 3D bubbles) and the paddock's room (things
you see inside it: its size never changes). A Model Script: see docs/BLENDER.md; farm_ranch.py has the paddock, the
chicken and the duck. Storybook models of Sunrise's own (docs/SUNRISE_NATURE_ART.md: cute real animals made round: big
heads, short legs, the farm's painterly colours; never another game's). Sizes by SIZES.md (the avatar about 1.6 m):
small beside you, a cow the biggest, an alpaca the tallest.

Each model's reference first (what makes it read as itself):

  animal_sheep, animal_cow, animal_pig, animal_alpaca  moved to farm_animals_sheep.py, farm_animals_cow.py,
                  farm_animals_pig.py, farm_animals_alpaca.py (the farm rework's stage 4a).
  goods_wool      a soft bundle of cream wool tied with a pink band.
  goods_milk      a little glass bottle of milk with a red cap.
  goods_truffle   a lumpy dark-brown truffle on two green leaves.
  goods_fleece    a folded fluffy bundle of tan fleece tied with a blue band.
  farm_paddock_room1  a bigger shelter: a lean-to beside the paddock's shelter (back right), planks and a red roof.
  farm_paddock_room2  room1, and a hay barn in the back left corner: an open little barn with two hay bales inside.
  farm_paddock_room3  room2, and a second shelter in the front right corner.
  crop_long_grass     stage 5b1: long grass (about 0.5 m): a tall meadow tuft, blades golden-green to straw tips, a few
                      seed heads nodding on thin stems. (Not grass: taller, paler, seed heads.) Its _cut: the tuft cut
                      low (about 0.1 m), a few stubs.

Materials: (the animals' own4 pictures moved with them, stage 4a) wool_own, milk_own, truffle_own, fleece_own, room_own (each one
painted picture of colour bands: one draw call each).

Stage 5b3b: each animal's picture is two halves (animal_pics.py): its own colouring below, its rare look's above (a black
sheep: dark wool, a brown face; a ginger cow: ginger with cream patches; a spotted pig: pink with dark spots; a chocolate
alpaca: deep brown), its UVs in the lower half; the game moves a look's.

Origin: the middle of the foot, the ground at z = 0 (the room models: the paddock's own origin, so they sit on it).
Collision: none (the animals are shown, never walked into: the paddock's box covers them and the room).

Build them:  tools\\blender\\make-model.ps1 farm_ranch2
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import farm_kit as fk  # noqa: E402
from crop_kit import TAU, Sheet, lathe_grid, lathe_tilted, leaf, make_image, paint_band, paint_leaf, rgb, shaded_material, stalk  # noqa: E402
from animal_pics import look_bands  # noqa: E402  (stage 5b3b: each animal's picture with its rare look above)

opts = k.args()

W, D = 4.8, 3.8  # (the paddock: grow.js RANCH.paddock; farm_ranch.py's)


def bands(name, colours, spots=None):
    """A picture of horizontal bands (bottom to top), each a soft mottled colour: rect (0, v0, 1, v1) for band i.
    spots: (band, colour, how many, seed): soft round patches painted on that band (a cow's)."""
    img = np.zeros((256, 256, 4), np.float32)
    n = len(colours)
    for i, (lo, hi) in enumerate(colours):
        y0 = int(256 * i / n)
        y1 = int(256 * (i + 1) / n)
        paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), 80 + i, mottle=0.05, streaks=0.1, power=0.9)
    if spots:
        band, colour, count, seed = spots
        rng = random.Random(seed)
        y0, y1 = int(256 * band / n), int(256 * (band + 1) / n)
        yy, xx = np.mgrid[0:256, 0:256]
        c = np.append(rgb(colour), np.float32(1.0)).astype(np.float32)
        for _ in range(count):
            cx, cy = rng.uniform(0, 256), rng.uniform(y0 + 6, y1 - 6)
            r = rng.uniform(14, 26)
            for dx in (-256, 0, 256):  # (round the lathe's seam)
                d = np.sqrt(((xx - cx - dx) / r) ** 2 + ((yy - cy) / (r * 0.7)) ** 2)
                m = np.clip((1.15 - d) * 4, 0, 1)[..., None] * ((yy >= y0) & (yy < y1))[..., None]
                img[...] = img * (1 - m) + c[None, None, :] * m
    rects = [(0.0, i / n, 1.0, (i + 1) / n) for i in range(n)]
    return make_image(name, img), rects


def ball(sh, rect, at, r, sides=10, rows=6, squash=1.0, shade=None, wobble=None):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, shade or (lambda s: 0.7 + 0.3 * s), at=tuple(at), wobble=wobble)


def body(sh, rect, length, radius, z, sides=12, fat=1.0):
    """A body lying along its length (y: the head at -y), rounder in the middle."""
    h = length / 2
    prof = [(0.0, -h), (radius * 0.62, -h * 0.84), (radius * 0.95, -h * 0.42), (radius, h * 0.08), (radius * 0.9 * fat, h * 0.55), (radius * 0.55, h * 0.88), (0.0, h)]
    lathe_tilted(sh, prof, sides, rect, lambda s: 0.72 + 0.28 * s, at=(0.0, 0.0, z), axis=(1, 0, 0), angle=math.pi / 2)


def legs(sh, rect, xs, ys, top, r=0.024):
    for x in xs:
        for y in ys:
            stalk(sh, [Vector((x, y, top)), Vector((x * 1.04, y, 0.0))], [r, r * 0.95], 6, rect, lambda s: 0.75)


def ear(sh, rect, at, az, length, width, droop=0.0):
    leaf(sh, az, [(0.0, 0.0), (length * 0.5, -droop * 0.5), (length, -droop)], lambda s: width * math.sin(math.pi * min(1.0, 0.08 + s * 0.92)) ** 0.6,
         2, 3, rect, lambda s, a: 0.8 + 0.15 * s, cup=0.35, flare=0.0, round_tip=0.6, base=tuple(at))


def eyes(sh, rect, head, dx, dy, dz, r=0.012):
    for sx in (-1, 1):
        ball(sh, rect, head + Vector((sx * dx, dy, dz)), r, sides=6, rows=4)


# ---------------------------------------------------------------------------
# The goods (the window's pictures and the 3D bubbles)

def wool():
    k.empty_scene()
    pic, (WOOL, BAND) = bands("wool_pic", [("#E9E3D4", "#FFFDF6"), ("#E07A9A", "#FFA6C0")])
    mat = shaded_material("wool_own", pic, clip=False)
    sh = Sheet("goods_wool")
    rng = random.Random(501)
    wob = lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.08 * math.cos(5 * th + p) * math.sin(math.pi * s), 0.0)
    ball(sh, WOOL, (0.0, 0.0, 0.05), 0.05, sides=10, rows=6, wobble=wob)
    for x, y in ((0.04, 0.02), (-0.04, 0.015), (0.0, -0.04)):
        ball(sh, WOOL, (x, y, 0.035), 0.032, sides=8, rows=4, wobble=wob)
    lathe_grid(sh, [(0.052, 0.0), (0.054, 0.006), (0.052, 0.012)], 12, BAND, lambda s: 0.85, at=(0.0, 0.0, 0.044))
    sh.done(mat)
    k.collide_none()
    k.finish("goods_wool", opts, budget=600, smooth_angle=60, keep_origin=True)


def milk():
    k.empty_scene()
    pic, (GLASS, CAP) = bands("milk_pic", [("#E8ECF0", "#FFFFFF"), ("#C8242A", "#F0504A")])
    mat = shaded_material("milk_own", pic, clip=False)
    sh = Sheet("goods_milk")
    lathe_grid(sh, [(0.0, 0.0), (0.03, 0.0), (0.033, 0.01), (0.033, 0.06), (0.024, 0.08), (0.016, 0.09), (0.016, 0.1)], 12, GLASS, lambda s: 0.8 + 0.2 * s, at=(0.0, 0.0, 0.0))
    lathe_grid(sh, [(0.0175, 0.098), (0.019, 0.1), (0.019, 0.112), (0.0, 0.115)], 12, CAP, lambda s: 0.85, at=(0.0, 0.0, 0.0))
    sh.done(mat)
    k.collide_none()
    k.finish("goods_milk", opts, budget=600, smooth_angle=60, keep_origin=True)


def truffle():
    k.empty_scene()
    pic, (DARK, BUMP, LEAF) = bands("truffle_pic", [("#2A1A10", "#4A3220"), ("#5A3E28", "#7A5A40"), ("#3C7A2C", "#8CC060")])
    mat = shaded_material("truffle_own", pic, clip=False)
    sh = Sheet("goods_truffle")
    rng = random.Random(601)
    # (three green leaves under it, spread out)
    for a in (0.3, 2.4, 4.3):
        leaf(sh, a, [(0.0, 0.0), (0.045, 0.004), (0.085, 0.01)], lambda s: 0.038 * math.sin(math.pi * min(1.0, 0.05 + s * 0.95)) ** 0.7, 2, 3, LEAF, lambda s, a_: 0.8, cup=0.25, round_tip=0.5, base=(0.0, 0.0, 0.004))
    # (the truffle: a dark lumpy knob, rough with little warts)
    c = Vector((0.0, 0.0, 0.042))
    ball(sh, DARK, c, 0.038, sides=10, rows=6, squash=0.92)
    for i in range(9):
        th = rng.uniform(0, TAU)
        ph = rng.uniform(0.15, 0.85) * math.pi
        d = Vector((math.sin(ph) * math.cos(th), math.sin(ph) * math.sin(th), math.cos(ph) * 0.92))
        ball(sh, BUMP if i % 3 == 0 else DARK, c + d * 0.034, rng.uniform(0.011, 0.017), sides=6, rows=3)
    sh.done(mat)
    k.collide_none()
    k.finish("goods_truffle", opts, budget=600, smooth_angle=60, keep_origin=True)


def fleece():
    k.empty_scene()
    pic, (FLEECE, BAND) = bands("fleece_pic", [("#B8864E", "#E2B47C"), ("#3A7AC8", "#6AA6EE")])
    mat = shaded_material("fleece_own", pic, clip=False)
    sh = Sheet("goods_fleece")
    rng = random.Random(701)
    wob = lambda th, s, p=rng.uniform(0, TAU): (1.0 + 0.08 * math.cos(6 * th + p) * math.sin(math.pi * s), 0.0)
    # (a folded fluffy fleece: a soft flat slab of tan puffs run together, an open blue band round it (not the wool's
    # cream ball))
    for z, sq in ((0.022, 0.5), (0.052, 0.45)):
        for x in (-0.022, 0.022):
            for y in (-0.018, 0.018):
                ball(sh, FLEECE, (x, y, z), 0.046, sides=8, rows=4, squash=sq, wobble=wob)
    lathe_grid(sh, [(0.066, 0.0), (0.068, 0.006), (0.066, 0.012)], 14, BAND, lambda s: 0.85, at=(0.0, 0.0, 0.032))
    sh.done(mat)
    k.collide_none()
    k.finish("goods_fleece", opts, budget=600, smooth_angle=60, keep_origin=True)


# ---------------------------------------------------------------------------
# The room: things in the paddock (never a bigger paddock), each model every part up to its step

def slab(sh, rect, at, size, rz=0.0, rx=0.0, ry=0.0, shade_top=1.0, shade_side=0.8):
    """A box (sx, sy, sz) centred at `at`, turned round x, then y, then z: six faces of the sheet."""
    sx, sy, sz = (v / 2 for v in size)
    turn = Matrix.Rotation(rz, 3, "Z") @ Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rx, 3, "X")
    at = Vector(at)
    c = [at + turn @ Vector((x * sx, y * sy, z * sz)) for x, y, z in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]]
    u0, v0, u1, v1 = rect
    uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    from crop_kit import grey
    for quad, g in (((4, 5, 6, 7), shade_top), ((0, 3, 2, 1), 0.6), ((0, 1, 5, 4), shade_side), ((1, 2, 6, 5), shade_side * 0.95), ((2, 3, 7, 6), shade_side), ((3, 0, 4, 7), shade_side * 0.9)):
        pts = [[c[quad[0]], c[quad[1]]], [c[quad[3]], c[quad[2]]]]
        sh.grid(pts, [[uv[0], uv[1]], [uv[3], uv[2]]], [[grey(g)] * 2, [grey(g)] * 2])


def room_pic():
    """The room's picture, the decorations' too (stage 5b2: one material, so the room and the decorations you have are one
    mesh, one draw call): wood, dark wood, the red roof, hay (the room's), then cream paint, leaves, pink, yellow, blue,
    dark metal and earth. The farm rework (stage 2c): the same 11 bands in the same places, the wood, roof, hay and earth
    painted with farm_kit's painters (grain and worn edges, soft tiles, strands, crumbly earth), as the paddock's."""
    img, rects = bands_img([("#B88A4E", "#D8AA6A"), ("#8E6434", "#A9793F"), ("#A8402E", "#D0604A"), ("#C8A448", "#EAD27A"),
                            ("#E2D6BC", "#F4ECD8"), ("#4E8A3A", "#72AE50"), ("#D8668A", "#F4A2BC"), ("#E6B42E", "#F6D862"),
                            ("#4A84BE", "#7CB2E2"), ("#3E3A38", "#5C5652"), ("#6A4A2E", "#88623E")])
    n = len(rects)
    edge = [int(256 * i / n) for i in range(n + 1)]
    fk.paint_wood(img, 0, edge[0], 256, edge[1] - edge[0], "#F4B868", "#C07E3C", "#FFDC9C", 141)
    fk.paint_wood(img, 0, edge[1], 256, edge[2] - edge[1], "#D8964E", "#96602E", "#F0B062", 142)
    fk.paint_roof(img, 0, edge[2], 256, edge[3] - edge[2], "#D0644A", "#8E3424", "#F09A78", 143)
    fk.paint_straw(img, 0, edge[3], 256, edge[4] - edge[3], "#E8C670", "#B8913E", "#FBE6A0", 144)
    fk.paint_soil(img, 0, edge[10], 256, edge[11] - edge[10], "#7A5636", "#4E3420", "#A07A52", 145, clods=0.4)
    return make_image("room_pic", img), rects


def bands_img(colours):
    """bands()' picture as an array (not yet an image), and its rects."""
    img = np.zeros((256, 256, 4), np.float32)
    n = len(colours)
    for i, (lo, hi) in enumerate(colours):
        y0 = int(256 * i / n)
        y1 = int(256 * (i + 1) / n)
        paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), 80 + i, mottle=0.05, streaks=0.1, power=0.9)
    return img, [(0.0, i / n, 1.0, (i + 1) / n) for i in range(n)]


def hut(sh, R, cx, cy, w, d, h, open_to):
    """A little plank hut, open on one side (open_to: (dx, dy) the open side), a pitched red roof along x."""
    WOOD, DARK, ROOF, HAY = R[:4]
    t = 0.05
    if open_to != (0, -1):
        slab(sh, WOOD, (cx, cy - d / 2, h / 2), (w, t, h))
    if open_to != (0, 1):
        slab(sh, WOOD, (cx, cy + d / 2, h / 2), (w, t, h))
    for s in (-1, 1):
        if open_to != (s, 0):
            slab(sh, WOOD, (cx + s * w / 2, cy, h / 2), (t, d, h))
    for s in (-1, 1):
        slab(sh, ROOF, (cx, cy + s * d * 0.27, h + 0.12), (w + 0.12, d * 0.6, 0.04), rx=-s * 0.5)
    slab(sh, DARK, (cx, cy, h + 0.03), (w + 0.04, 0.06, 0.06))
    slab(sh, HAY, (cx, cy, 0.03), (w * 0.85, d * 0.8, 0.03), shade_top=0.95)


def room_parts(sh, R, parts):
    """The room's pieces at the small paddock's spots (the big paddock's are them moved: paddock-places.js SHIFT):
    "leanto" (a bigger shelter: a lean-to on the left of the paddock's shelter, back right, its own roof sloping down),
    "barn" (a hay barn in the back left corner: open at the front, two hay bales and one on them), "shelter2" (a second
    shelter in the front right corner, open toward the middle)."""
    WOOD, DARK, ROOF, HAY = R[:4]
    hx, hy = W / 2, D / 2
    if "leanto" in parts:
        sx0 = hx - 0.75 - 1.2
        sy0 = hy - 0.62
        for s in (-1, 1):
            slab(sh, WOOD, (sx0 + s * 0.45, sy0 + 0.42, 0.33), (0.08, 0.08, 0.66))
        slab(sh, WOOD, (sx0, sy0 + 0.45, 0.33), (1.0, 0.05, 0.66))
        slab(sh, ROOF, (sx0, sy0 + 0.05, 0.72), (1.1, 0.95, 0.04), rx=0.28)
        slab(sh, HAY, (sx0, sy0, 0.03), (0.9, 0.7, 0.03), shade_top=0.95)
    if "barn" in parts:
        bx, by = -hx + 0.62, hy - 0.55
        hut(sh, R, bx, by, 0.95, 0.75, 0.72, (0, -1))
        for i, (dx, dz) in enumerate(((-0.2, 0.11), (0.2, 0.11), (0.0, 0.33))):
            slab(sh, HAY, (bx + dx, by + 0.05, dz), (0.38, 0.3, 0.22), shade_top=1.0, shade_side=0.85)
    if "shelter2" in parts:
        hut(sh, R, hx - 0.6, -hy + 0.55, 0.9, 0.7, 0.66, (-1, 0))


ROOM_STEPS = [None, ["leanto"], ["leanto", "barn"], ["leanto", "barn", "shelter2"]]


def room(n):
    """farm_paddock_room<n>: every piece up to step n, as one model (pages from before stage 2c2 draw these)."""
    k.empty_scene()
    pic, R = room_pic()
    mat = shaded_material("room_own", pic, clip=False)
    name = "farm_paddock_room%d" % n
    sh = Sheet(name)
    room_parts(sh, R, ROOM_STEPS[n])
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=1200, smooth_angle=30, keep_origin=True)


def room_piece(part):
    """Stage 2c2: farm_paddock_<part>: one piece of the room alone (the game draws the step's pieces, each at its
    paddock's spot)."""
    k.empty_scene()
    pic, R = room_pic()
    mat = shaded_material("room_own", pic, clip=False)
    name = "farm_paddock_" + part
    sh = Sheet(name)
    room_parts(sh, R, [part])
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=600, smooth_angle=30, keep_origin=True)


# ---------------------------------------------------------------------------
# Stage 5b2: the paddock's decorations, each in the room's picture and material (merged with the room in World: one mesh),
# at its own spot in the paddock's metres (x along, y back: the gate at -y), solid shapes, at most 250 triangles each, in
# the paddock's small scale (its huts under 1 m); kept clear of the huts, trough, rests, gate and the animals' reach by a
# Node check from their built boxes (tests/node/garden.mjs)

DECO_BUDGET = 250


def tri(sh, rect, a, b, c, g=1.0):
    """A flat triangle (the material is two-sided): a flag, a petal."""
    from crop_kit import grey
    vs = [sh.bm.verts.new(Vector(p)) for p in (a, b, c)]
    u0, v0, u1, v1 = rect
    sh.cap(vs, [(u0, v0), (u1, v0), ((u0 + u1) / 2, v1)], [grey(g)] * 3)


def deco_flower_box(sh, R):
    """A cream flower box on the front top rail right of the gate, over its outer side (beyond an alpaca's reach):
    earth, leaves and pink, yellow and blue flowers."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0, top = 0.9, -D / 2 - 0.04, 0.785  # (the rail's top)
    slab(sh, CREAM, (x0, y0, top + 0.05), (0.48, 0.13, 0.1))
    slab(sh, EARTH, (x0, y0, top + 0.105), (0.44, 0.1, 0.02), shade_top=0.9)
    slab(sh, LEAF, (x0, y0, top + 0.125), (0.42, 0.09, 0.035), shade_top=1.0, shade_side=0.85)
    colours = [PINK, YELLOW, BLUE, PINK, YELLOW, PINK, BLUE, YELLOW]
    for i, c in enumerate(colours):
        x = x0 - 0.18 + i * 0.36 / 7
        y = y0 + (0.025 if i % 2 else -0.025)
        z = top + 0.165 + (0.012 if i % 3 == 0 else 0.0)
        slab(sh, c, (x, y, z), (0.042, 0.042, 0.03), rz=0.785, rx=0.25, shade_top=1.0, shade_side=0.85)


def deco_water_tub(sh, R):
    """A little wooden tub of water for the ducks by the right fence: staves, two dark bands, blue water."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0 = W / 2 - 0.28, -0.1
    w, d, h = 0.26, 0.44, 0.14
    for s_ in (-1, 1):
        slab(sh, WOOD, (x0 + s_ * (w / 2 - 0.02), y0, h / 2), (0.04, d, h))
        slab(sh, WOOD, (x0, y0 + s_ * (d / 2 - 0.02), h / 2), (w - 0.08, 0.04, h))
    slab(sh, BLUE, (x0, y0, h - 0.03), (w - 0.06, d - 0.06, 0.02), shade_top=1.0)
    for z in (0.035, h - 0.04):
        slab(sh, METAL, (x0, y0, z), (w + 0.012, d + 0.012, 0.018), shade_top=0.9)


def deco_bench(sh, R):
    """A little wooden bench in the front-left corner along the left fence, facing in: a seat, a back, dark legs."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0 = -W / 2 + 0.27, -1.3
    slab(sh, WOOD, (x0, y0, 0.2), (0.2, 0.6, 0.035))
    slab(sh, WOOD, (x0 - 0.09, y0, 0.33), (0.03, 0.6, 0.12), shade_side=0.85)
    for sy in (-1, 1):
        for sx in (-1, 1):
            slab(sh, DARK, (x0 + sx * 0.07, y0 + sy * 0.25, 0.09), (0.035, 0.035, 0.18))
        slab(sh, DARK, (x0 - 0.09, y0 + sy * 0.25, 0.3), (0.035, 0.035, 0.18))


def deco_bunting(sh, R):
    """Bunting along the front fence left of the gate: a line sagging between the post tops, little flags hanging."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    y0 = -D / 2 - 0.035
    colours = [PINK, YELLOW, BLUE, CREAM, ROOF]
    n = 0
    for xa, xb in ((-W / 2, -1.44), (-1.44, -0.48)):
        pts = []
        for i in range(4):
            t = i / 3
            pts.append(Vector((xa + (xb - xa) * t, y0, 0.9 - 0.06 * math.sin(math.pi * t))))
        for a, b in zip(pts, pts[1:]):
            m = (a + b) / 2
            ln = (b - a).length
            slab(sh, CREAM, tuple(m), (ln + 0.01, 0.008, 0.008), ry=-math.atan2(b.z - a.z, b.x - a.x), shade_side=0.9)
        for i in range(5):
            t = (i + 0.5) / 5
            x = xa + (xb - xa) * t
            z = 0.9 - 0.06 * math.sin(math.pi * t)
            tri(sh, colours[n % len(colours)], (x - 0.04, y0, z), (x + 0.04, y0, z), (x, y0, z - 0.09))
            n += 1


def deco_scarecrow(sh, R):
    """A friendly little scarecrow at the back between the hay barn and the lean-to: a pole, a blue shirt with straw at
    its cuffs, a cream sack head and a straw hat."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0 = -0.95, D / 2 - 0.28
    slab(sh, DARK, (x0, y0, 0.31), (0.04, 0.04, 0.62))
    slab(sh, BLUE, (x0, y0, 0.47), (0.16, 0.09, 0.2))
    slab(sh, BLUE, (x0, y0, 0.53), (0.42, 0.06, 0.06))
    for s_ in (-1, 1):
        slab(sh, HAY, (x0 + s_ * 0.23, y0, 0.52), (0.05, 0.05, 0.07), rx=0.3, shade_top=1.0)
    slab(sh, HAY, (x0, y0, 0.35), (0.12, 0.07, 0.06), shade_top=1.0)
    slab(sh, CREAM, (x0, y0, 0.63), (0.11, 0.1, 0.11))
    slab(sh, YELLOW, (x0, y0, 0.695), (0.22, 0.2, 0.018), shade_top=1.0)
    slab(sh, YELLOW, (x0, y0, 0.73), (0.1, 0.09, 0.06))
    slab(sh, ROOF, (x0, y0, 0.708), (0.105, 0.095, 0.014))


def deco_weathervane(sh, R):
    """A weathervane on the shelter's ridge: a dark pole, its four arms, an arrow over them and a gold ball on top."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0, z0 = W / 2 - 0.75, D / 2 - 0.62, 1.05  # (the shelter's ridge: farm_ranch.py)
    slab(sh, METAL, (x0, y0, z0 + 0.02), (0.07, 0.07, 0.04))
    slab(sh, METAL, (x0, y0, z0 + 0.2), (0.018, 0.018, 0.36))
    slab(sh, METAL, (x0, y0, z0 + 0.17), (0.2, 0.012, 0.012))
    slab(sh, METAL, (x0, y0, z0 + 0.17), (0.012, 0.2, 0.012))
    slab(sh, METAL, (x0, y0, z0 + 0.29), (0.28, 0.012, 0.016))
    tri(sh, YELLOW, (x0 + 0.14, y0, z0 + 0.32), (x0 + 0.14, y0, z0 + 0.26), (x0 + 0.2, y0, z0 + 0.29))
    tri(sh, METAL, (x0 - 0.14, y0, z0 + 0.34), (x0 - 0.14, y0, z0 + 0.24), (x0 - 0.06, y0, z0 + 0.29))
    slab(sh, YELLOW, (x0, y0, z0 + 0.39), (0.035, 0.035, 0.035), rz=0.785, rx=0.6, shade_top=1.0)


def deco_lanterns(sh, R):
    """Stage 7c2b, an event's premium side's step 8: three little red paper lanterns with gold caps hanging under the
    shelter's front gable (the middle one under its peak, one under each roof edge), a cream cord between, all above the
    tallest animal (the alpaca, 0.82 m): never sold by the merchant."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    x0, y0 = W / 2 - 0.75, D / 2 - 0.62 - 0.56  # (the shelter's middle (farm_ranch.py), its front edge a little out)
    for dx, top in ((-0.2, 0.99), (0.0, 1.06), (0.2, 0.99)):
        x = x0 + dx
        slab(sh, CREAM, (x, y0, top - 0.015), (0.008, 0.008, 0.03))
        slab(sh, YELLOW, (x, y0, top - 0.035), (0.05, 0.05, 0.012), shade_top=1.0)
        slab(sh, ROOF, (x, y0, top - 0.075), (0.08, 0.08, 0.07), rz=0.785, shade_top=1.0, shade_side=0.95)
        slab(sh, YELLOW, (x, y0, top - 0.115), (0.05, 0.05, 0.012))  # (its bottom 0.87 m up or more: over every animal)
    for (xa, za), (xb, zb) in (((x0 - 0.2, 0.99), (x0, 1.06)), ((x0, 1.06), (x0 + 0.2, 0.99))):
        slab(sh, CREAM, ((xa + xb) / 2, y0, (za + zb) / 2), (math.hypot(xb - xa, zb - za), 0.008, 0.008), ry=-math.atan2(zb - za, xb - xa), shade_side=0.9)


def deco_paper_moons(sh, R):
    """Stage 7g3, Mid-Autumn's premium side's step 8: paper moons on the front fence right of the gate, past the flower
    box: two short poles on the rail, a cream cord sagging between them, three round pale-gold paper moons hanging from it,
    their bottoms 0.87 m up or more (over every animal, as the red lanterns); never sold by the merchant."""
    WOOD, DARK, ROOF, HAY, CREAM, LEAF, PINK, YELLOW, BLUE, METAL, EARTH = R
    y0, top, xa, xb = -D / 2 - 0.035, 1.08, 1.32, W / 2 - 0.05
    for x in (xa, xb):
        slab(sh, WOOD, (x, y0, (0.785 + top) / 2), (0.03, 0.03, top - 0.785))
    pts = [Vector((xa + (xb - xa) * t, y0, top - 0.04 * math.sin(math.pi * t))) for t in (0, 1 / 3, 2 / 3, 1)]
    for a, b in zip(pts, pts[1:]):
        m = (a + b) / 2
        ln = (b - a).length
        slab(sh, CREAM, tuple(m), (ln + 0.01, 0.008, 0.008), ry=-math.atan2(b.z - a.z, b.x - a.x), shade_side=0.9)
    for t in (0.2, 0.5, 0.8):
        x = xa + (xb - xa) * t
        z = top - 0.04 * math.sin(math.pi * t)
        ball(sh, YELLOW, Vector((x, y0, z - 0.1)), 0.075, sides=7, rows=4, shade=lambda q: 0.9 + 0.1 * q)  # (a paper moon, its bottom over 0.87 m)


DECOS = [("flower_box", deco_flower_box), ("water_tub", deco_water_tub), ("bench", deco_bench), ("bunting", deco_bunting),
         ("scarecrow", deco_scarecrow), ("weathervane", deco_weathervane), ("lanterns_red", deco_lanterns),
         ("paper_moons", deco_paper_moons)]


def decoration(key, make):
    k.empty_scene()
    pic, R = room_pic()
    mat = shaded_material("room_own", pic, clip=False)
    name = "farm_paddock_deco_" + key
    sh = Sheet(name)
    make(sh, R)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=DECO_BUDGET, smooth_angle=30, keep_origin=True)


def long_grass(cut=False):
    """Stage 5b1: long grass: a tall meadow tuft with nodding seed heads (its _cut: cut low)."""
    k.empty_scene()
    rng = random.Random(801 if not cut else 802)
    img = np.zeros((256, 256, 4), np.float32)
    paint_leaf(img, 0, 0, 256, 192, rgb("#6E8E2E"), rgb("#E2D08A"), rgb("#B8C060"), rgb("#7E9A3A"), 803, veins=1, vein_slope=0.0, rib=0.08, rim_w=0.02, vein_w=0.03, mottle=0.08)
    paint_band(img, 0, 192, 256, 64, rgb("#C8A85A"), rgb("#EAD28A"), 804, mottle=0.1, streaks=0.3, power=0.9)
    BLADE, HEAD = (0.0, 0.0, 1.0, 0.75), (0.0, 0.75, 1.0, 1.0)
    mat = shaded_material("long_grass_own", make_image("long_grass_pic", img), clip=True)
    name = "crop_long_grass_cut" if cut else "crop_long_grass"
    sh = Sheet(name)
    n = 34 if not cut else 22
    for i in range(n):
        a = rng.uniform(0, TAU)
        r = 0.09 * math.sqrt(rng.uniform(0, 1))
        base = (r * math.cos(a), r * math.sin(a), -0.005)
        h = rng.uniform(0.32, 0.5) if not cut else rng.uniform(0.07, 0.11)
        out = h * rng.uniform(0.2, 0.45)
        leaf(sh, a + rng.uniform(-0.4, 0.4), [(0.0, 0.0), (out * 0.3, h * 0.6), (out, h)], lambda s, w=rng.uniform(0.013, 0.019): w * (1 - 0.85 * s), 1, 3, BLADE,
             lambda s, a_: 0.6 + 0.4 * s, cup=0.15, flare=0.0, round_tip=0.2, twist=rng.uniform(-0.6, 0.6), base=base)
    if not cut:
        # (a few seed heads nodding on thin stems above the blades)
        for i in range(6):
            a = rng.uniform(0, TAU)
            r = 0.05 * math.sqrt(rng.uniform(0, 1))
            x0, y0 = r * math.cos(a), r * math.sin(a)
            top = rng.uniform(0.48, 0.58)
            lean = rng.uniform(0.04, 0.09)
            tip = Vector((x0 + lean * math.cos(a), y0 + lean * math.sin(a), top))
            stalk(sh, [Vector((x0, y0, 0.0)), Vector((x0 + lean * 0.4 * math.cos(a), y0 + lean * 0.4 * math.sin(a), top * 0.6)), tip], [0.004, 0.0035, 0.003], 4, BLADE, lambda s: 0.75)
            lathe_tilted(sh, [(0.0, 0.0), (0.011, 0.012), (0.012, 0.03), (0.007, 0.05), (0.0, 0.06)], 6, HEAD, lambda s: 0.8 + 0.2 * s, at=tuple(tip), axis=(-math.sin(a), math.cos(a), 0), angle=0.6)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=900, smooth_angle=60, keep_origin=True)


wool()
milk()
truffle()
fleece()
room(1)
room(2)
room(3)
for part_ in ("leanto", "barn", "shelter2"):
    room_piece(part_)
for key_, make_ in DECOS:
    decoration(key_, make_)
long_grass()
long_grass(cut=True)

"""The Farm's stage 7b (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7b"): decorations at fixed spots round the
field, bought with farm gold in the Shop's Field tab, shown in the farm window and in 3D. A Model Script: see
docs/BLENDER.md. 7b1: each spot's first style.

Nothing the farm draws stops anybody walking (only placed things collide), so every part is where nobody walks anyway, or
above heads: on a bed's corner post (inside its solid box), flat on a path, overhead (2.1 m and up over a path), or a low
flower border just outside the frame (walked through, as the island's own flower borders). Tests check every vertex.

Each model's reference first (storybook nature's look, SUNRISE_NATURE_ART.md; in proportion to the 1.6 m avatar):

  fielddeco_path_gravel      Pale grey-beige gravel laid on the cross of paths between the beds, a scatter of darker
                             pebbles on it; low (under 3 cm), in tiles so it follows the ground.
  fielddeco_arch_wood        A simple garden arch over the back path's entrance (2.4 m: SIZES.md's arches): two square
                             wooden posts on the back beds' inner corner posts, a curved top of short planks, slats
                             across it. Not Build's rose arch: no flowers, plain wood, narrow (the path's 0.8 m).
  fielddeco_caps_acorn       A carved wooden acorn on each of the field's four outer corner posts (the posts are 10 cm
                             square: each acorn fits it, about 15 cm): a round nut, a darker cap, a little stalk.
  fielddeco_border_marigold  A low strip of leaves just outside each side of the frame (25 cm wide, about 10 cm high),
                             orange and yellow marigolds along it; gaps where the paths come out.

Material: field_deco_own (one picture of all their colours in bands: one mesh, one draw call with whatever you show).
Origin: the field's own (keep_origin): each model sits at its spot when drawn on the field. The front is -y here (the
game's +z). Collision: none (each where nobody walks: above).

Build them:  tools\\blender\\make-model.ps1 farm_field_decos
"""

import math
import os
import random
import sys

from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import numpy as np  # noqa: E402
from crop_kit import Sheet, grey, lathe_grid, make_image, paint_band, rgb, shaded_material  # noqa: E402

opts = k.args()

# (the field: farm_field.py's numbers)
PLOT, PLANK, POST, PATH = 0.8, 0.08, 0.1, 0.8
BED_X, BED_Y = 2 * PLOT + 2 * PLANK, 3 * PLOT + 2 * PLANK  # 1.76, 2.56
HX, HY = BED_X + PATH / 2, BED_Y + PATH / 2  # (the field's half size: 2.16, 2.96)
POST_TOP = 0.27
INNER = PATH / 2 + POST / 2  # (an inner corner post's middle: 0.45)
OUTER_X, OUTER_Y = HX - POST / 2, HY - POST / 2  # (an outer corner post's middle: 2.11, 2.91)
BUDGET = 600


def bands(name, colours):
    """A picture of horizontal bands (bottom to top), each a soft mottled colour: rect (0, v0, 1, v1) for band i
    (farm_ranch2.py's, the paddock's way)."""
    img = np.zeros((256, 256, 4), np.float32)
    n = len(colours)
    for i, (lo, hi) in enumerate(colours):
        y0 = int(256 * i / n)
        y1 = int(256 * (i + 1) / n)
        paint_band(img, 0, y0, 256, y1 - y0, rgb(lo), rgb(hi), 80 + i, mottle=0.05, streaks=0.1, power=0.9)
    return make_image(name, img), [(0.0, i / n, 1.0, (i + 1) / n) for i in range(n)]


def pic():
    """The decorations' picture: wood, dark wood, gravel, pebbles, leaves, orange, yellow, acorn, its cap."""
    return bands("field_deco_pic", [("#B88A4E", "#D8AA6A"), ("#8E6434", "#A9793F"), ("#968C7A", "#B4AA96"), ("#6E6658", "#8A8272"),
                                    ("#4E8A3A", "#72AE50"), ("#E07A1E", "#F4A23E"), ("#E6B42E", "#F6D862"), ("#A87838", "#C89A58"),
                                    ("#6A4A2E", "#88623E")])


def slab(sh, rect, at, size, rz=0.0, rx=0.0, ry=0.0, shade_top=1.0, shade_side=0.8):
    """A box (sx, sy, sz) centred at `at`, turned round x, then y, then z (farm_ranch2.py's)."""
    sx, sy, sz = (v / 2 for v in size)
    turn = Matrix.Rotation(rz, 3, "Z") @ Matrix.Rotation(ry, 3, "Y") @ Matrix.Rotation(rx, 3, "X")
    at = Vector(at)
    c = [at + turn @ Vector((x * sx, y * sy, z * sz)) for x, y, z in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]]
    u0, v0, u1, v1 = rect
    uv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    for quad, g in (((4, 5, 6, 7), shade_top), ((0, 3, 2, 1), 0.6), ((0, 1, 5, 4), shade_side), ((1, 2, 6, 5), shade_side * 0.95), ((2, 3, 7, 6), shade_side), ((3, 0, 4, 7), shade_side * 0.9)):
        pts = [[c[quad[0]], c[quad[1]]], [c[quad[3]], c[quad[2]]]]
        sh.grid(pts, [[uv[0], uv[1]], [uv[3], uv[2]]], [[grey(g)] * 2, [grey(g)] * 2])


def ball(sh, rect, at, r, sides=8, rows=4, squash=1.0):
    prof = [(0.0, -r * squash)] + [(r * math.sin(math.pi * t), -r * squash * math.cos(math.pi * t)) for t in [i / rows for i in range(1, rows)]] + [(0.0, r * squash)]
    lathe_grid(sh, prof, sides, rect, lambda s: 0.7 + 0.3 * s, at=tuple(at))


def model(name, make, budget=BUDGET):
    k.empty_scene()
    picture, R = pic()
    mat = shaded_material("field_deco_own", picture, clip=False)
    sh = Sheet(name)
    make(sh, R)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=30, keep_origin=True)


def path_gravel(sh, R):
    """Gravel tiles on the cross of paths (0.8 m wide), each 0.8 m long, a pebble or two on each."""
    WOOD, DARK, GRAVEL, PEBBLE = R[:4]
    rng = random.Random(7)
    w = PATH - 0.04
    step_y = 2 * HY / 7  # (down the middle path, front to back: seven tiles, end to end)
    tiles = [(0.0, -HY + step_y * (i + 0.5)) for i in range(7)]
    step_x = (HX - PATH / 2) / 2  # (across, either side of the middle: two tiles each)
    tiles += [(sx * (PATH / 2 + step_x * (i + 0.5)), 0.0) for sx in (-1, 1) for i in range(2)]
    for x, y in tiles:
        along_y = x == 0.0
        size = (w, step_y - 0.02, 0.012) if along_y else (step_x - 0.02, w, 0.012)
        slab(sh, GRAVEL, (x, y, 0.006), size, shade_top=1.0, shade_side=0.85)
        for _ in range(3):
            px = x + rng.uniform(-0.3, 0.3) * (1 if along_y else 0.8)
            py = y + rng.uniform(-0.3, 0.3) * (0.8 if along_y else 1)
            slab(sh, PEBBLE, (px, py, 0.016), (0.07, 0.05, 0.012), rz=rng.uniform(0, math.pi), shade_top=0.95)


def arch_wood(sh, R):
    """Two posts on the back beds' inner corner posts, a curved top of planks (2.4 m), slats across (at the back: in the
    window every plant stands in front of it, so it never hides one)."""
    WOOD, DARK = R[:2]
    y = OUTER_Y
    top0 = 2.05  # (the posts' tops: the curve starts here)
    for sx in (-1, 1):
        slab(sh, WOOD, (sx * INNER, y, (POST_TOP + top0) / 2), (0.07, 0.07, top0 - POST_TOP), shade_side=0.82)
    # (the curve: an ellipse's top half from post to post, 7 short planks, every point of it 2.1 m up or more over the path)
    n = 7
    pts = []
    for i in range(n + 1):
        t = math.pi * (1 - i / n)
        pts.append((INNER * math.cos(t), top0 + 0.35 * math.sin(t)))
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
        length = math.hypot(x1 - x0, z1 - z0) + 0.02
        ang = math.atan2(z1 - z0, x1 - x0)
        slab(sh, DARK if (x0 + x1) else WOOD, (mx, y, mz), (length, 0.08, 0.05), ry=-ang, shade_top=1.0, shade_side=0.85)
    # (three slats across the curve's front and back: it reads as an arch from the farm's slant)
    for x in (-0.25, 0.0, 0.25):
        z = top0 + 0.35 * math.sqrt(max(0.0, 1 - (x / INNER) ** 2))
        slab(sh, WOOD, (x, y, z + 0.01), (0.04, 0.2, 0.035))


def caps_acorn(sh, R):
    """A carved acorn on each outer corner post: the nut, its darker cap, a little stalk."""
    NUT, CAP = R[7], R[8]
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * OUTER_X, sy * OUTER_Y
            slab(sh, CAP, (x, y, POST_TOP + 0.008), (0.09, 0.09, 0.016))  # (a little plinth on the post's top)
            ball(sh, NUT, (x, y, POST_TOP + 0.065), 0.047, squash=1.15)
            ball(sh, CAP, (x, y, POST_TOP + 0.11), 0.052, squash=0.5)
            slab(sh, CAP, (x, y, POST_TOP + 0.15), (0.016, 0.016, 0.035))


def border_marigold(sh, R):
    """A low strip of leaves just outside each side, marigolds along it; gaps where the paths come out."""
    LEAF, ORANGE, YELLOW = R[4], R[5], R[6]
    rng = random.Random(11)
    out = 0.13  # (the strip's middle: 0.13 m outside the frame; 0.25 m wide)
    gap = PATH / 2 + 0.05
    runs = []
    for sy in (-1, 1):  # (the front and back: either side of the middle path's end)
        y = sy * (HY + out)
        runs += [((-HX - out, y), (-gap, y)), ((gap, y), (HX + out, y))]
    for sx in (-1, 1):  # (the left and right: either side of the cross path's end)
        x = sx * (HX + out)
        runs += [((x, -HY - out), (x, -gap)), ((x, gap), (x, HY + out))]
    for (x0, y0), (x1, y1) in runs:
        length = math.hypot(x1 - x0, y1 - y0)
        along_x = abs(y1 - y0) < 1e-6
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        slab(sh, LEAF, (mx, my, 0.035), (length, 0.2, 0.07) if along_x else (0.2, length, 0.07), shade_top=1.0, shade_side=0.85)
        count = max(1, int(length / 0.3))
        for i in range(count):
            t = (i + 0.5) / count
            bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            jitter = rng.uniform(-0.05, 0.05)
            bx, by = (bx, by + jitter) if along_x else (bx + jitter, by)
            slab(sh, ORANGE if i % 3 else YELLOW, (bx, by, 0.09), (0.095, 0.095, 0.04), rz=0.785 + jitter * 4, shade_top=1.0, shade_side=0.88)


model("fielddeco_path_gravel", path_gravel)
model("fielddeco_arch_wood", arch_wood)
model("fielddeco_caps_acorn", caps_acorn)
model("fielddeco_border_marigold", border_marigold, budget=1000)  # (a border all round: four sides counted together)

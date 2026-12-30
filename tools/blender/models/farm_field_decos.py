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

Material: field_deco_own4 (one picture of all their colours in bands: one mesh, one draw call with whatever you show).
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
    inset = 2.0 / 256  # (each band's rect kept 2 pixels inside it: a neighbour's colour never bleeds in at its edge)
    return make_image(name, img), [(0.0, i / n + inset, 1.0, (i + 1) / n - inset) for i in range(n)]


def pic():
    """The decorations' picture: wood, dark wood, gravel, pebbles, leaves, orange, yellow, acorn, its cap (7b1); shells,
    shell pink, brick, brick dark, wisteria, wisteria pale, copper, verdigris, iron, lavender, tulip red, tulip pink,
    daisy white (7b2)."""
    # (the farm rework, stage 2d: the wood the field's honey, the gravel warm sandy path earth and its pebbles warm
    # grey-brown (they were cold greys beside the painted field); the rest as they were)
    return bands("field_deco_pic3", [("#D89A52", "#F0B868"), ("#9C6430", "#C08048"), ("#C8B08C", "#DCC8A6"), ("#8E7A62", "#A89478"),
                                    ("#4E8A3A", "#72AE50"), ("#E07A1E", "#F4A23E"), ("#E6B42E", "#F6D862"), ("#A87838", "#C89A58"),
                                    ("#6A4A2E", "#88623E"), ("#E8DCC6", "#F6EEDE"), ("#E8B4A8", "#F4CEC4"), ("#A8483A", "#C4604C"),
                                    ("#7A3428", "#8E4232"), ("#8E62B8", "#AE86D4"), ("#C4A8E4", "#DCC8F2"), ("#B86A3A", "#D48A52"),
                                    ("#5E9E8A", "#7CBCA6"), ("#3E3A38", "#5C5652"), ("#7E5AAE", "#9C7AC8"), ("#D8443A", "#EE6A5A"),
                                    ("#E87AA4", "#F4A2C2"), ("#F2F0E8", "#FFFFFF"), ("#B41C18", "#D8302A"), ("#C8962A", "#E8BC48")])


def glow_mat():
    """The lanterns' glow (a second material: brighter at night in the game, as the lantern tree's)."""
    return k.material("field_deco_glow", "#FFE6A8", "glass", emit="#FFB347", emit_strength=1.2)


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
    mat = shaded_material("field_deco_own4", picture, clip=False)  # (7c1's picture (two bands more): a new name, so a page still holding 7b2's never mixes the two; the farm rework's stage 2d: own4, its warmer colours)
    sh = Sheet(name)
    make(sh, R)
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=budget, smooth_angle=30, keep_origin=True)


def path_tiles():
    """The paths' tiles: seven down the middle, two either side across: (x, y, along_y, length)."""
    step_y = 2 * HY / 7
    tiles = [(0.0, -HY + step_y * (i + 0.5), True, step_y) for i in range(7)]
    step_x = (HX - PATH / 2) / 2
    tiles += [(sx * (PATH / 2 + step_x * (i + 0.5)), 0.0, False, step_x) for sx in (-1, 1) for i in range(2)]
    return tiles


def path_shell(sh, R):
    """Crushed shells: pale cream tiles, flecks of pink and white shell on each."""
    SHELL, PINK, WHITE = R[9], R[10], R[21]
    rng = random.Random(9)
    w = PATH - 0.04
    for x, y, along_y, n in path_tiles():
        slab(sh, SHELL, (x, y, 0.006), (w, n - 0.02, 0.012) if along_y else (n - 0.02, w, 0.012), shade_top=1.0, shade_side=0.88)
        for i in range(3):
            px = x + rng.uniform(-0.3, 0.3) * (1 if along_y else 0.8)
            py = y + rng.uniform(-0.3, 0.3) * (0.8 if along_y else 1)
            slab(sh, PINK if i % 2 else WHITE, (px, py, 0.015), (0.06, 0.04, 0.01), rz=rng.uniform(0, math.pi), shade_top=1.0)


def flat(sh, rect, at, size, rz=0.0):
    """Just a top face (a brick seen from above: its sides too small to show)."""
    x, y, z = at
    hx, hy = size[0] / 2, size[1] / 2
    c, s_ = math.cos(rz), math.sin(rz)
    pt = lambda dx, dy: Vector((x + dx * c - dy * s_, y + dx * s_ + dy * c, z))
    u0, v0, u1, v1 = rect
    sh.grid([[pt(-hx, -hy), pt(hx, -hy)], [pt(-hx, hy), pt(hx, hy)]], [[(u0, v0), (u1, v0)], [(u0, v1), (u1, v1)]], [[grey(1.0)] * 2, [grey(1.0)] * 2])


def path_brick(sh, R):
    """Red bricks in rows (each row's joints offset half a brick), on a darker bed of mortar."""
    BRICK, DARK = R[11], R[12]
    w = PATH - 0.04
    for x, y, along_y, n in path_tiles():
        slab(sh, DARK, (x, y, 0.006), (w, n - 0.02, 0.012) if along_y else (n - 0.02, w, 0.012), shade_top=0.9)
        rows = max(1, int((n - 0.02) / 0.2))
        for r in range(rows):
            t = -((n - 0.02) / 2) + (r + 0.5) * (n - 0.02) / rows
            off = 0.09 if r % 2 else -0.09
            for b in (-1, 1):
                across = b * 0.18 + off * 0.5
                if along_y:
                    flat(sh, BRICK, (x + across, y + t, 0.0135), (0.34, 0.17))
                else:
                    flat(sh, BRICK, (x + t, y + across, 0.0135), (0.17, 0.34))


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


def arch_frame(sh, WOOD, DARK):
    """The arch's frame (each arch's): posts on the back beds' inner corner posts, a curved top of planks (2.4 m)."""
    arch_wood(sh, [WOOD, DARK])


def arch_curve(x):
    """The curve's height over x (its underside 0.05 lower)."""
    return 2.05 + 0.35 * math.sqrt(max(0.0, 1 - (x / INNER) ** 2))


def arch_wisteria(sh, R):
    """The wooden arch hung with wisteria: leaves along the curve, lilac flower trails hanging, never under 2.1 m over the
    path."""
    WOOD, DARK, LEAF, WIS, PALE = R[0], R[1], R[4], R[13], R[14]
    arch_frame(sh, WOOD, DARK)
    y = OUTER_Y
    for i in range(8):
        x = -INNER + (i + 0.5) * 2 * INNER / 8
        top = arch_curve(x)
        slab(sh, LEAF, (x, y, top + 0.04), (0.13, 0.16, 0.06), rz=i * 0.6, shade_top=1.0, shade_side=0.85)
        over_path = abs(x) < PATH / 2 + 0.02
        low = 2.16 if over_path else top - 0.32
        length = max(0.06, top - 0.03 - low)
        ball(sh, WIS if i % 2 else PALE, (x, y - 0.05, top - 0.03 - length / 2), length / 2, sides=6, rows=3, squash=1.0)
    for sx in (-1, 1):  # (trails down the posts, over the beds)
        for j in range(3):
            ball(sh, WIS if j % 2 else PALE, (sx * (INNER + 0.02), y - 0.06, 1.6 - j * 0.35), 0.045, sides=6, rows=3, squash=1.8)  # (on the post's outer side: over the bed, never the path)


def arch_lantern(sh, R):
    """The wooden arch with three little lanterns hanging under its top and one on each post's foot cap, glowing at night."""
    WOOD, DARK, IRON = R[0], R[1], R[17]
    arch_frame(sh, WOOD, DARK)
    y = OUTER_Y
    glow = glow_mat()
    for x in (-0.22, 0.0, 0.22):
        top = arch_curve(x) - 0.05
        slab(sh, IRON, (x, y, top - 0.02), (0.012, 0.012, 0.04))
        slab(sh, IRON, (x, y, top - 0.05), (0.08, 0.08, 0.012))
        k.box((0.06, 0.06, 0.07), glow, at=(x, y, top - 0.095), bevel=0.0, segments=1)
        slab(sh, IRON, (x, y, top - 0.135), (0.08, 0.08, 0.012))
    for sx in (-1, 1):
        # (on a little bracket on the post's outer side: over the bed, clear of the post's own faces)
        lx = sx * (INNER + 0.075)
        slab(sh, IRON, (sx * (INNER + 0.045), y, 1.56), (0.06, 0.012, 0.012))
        slab(sh, IRON, (lx, y, 1.53), (0.01, 0.01, 0.05))
        k.box((0.06, 0.06, 0.075), glow, at=(lx, y, 1.47), bevel=0.0, segments=1)
        slab(sh, IRON, (lx, y, 1.515), (0.075, 0.075, 0.012))
        slab(sh, IRON, (lx, y, 1.428), (0.075, 0.075, 0.01))


def arch_moongate(sh, R):
    """Stage 7c2a, the premium side's step 6: the red moon gate (the Arch spot's fourth style, never sold): red posts on the
    back beds' inner corner posts, a red beam across (its underside 2.11 m up), a round red ring like a moon on it with a
    gold knot in its middle, gold caps, a red-and-gold tassel on each post's outer side (over the bed). Its own look: never
    the lantern arch sold for farm gold."""
    RED, GOLD = R[22], R[23]
    y = OUTER_Y
    for sx in (-1, 1):
        slab(sh, RED, (sx * INNER, y, (POST_TOP + 2.2) / 2), (0.08, 0.08, 2.2 - POST_TOP), shade_side=0.85)
        slab(sh, GOLD, (sx * INNER, y, 2.22), (0.11, 0.11, 0.03))
        # (a tassel on the post's outer side: a gold knot, a red fall)
        slab(sh, GOLD, (sx * (INNER + 0.06), y, 1.55), (0.04, 0.04, 0.04), rz=0.785)
        slab(sh, RED, (sx * (INNER + 0.06), y, 1.42), (0.03, 0.03, 0.2))
    slab(sh, RED, (0.0, y, 2.15), (2 * INNER + 0.14, 0.08, 0.08), shade_top=1.0, shade_side=0.85)
    # (the ring: 14 short pieces round a circle standing on the beam)
    cz, r, n = 2.19 + 0.3, 0.3, 14
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        x0, z0, x1, z1 = r * math.cos(a0), cz + r * math.sin(a0), r * math.cos(a1), cz + r * math.sin(a1)
        ang = math.atan2(z1 - z0, x1 - x0)
        slab(sh, RED, ((x0 + x1) / 2, y, (z0 + z1) / 2), (math.hypot(x1 - x0, z1 - z0) + 0.02, 0.06, 0.06), ry=-ang, shade_top=1.0, shade_side=0.85)
    slab(sh, GOLD, (0.0, y, cz), (0.12, 0.04, 0.12), ry=0.785, shade_top=1.0, shade_side=0.9)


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


def caps_copper(sh, R):
    """A copper cap on each outer corner post, turned green at its edges, a tiny weathervane on top: an arrow on a rod."""
    COPPER, GREEN, IRON = R[15], R[16], R[17]
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * OUTER_X, sy * OUTER_Y
            slab(sh, GREEN, (x, y, POST_TOP + 0.01), (0.1, 0.1, 0.02))
            slab(sh, COPPER, (x, y, POST_TOP + 0.04), (0.09, 0.09, 0.04), shade_top=1.0)
            slab(sh, COPPER, (x, y, POST_TOP + 0.07), (0.05, 0.05, 0.025), rz=0.785)
            slab(sh, IRON, (x, y, POST_TOP + 0.13), (0.008, 0.008, 0.1))
            a = math.atan2(-sy, -sx)  # (each arrow points into the field: nothing past its edge)
            slab(sh, IRON, (x, y, POST_TOP + 0.165), (0.08, 0.012, 0.012), rz=a)
            slab(sh, COPPER, (x + 0.035 * math.cos(a), y + 0.035 * math.sin(a), POST_TOP + 0.165), (0.03, 0.006, 0.03), rz=a)


def caps_lantern(sh, R):
    """A little lantern on each outer corner post: an iron base, a glowing glass, an iron roof."""
    IRON = R[17]
    glow = glow_mat()
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * OUTER_X, sy * OUTER_Y
            slab(sh, IRON, (x, y, POST_TOP + 0.01), (0.1, 0.1, 0.02))
            k.box((0.065, 0.065, 0.08), glow, at=(x, y, POST_TOP + 0.06), bevel=0.0, segments=1)
            slab(sh, IRON, (x, y, POST_TOP + 0.11), (0.1, 0.1, 0.015))
            slab(sh, IRON, (x, y, POST_TOP + 0.135), (0.05, 0.05, 0.035), rz=0.785)


def caps_rabbit(sh, R):
    """Mid-Autumn's caps (the premium side's, stage 7g3: the caps' fourth style): a little jade rabbit sitting on each
    outer corner post, looking into the field, its tall ears up, on a pale cloud plinth."""
    JADE, CLOUD, WHITE = R[16], R[9], R[21]
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * OUTER_X, sy * OUTER_Y
            a = math.atan2(-sy, -sx)  # (facing into the field)
            fx, fy = math.cos(a), math.sin(a)
            slab(sh, CLOUD, (x, y, POST_TOP + 0.01), (0.1, 0.1, 0.02))
            ball(sh, JADE, (x, y, POST_TOP + 0.05), 0.04, sides=7, rows=4, squash=1.05)
            ball(sh, JADE, (x + 0.015 * fx, y + 0.015 * fy, POST_TOP + 0.1), 0.028, sides=6, rows=3)
            for side in (-1, 1):
                ox, oy = -fy * 0.012 * side, fx * 0.012 * side
                slab(sh, JADE, (x + ox, y + oy, POST_TOP + 0.145), (0.012, 0.02, 0.05), rz=a)
            slab(sh, WHITE, (x - 0.035 * fx, y - 0.035 * fy, POST_TOP + 0.04), (0.022, 0.022, 0.022), rz=a)  # (its round tail)


def border_runs():
    """The border's runs just outside each side, gaps where the paths come out: ((x0, y0), (x1, y1))."""
    out = 0.13
    gap = PATH / 2 + 0.05
    runs = []
    for sy in (-1, 1):
        y = sy * (HY + out)
        runs += [((-HX - out, y), (-gap, y)), ((gap, y), (HX + out, y))]
    for sx in (-1, 1):
        x = sx * (HX + out)
        runs += [((x, -HY - out), (x, -gap)), ((x, gap), (x, HY + out))]
    return runs


def border_lavender(sh, R):
    """Lavender all round: a low silvery-green strip, purple spikes standing up along it."""
    LEAF, LAV, WIS = R[4], R[18], R[13]
    rng = random.Random(13)
    for (x0, y0), (x1, y1) in border_runs():
        length = math.hypot(x1 - x0, y1 - y0)
        along_x = abs(y1 - y0) < 1e-6
        slab(sh, LEAF, ((x0 + x1) / 2, (y0 + y1) / 2, 0.03), (length, 0.2, 0.06) if along_x else (0.2, length, 0.06), shade_top=0.95, shade_side=0.82)
        count = max(1, int(length / 0.24))
        for i in range(count):
            t = (i + 0.5) / count
            bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            j = rng.uniform(-0.05, 0.05)
            bx, by = (bx, by + j) if along_x else (bx + j, by)
            slab(sh, LAV if i % 2 else WIS, (bx, by, 0.1), (0.035, 0.035, 0.09), rz=0.785, shade_top=1.0, shade_side=0.9)


def border_tulip(sh, R):
    """Tulips and daisies all round: red and pink tulip cups on short stems, white daisies with yellow middles between."""
    LEAF, YELLOW, RED, PINK, WHITE = R[4], R[6], R[19], R[20], R[21]
    rng = random.Random(17)
    for (x0, y0), (x1, y1) in border_runs():
        length = math.hypot(x1 - x0, y1 - y0)
        along_x = abs(y1 - y0) < 1e-6
        slab(sh, LEAF, ((x0 + x1) / 2, (y0 + y1) / 2, 0.035), (length, 0.2, 0.07) if along_x else (0.2, length, 0.07), shade_top=1.0, shade_side=0.85)
        count = max(1, int(length / 0.3))
        for i in range(count):
            t = (i + 0.5) / count
            bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            j = rng.uniform(-0.05, 0.05)
            bx, by = (bx, by + j) if along_x else (bx + j, by)
            if i % 3 == 2:
                slab(sh, WHITE, (bx, by, 0.08), (0.075, 0.075, 0.012), rz=0.4)
                slab(sh, YELLOW, (bx, by, 0.088), (0.03, 0.03, 0.01))
            else:
                slab(sh, RED if i % 2 else PINK, (bx, by, 0.11), (0.05, 0.05, 0.06), rz=0.785, shade_top=1.0, shade_side=0.88)


def border_redlantern(sh, R):
    """Lunar New Year's border (its fourth style, from the event): a low strip of leaves all round, little red paper
    lanterns with gold caps standing along it."""
    LEAF, RED, GOLD = R[4], R[22], R[23]
    for (x0, y0), (x1, y1) in border_runs():
        length = math.hypot(x1 - x0, y1 - y0)
        along_x = abs(y1 - y0) < 1e-6
        slab(sh, LEAF, ((x0 + x1) / 2, (y0 + y1) / 2, 0.03), (length, 0.2, 0.06) if along_x else (0.2, length, 0.06), shade_top=1.0, shade_side=0.85)
        count = max(1, int(length / 0.7))
        for i in range(count):
            t = (i + 0.5) / count
            bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            # (squat paper lanterns, wide rather than tall: the border strip stays under 0.15 m, walked through)
            slab(sh, RED, (bx, by, 0.085), (0.15, 0.15, 0.09), rz=0.785, shade_top=0.9, shade_side=1.0)
            slab(sh, GOLD, (bx, by, 0.139), (0.08, 0.08, 0.018))


def border_osmanthus(sh, R):
    """Mid-Autumn's border (its fifth style, from the event, stage 7g2): a low clipped hedge of dark leaves all round,
    flecked with tiny golden osmanthus flowers (not the marigolds' big orange heads)."""
    LEAF, DARK, YELLOW, ORANGE = R[4], R[8], R[6], R[5]
    rng = random.Random(23)
    for (x0, y0), (x1, y1) in border_runs():
        length = math.hypot(x1 - x0, y1 - y0)
        along_x = abs(y1 - y0) < 1e-6
        slab(sh, LEAF, ((x0 + x1) / 2, (y0 + y1) / 2, 0.05), (length, 0.2, 0.1) if along_x else (0.2, length, 0.1), shade_top=0.92, shade_side=0.75)
        count = max(1, int(length / 0.24))
        for i in range(count):
            t = (i + 0.5) / count
            bx, by = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            j = rng.uniform(-0.07, 0.07)
            bx, by = (bx, by + j) if along_x else (bx + j, by)
            slab(sh, YELLOW if i % 3 else ORANGE, (bx, by, 0.106), (0.055, 0.055, 0.016), rz=rng.uniform(0, 1.5), shade_top=1.0, shade_side=0.9)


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
# (7b2: the other eight)
model("fielddeco_path_shell", path_shell)
model("fielddeco_path_brick", path_brick)
model("fielddeco_arch_wisteria", arch_wisteria)
model("fielddeco_arch_lantern", arch_lantern)
model("fielddeco_caps_copper", caps_copper)
model("fielddeco_caps_lantern", caps_lantern)
model("fielddeco_border_lavender", border_lavender, budget=1000)
model("fielddeco_border_tulip", border_tulip, budget=1000)
# (7c1: Lunar New Year's own border)
model("fielddeco_border_redlantern", border_redlantern, budget=1000)
model("fielddeco_arch_moongate", arch_moongate)  # (stage 7c2a: the premium side's)
# (7g2: Mid-Autumn's own border, the border's fifth style)
model("fielddeco_border_osmanthus", border_osmanthus, budget=1000)
# (7g3: Mid-Autumn's premium caps, the caps' fourth style)
model("fielddeco_caps_rabbit", caps_rabbit)

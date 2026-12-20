"""Garden furniture matching the pergola (My Land redesign, Part 1 stage 8:
docs/design/MY_LAND_PART1_PRD.md): the same warm natural wood, softly
rounded edges, the palette's colours. A Model Script: see docs/BLENDER.md.
Makes:

  garden_table         a long wooden dining table (planked top, sturdy legs)
  garden_chair         a wooden garden chair with a slatted back, a sage cushion
  garden_bench         a wooden garden bench with a slatted back and arms,
                       sage cushions
  garden_rose_trellis  a wooden trellis to stand against a wall, a climbing
                       rose all over it (the cottage's climbing roses)
  garden_planter       a terracotta pot of lavender with trailing leaves

Seats face the game's +z (Blender -y), their backs behind. Materials keep
their own colours (leaves are "leaves_own_…"), each with a name of its own:
the game shares a pack's materials by name.

Build them:  tools\\blender\\make-model.ps1 garden_furniture
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
WOOD = "#A77B52"  # (the pergola's wood)


def lin(hex_colour, light=1.0):
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(min(1.0, (c ** 2.2) * light) for c in (r, g, b))


def spray_picture(name, seed, roses=5):
    """Climbing-rose leaves with dusty pink roses (as on the pergola)."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    m = c.size / 2
    for _ in range(14):
        a = rng.uniform(0, TAU)
        start = c.size * rng.uniform(0.0, 0.2)
        L = c.size * rng.uniform(0.2, 0.3)
        t = rng.uniform(0.85, 1.15)
        c.leaf(m + math.cos(a) * start, m + math.sin(a) * start, a, L, L * 0.55, lin("#4F6B3F", t), lin("#7E9A63", t))
    for _ in range(roses):
        a = rng.uniform(0, TAU)
        r = c.size * rng.uniform(0.08, 0.3)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        c.disc(x, y, c.size * 0.075, lin("#D4A1A5", 1.05))
        c.disc(x, y, c.size * 0.04, lin("#B98287"))
    return c.image(name)


def lavender_picture(name, seed):
    rng = random.Random(seed)
    c = k.Canvas(128)
    s = c.size
    # (the canvas's y goes up, 0 at the card's base in the soil: stems up from the bottom, the flower spikes at the top.
    # It was painted the other way up, so the pots showed bare stems over flowers lying in the soil)
    for _ in range(12):
        x = rng.uniform(0.15, 0.85) * s
        c.stroke(x, s * 0.02, x + rng.uniform(-8, 8), s * 0.65, 2 * c.s, 1.2 * c.s, lin("#7E9068"))
        top = s * rng.uniform(0.7, 0.95)
        for i in range(8):
            y = top - i * s * 0.035
            c.oval(x + rng.uniform(-2, 2), y, s * 0.028, s * 0.02, lin("#A39AC1", rng.uniform(0.9, 1.15)))
    return c.image(name)


def bx(*a, **kw):
    """A softly rounded box, one bevel step (small furniture: rounded enough, a third the triangles)."""
    kw.setdefault("segments", 1)
    return k.box(*a, **kw)


def card(at, w, h, mat, turn, tilt=0.0):
    c, s = math.cos(turn), math.sin(turn)
    top = (at[0] + c * tilt * h, at[1] + s * tilt * h, at[2] + h)
    k.ribbon([at, top], [w, w], mat, side=(-s, c, 0))


def table():
    k.empty_scene()
    wood = k.material("wood_garden", WOOD, "wood")
    dark = k.material("wood_garden_dark", "#8C6542", "wood")
    for i in range(5):  # (the top: five planks, a hair apart)
        bx((1.8, 0.172, 0.05), wood, at=(0, -0.36 + i * 0.18, 0.74), bevel=0.012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bx((0.08, 0.08, 0.7), dark, at=(sx * 0.78, sy * 0.33, 0.36), bevel=0.012)
        bx((0.06, 0.66, 0.08), dark, at=(sx * 0.78, 0, 0.62), bevel=0.01)
    bx((1.5, 0.06, 0.08), dark, at=(0, 0, 0.18), bevel=0.01)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_table", opts, budget=1400)


def chair():
    k.empty_scene()
    wood = k.material("wood_garden", WOOD, "wood")
    dark = k.material("wood_garden_dark", "#8C6542", "wood")
    sage = k.material("cushion_sage_garden", "#9FAF8C", "cloth")
    for sx in (-1, 1):
        bx((0.05, 0.05, 0.44), dark, at=(sx * 0.2, -0.18, 0.22), bevel=0.01)  # (front legs)
        bx((0.05, 0.05, 0.92), dark, at=(sx * 0.2, 0.2, 0.46), rot=(math.radians(-6), 0, 0), bevel=0.01)  # (back legs, up into the back)
    for i in range(4):
        bx((0.46, 0.09, 0.03), wood, at=(0, -0.17 + i * 0.11, 0.45), bevel=0.008)
    for i in range(3):
        bx((0.4, 0.025, 0.07), wood, at=(0, 0.22 + i * 0.008, 0.62 + i * 0.12), rot=(math.radians(-6), 0, 0), bevel=0.008)
    bx((0.42, 0.4, 0.05), sage, at=(0, 0.0, 0.49), bevel=0.02)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_chair", opts, budget=1100)


def bench():
    k.empty_scene()
    wood = k.material("wood_garden", WOOD, "wood")
    dark = k.material("wood_garden_dark", "#8C6542", "wood")
    sage = k.material("cushion_sage_garden", "#9FAF8C", "cloth")
    W = 1.5
    for sx in (-1, 1):
        bx((0.06, 0.06, 0.62), dark, at=(sx * W / 2, -0.2, 0.31), bevel=0.01)
        bx((0.06, 0.06, 0.95), dark, at=(sx * W / 2, 0.22, 0.47), rot=(math.radians(-6), 0, 0), bevel=0.01)
        bx((0.08, 0.52, 0.05), wood, at=(sx * W / 2, 0.0, 0.64), bevel=0.012)  # (arms)
    for i in range(4):
        bx((W, 0.1, 0.035), wood, at=(0, -0.18 + i * 0.12, 0.44), bevel=0.008)
    for i in range(3):
        bx((W - 0.06, 0.03, 0.08), wood, at=(0, 0.24 + i * 0.008, 0.6 + i * 0.13), rot=(math.radians(-6), 0, 0), bevel=0.008)
    bx((W - 0.1, 0.42, 0.06), sage, at=(0, -0.01, 0.49), bevel=0.025)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_bench", opts, budget=1500)


def rose_trellis():
    k.empty_scene()
    rng = random.Random(41)
    wood = k.material("wood_trellis", "#EEE4D2")  # (painted cream, like the cottage's frames)
    roses = k.picture_material("leaves_own_trellis", spray_picture("trellis_rose_spray", 41, roses=6))
    W, H = 1.0, 2.2
    for sx in (-1, 1):
        bx((0.05, 0.05, H), wood, at=(sx * W / 2, 0, H / 2), bevel=0.008)
    for i in range(6):
        bx((W, 0.03, 0.03), wood, at=(0, 0, 0.3 + i * 0.36), bevel=0.006)
    for i in range(3):
        bx((0.03, 0.03, H - 0.2), wood, at=(-W / 4 + i * W / 4, 0, H / 2), bevel=0.006)
    # (the rose: sprays all over the front, thicker low down, some leaning out at the top)
    for _ in range(22):
        z = rng.uniform(0.1, H - 0.1) ** 1.0
        x = rng.uniform(-W / 2, W / 2)
        a = rng.uniform(-0.6, 0.6)
        card((x, -0.04 - rng.uniform(0, 0.06), z - 0.2), 0.42, 0.42, roses, a, tilt=rng.uniform(-0.2, 0.2))
    for _ in range(4):
        card((rng.uniform(-W / 2, W / 2), -0.05, H - 0.15), 0.4, 0.3, roses, rng.uniform(-0.5, 0.5), tilt=-0.6)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_rose_trellis", opts, budget=900)


def planter():
    k.empty_scene()
    rng = random.Random(43)
    clay = k.material("pot_clay_garden", "#B67D61")
    soil = k.material("soil_pot_garden", "#5E4634")
    lav = k.picture_material("petals_lavender_pot", lavender_picture("planter_lavender", 43))
    leaves = k.picture_material("leaves_own_planter", spray_picture("planter_trail", 44, roses=0))
    k.lathe([(0, 0), (0.2, 0), (0.27, 0.36), (0.31, 0.38), (0.31, 0.45), (0.27, 0.45)], clay, sides=18)
    k.cylinder(0.26, 0.02, soil, at=(0, 0, 0.42), sides=14)
    for q in range(3):
        a = q / 3 * TAU + 0.3
        card((0, 0, 0.42), 0.5, 0.55, lav, a)
    for q in range(5):  # (leaves trailing over the rim)
        a = q / 5 * TAU + rng.uniform(-0.2, 0.2)
        c, s = math.cos(a), math.sin(a)
        # (up from the soil, over the rim (0.31 out, 0.45 up), then hanging down outside it: never through the clay)
        k.ribbon([(c * 0.2, s * 0.2, 0.44), (c * 0.32, s * 0.32, 0.5), (c * 0.38, s * 0.38, 0.42), (c * 0.39, s * 0.39, 0.3)], [0.14, 0.2, 0.19, 0.15], leaves, side=(-s, c, 0))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_planter", opts, budget=300)


table()
chair()
bench()
rose_trellis()
planter()

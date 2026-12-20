"""More cosy furniture, for inside the cottage. A Model Script: see
docs/BLENDER.md. The same cream, soft gold and pastels as furniture.py, and
the same material names for the same colours (the game shares them). Makes:

  cosy_bookshelf   a cream bookshelf full of colourful books, a little plant on top
  coffee_table     an oval oak coffee table on gold legs, books and a teacup on it
  floor_lamp       a gold floor lamp with a pleated cream shade (it glows softly)
  round_rug        a round scalloped rug in rings of pastel colours
  pouf             a round pink pouf to sit on
  cosy_wardrobe    a cream wardrobe with an arched top, sage panels, gold handles
  nightstand       a bedside table with a drawer and a little lamp
  writing_desk     a writing desk with drawers, books and a pencil cup
  kitchen_counter  a kitchen counter: sage cupboards, a marble top, a sink and a gold tap
  cosy_stove       a retro cream stove with gold knobs and a pink kettle
  bathtub          a clawfoot bathtub with gold feet, a gold tap and bubbles

Build them:  tools\\blender\\make-model.ps1 furniture_home
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
V = k.Vector


def mats():
    # (the same names and colours as furniture.py)
    return {
        "cream": k.material("cream", "#F3E8D6", "painted"),
        "fabric": k.material("cream_fabric", "#EFE3CF", "cloth"),
        "gold": k.material("gold", "gold", "metal"),
        "pink": k.material("cushion_pink", "#F2B6C4", "cloth"),
        "sage": k.material("cushion_sage", "#AFCDA8", "cloth"),
        "lavender": k.material("cushion_lavender", "#C6B8EA", "cloth"),
        "oak": k.material("oak", "oak", "wood"),
        "white": k.material("soft_white", "#FBF8F3", "cloth"),
        "sage_paint": k.material("sage_paint", "#9FC3A4", "painted"),
        "marble": k.material("marble", "#F7F4EF", "ceramic"),
        "dark": k.material("glass_dark", "#3E4250", "glass", rough=0.2),
        "glow": k.material("lamp_glow", "#FFF3DA", "cloth", emit="#FFD9A0", emit_strength=0.35),
        "leaf": k.material("stem", "#4C9A3E", "leaves"),
        "pot": k.material("pot_clay", "#B5653F", "ceramic"),
        "vase": k.material("vase_blue", "#A9C6EC", "ceramic"),
    }


BOOKS = ["#E58C8A", "#F2C46D", "#8FC1A9", "#9DB7E5", "#C9A7E3", "#F4B6C2", "#E7DCC6", "#7FA6C9"]


def books(m, x0, x1, y, z, rng, depth=0.2, tall=(0.16, 0.24)):
    """A row of books standing on a shelf from x0 to x1, at height z."""
    x = x0
    while x < x1 - 0.03:
        w = rng.uniform(0.025, 0.045)
        h = rng.uniform(*tall)
        col = k.material("book_" + str(BOOKS.index(rng.choice(BOOKS))), rng.choice(BOOKS), "cloth")
        lean = rng.uniform(-0.06, 0.06) if rng.random() < 0.15 else 0.0
        k.box((w, depth * rng.uniform(0.85, 1.0), h), col, at=(x + w / 2, y, z + h / 2), rot=(0, lean, 0), bevel=0.004, segments=1)
        x += w + 0.004


def little_plant(m, at, size=1.0):
    x, y, z = at
    k.lathe([(0, z), (0.05 * size, z), (0.06 * size, z + 0.09 * size), (0, z + 0.09 * size)], m["pot"], at=(x, y, 0), sides=12)
    for n in range(6):
        a = n / 6 * 2 * math.pi
        k.ribbon([V((x, y, z + 0.08 * size)), V((x + math.cos(a) * 0.06 * size, y + math.sin(a) * 0.06 * size, z + 0.17 * size)), V((x + math.cos(a) * 0.1 * size, y + math.sin(a) * 0.1 * size, z + 0.15 * size))],
                 [0.0, 0.045 * size, 0.0], m["leaf"], side=(-math.sin(a), math.cos(a), 0))


def feet(m, w, d, h=0.07, r=0.028, inset=0.06):
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.cylinder(r, h, m["gold"], at=(sx * (w / 2 - inset), sy * (d / 2 - inset), h / 2), sides=10, radius_top=r * 0.8)


# --- the bookshelf -------------------------------------------------------------------------
k.empty_scene()
m = mats()
rng = random.Random(1)
W, D, H = 1.0, 0.34, 1.8
back = k.material("shelf_back", "#D9CFF0", "painted")
k.box((W, 0.02, H - 0.08), back, at=(0, D / 2 - 0.01, 0.08 + (H - 0.08) / 2))
for sx in (-1, 1):
    k.box((0.05, D, H), m["cream"], at=(sx * (W / 2 - 0.025), 0, H / 2), bevel=0.012, segments=2)
shelves = [0.08, 0.5, 0.92, 1.34, H - 0.03]
for z in shelves:
    k.box((W, D, 0.04), m["oak"] if z < H - 0.05 else m["cream"], at=(0, 0, z), bevel=0.01, segments=1)
k.box((W + 0.06, D + 0.04, 0.05), m["cream"], at=(0, 0, H + 0.01), bevel=0.015, segments=2)
for z in shelves[:3]:
    books(m, -W / 2 + 0.07, W / 2 - 0.07 - (0.2 if z == shelves[1] else 0), 0.0, z + 0.02, rng)
books(m, -W / 2 + 0.07, -0.05, 0.0, shelves[3] + 0.02, rng)
# (a few books lying flat, a little vase)
for n in range(3):
    k.box((0.22, 0.17, 0.035), k.material("book_" + str(n), BOOKS[n], "cloth"), at=(0.25, 0.0, shelves[3] + 0.04 + n * 0.036), rot=(0, 0, rng.uniform(-0.15, 0.15)), bevel=0.004, segments=1)
k.lathe([(0, shelves[1] + 0.02), (0.05, shelves[1] + 0.02), (0.065, shelves[1] + 0.1), (0.04, shelves[1] + 0.18), (0, shelves[1] + 0.18)], m["vase"], at=(W / 2 - 0.15, 0, 0), sides=14)
little_plant(m, (-0.3, 0.0, H + 0.035), 1.1)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cosy_bookshelf", opts, budget=4000)

# --- the coffee table ------------------------------------------------------------------
k.empty_scene()
m = mats()
H = 0.42
top = k.cylinder(0.5, 0.05, m["oak"], at=(0, 0, H - 0.025), sides=40, bevel=0.015)
top.scale = (1, 0.62, 1)
rim = k.torus(0.5, 0.014, m["cream"], at=(0, 0, H - 0.03), sides=40, ring_sides=6)
rim.scale = (1, 0.62, 1)
for sx in (-1, 1):
    for sy in (-1, 1):
        leg = [V((sx * 0.34, sy * 0.19, H - 0.04)), V((sx * 0.37, sy * 0.21, H * 0.5)), V((sx * 0.4, sy * 0.24, 0.03))]
        k.tube(leg, [0.022, 0.02, 0.016], m["gold"], sides=8)
        k.sphere(0.022, m["gold"], at=(sx * 0.4, sy * 0.24, 0.02), segments=8, rings=6)
for n, col in enumerate(("#9DB7E5", "#F4B6C2")):
    k.box((0.2, 0.14, 0.03), k.material("book_" + str(BOOKS.index(col)), col, "cloth"), at=(-0.2, 0.02, H + 0.015 + n * 0.031), rot=(0, 0, 0.2 * n), bevel=0.004, segments=1)
k.lathe([(0, H), (0.03, H), (0.045, H + 0.06), (0.042, H + 0.065), (0, H + 0.03)], m["white"], at=(0.18, -0.05, 0), sides=14)  # a teacup
k.torus(0.018, 0.005, m["white"], at=(0.225, -0.05, H + 0.035), rot=(math.pi / 2, 0, 0), sides=10, ring_sides=4)
k.lathe([(0, H), (0.065, H), (0.07, H + 0.006), (0, H + 0.006)], m["white"], at=(0.18, -0.05, 0), sides=16)  # its saucer
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("coffee_table", opts, budget=2500)

# --- the floor lamp ----------------------------------------------------------------------
k.empty_scene()
m = mats()
k.lathe([(0, 0), (0.17, 0), (0.18, 0.02), (0.12, 0.05), (0.03, 0.07), (0, 0.07)], m["gold"], sides=24)
k.cylinder(0.014, 1.35, m["gold"], at=(0, 0, 0.07 + 0.675), sides=8)
k.torus(0.025, 0.008, m["gold"], at=(0, 0, 0.7), sides=12, ring_sides=4)
shade = k.material("lampshade", "#FBF1DE", "cloth", two_sided=True, emit="#FFD9A0", emit_strength=0.25)
k.lathe([(0.26, 1.28), (0.24, 1.36), (0.2, 1.5), (0.16, 1.62)], shade, sides=36, wave=(18, 0.04))
k.sphere(0.06, m["glow"], at=(0, 0, 1.38), segments=10, rings=8)
k.torus(0.26, 0.008, m["gold"], at=(0, 0, 1.28), sides=36, ring_sides=4)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("floor_lamp", opts, budget=2000)

# --- the round rug ------------------------------------------------------------------------
k.empty_scene()
rings = [(0.92, "#F3E8D6", "rug_cream"), (0.78, "#F2B6C4", "cushion_pink"), (0.66, "#F3E8D6", "rug_cream"), (0.56, "#AFCDA8", "cushion_sage"), (0.4, "#F3E8D6", "rug_cream"), (0.3, "#C6B8EA", "cushion_lavender")]
for n, (r, hex_, name) in enumerate(rings):
    mat = k.material(name, hex_, "cloth")
    inner = rings[n + 1][0] if n + 1 < len(rings) else 0.0
    zt = 0.012 + n * 0.0008
    prof = [(r, zt), (inner, zt)] if inner > 0 else [(r, zt), (0, zt)]
    k.lathe(prof, mat, sides=48, wave=(16, 0.05) if n == 0 else None)
k.lathe([(0.0, 0.0), (0.92, 0.0), (0.96, 0.012), (0.92, 0.0125)], k.material("rug_cream", "#F3E8D6", "cloth"), sides=48, wave=(16, 0.05))  # its edge
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("round_rug", opts, budget=1500)

# --- the pouf -------------------------------------------------------------------------------
k.empty_scene()
m = mats()
k.cylinder(0.3, 0.36, m["pink"], at=(0, 0, 0.2), sides=28, bevel=0.1, segments=4)
k.torus(0.29, 0.016, m["gold"], at=(0, 0, 0.03), sides=28, ring_sides=5)
k.sphere(0.03, m["cream"], at=(0, 0, 0.385), segments=10, rings=6, squash=0.5)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("pouf", opts, budget=1500)

# --- the wardrobe -------------------------------------------------------------------------
k.empty_scene()
m = mats()
W, D, H = 1.1, 0.55, 1.75
feet(m, W, D)
k.box((W, D, H - 0.07), m["cream"], at=(0, 0, 0.07 + (H - 0.07) / 2), bevel=0.03, segments=2)
arch = k.cylinder(W / 2, D, m["cream"], at=(0, 0, H), rot=(math.pi / 2, 0, 0), sides=32, bevel=0.02)
arch.scale = (1, 0.38, 1)
for sx in (-1, 1):  # two doors with sage panels and gold handles
    k.box((W / 2 - 0.08, 0.02, H - 0.3), m["sage_paint"], at=(sx * W / 4, -D / 2 - 0.005, 0.07 + (H - 0.07) / 2 + 0.02), bevel=0.01, segments=1)
    k.box((W / 2 - 0.16, 0.02, H - 0.5), m["cream"], at=(sx * W / 4, -D / 2 - 0.012, 0.07 + (H - 0.07) / 2 + 0.02), bevel=0.008, segments=1)
    k.cylinder(0.012, 0.16, m["gold"], at=(sx * 0.05, -D / 2 - 0.04, 1.0), sides=8)
k.box((0.012, 0.03, H - 0.2), m["oak"], at=(0, -D / 2 - 0.006, 0.07 + (H - 0.07) / 2), segments=1)
k.sphere(0.045, m["gold"], at=(0, 0, H + W / 2 * 0.38 + 0.02), segments=10, rings=8)  # a little finial
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cosy_wardrobe", opts, budget=2500)

# --- the bedside table ---------------------------------------------------------------------
k.empty_scene()
m = mats()
W, D, H = 0.48, 0.4, 0.55
feet(m, W, D, h=0.06, r=0.022, inset=0.05)
k.box((W, D, H - 0.06), m["cream"], at=(0, 0, 0.06 + (H - 0.06) / 2), bevel=0.025, segments=2)
k.box((W + 0.04, D + 0.04, 0.035), m["oak"], at=(0, 0, H + 0.015), bevel=0.012, segments=2)
k.box((W - 0.07, 0.02, 0.15), m["sage_paint"], at=(0, -D / 2 - 0.005, H - 0.14), bevel=0.01, segments=1)
k.sphere(0.018, m["gold"], at=(0, -D / 2 - 0.025, H - 0.14), segments=8, rings=6)
# a little lamp
k.lathe([(0, H + 0.03), (0.06, H + 0.03), (0.065, H + 0.05), (0.02, H + 0.07), (0.015, H + 0.2), (0, H + 0.2)], m["gold"], at=(0.08, 0.04, 0), sides=14)
shade = k.material("lampshade", "#FBF1DE", "cloth", two_sided=True, emit="#FFD9A0", emit_strength=0.25)
k.lathe([(0.11, H + 0.18), (0.1, H + 0.22), (0.07, H + 0.3)], shade, at=(0.08, 0.04, 0), sides=24, wave=(12, 0.05))
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("nightstand", opts, budget=1500)

# --- the writing desk ----------------------------------------------------------------------
k.empty_scene()
m = mats()
rng = random.Random(7)
W, D, H = 1.15, 0.56, 0.76
k.box((W + 0.06, D + 0.04, 0.04), m["oak"], at=(0, 0, H - 0.02), bevel=0.012, segments=2)
k.box((0.4, D - 0.04, H - 0.1), m["cream"], at=(-W / 2 + 0.2, 0, (H - 0.04) / 2 + 0.02), bevel=0.02, segments=2)  # the drawers' side
for row in range(3):
    z = 0.15 + row * 0.2
    k.box((0.34, 0.02, 0.16), m["sage_paint"], at=(-W / 2 + 0.2, -D / 2 + 0.01, z), bevel=0.01, segments=1)
    k.sphere(0.016, m["gold"], at=(-W / 2 + 0.2, -D / 2 - 0.01, z), segments=8, rings=6)
for sy in (-1, 1):
    k.cylinder(0.022, H - 0.04, m["gold"], at=(W / 2 - 0.06, sy * (D / 2 - 0.06), (H - 0.04) / 2), sides=10, radius_top=0.026)
k.box((W - 0.5, 0.02, 0.08), m["cream"], at=(0.15, -D / 2 + 0.03, H - 0.08), bevel=0.008, segments=1)  # a thin drawer under the top
books(m, 0.2, 0.48, 0.12, H, rng, depth=0.16, tall=(0.14, 0.2))
k.lathe([(0, H), (0.035, H), (0.035, H + 0.1), (0, H + 0.1)], m["vase"], at=(-0.3, 0.1, 0), sides=12)  # a pencil cup
for n, col in enumerate(("#F2C46D", "#E58C8A", "#8FC1A9")):
    k.cylinder(0.006, 0.15, k.material("book_" + str(BOOKS.index(col)), col, "cloth"), at=(-0.3 + (n - 1) * 0.012, 0.1, H + 0.12), rot=(0.1 * (n - 1), 0.08, 0), sides=6)
k.box((0.28, 0.2, 0.01), m["white"], at=(-0.02, -0.06, H + 0.005), rot=(0, 0, 0.15), segments=1)  # paper
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("writing_desk", opts, budget=3000)

# --- the kitchen counter -------------------------------------------------------------------
k.empty_scene()
m = mats()
W, D, H = 1.4, 0.6, 0.9
k.box((W, D - 0.04, 0.08), m["oak"], at=(0, 0.02, 0.04), bevel=0.01, segments=1)  # the plinth
k.box((W, D, H - 0.12), m["cream"], at=(0, 0, 0.08 + (H - 0.12) / 2), bevel=0.02, segments=2)
for n in range(3):  # cupboard doors
    x = -W / 2 + W / 6 + n * W / 3
    k.box((W / 3 - 0.06, 0.02, H - 0.28), m["sage_paint"], at=(x, -D / 2 - 0.005, 0.1 + (H - 0.28) / 2 + 0.03), bevel=0.01, segments=1)
    k.sphere(0.018, m["gold"], at=(x + (0.12 if n < 2 else -0.12), -D / 2 - 0.03, 0.6), segments=8, rings=6)
k.box((W + 0.04, D + 0.04, 0.05), m["marble"], at=(0, 0, H - 0.015), bevel=0.012, segments=2)
# the sink and a gold tap
k.box((0.42, 0.34, 0.012), m["dark"], at=(0.3, 0.0, H + 0.011))
k.box((0.46, 0.38, 0.01), m["white"], at=(0.3, 0.0, H + 0.006), bevel=0.01, segments=1)
k.tube([V((0.3, 0.2, H + 0.01)), V((0.3, 0.2, H + 0.25)), V((0.3, 0.12, H + 0.3)), V((0.3, 0.05, H + 0.24))], [0.018, 0.018, 0.016, 0.014], m["gold"], sides=8)
for sx in (-1, 1):
    k.sphere(0.02, m["gold"], at=(0.3 + sx * 0.08, 0.2, H + 0.04), segments=8, rings=6)
# a jar of flowers and a cutting board
k.lathe([(0, H + 0.025), (0.05, H + 0.025), (0.055, H + 0.15), (0.04, H + 0.17), (0, H + 0.17)], k.material("jar_glass", "#DDEFF2", "glass", rough=0.1, alpha=0.7), at=(-0.45, 0.12, 0), sides=14)
for n in range(4):
    a = n / 4 * 2 * math.pi
    tip = V((-0.45 + math.cos(a) * 0.04, 0.12 + math.sin(a) * 0.04, H + 0.28))
    k.tube([V((-0.45, 0.12, H + 0.1)), tip], [0.005, 0.004], m["leaf"], sides=5)
    k.sphere(0.026, m["pink"] if n % 2 else m["lavender"], at=tuple(tip), segments=8, rings=6, squash=0.8)
k.box((0.3, 0.2, 0.025), m["oak"], at=(-0.12, 0.05, H + 0.037), rot=(0, 0, -0.2), bevel=0.01, segments=1)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("kitchen_counter", opts, budget=3500)

# --- the stove -------------------------------------------------------------------------------
k.empty_scene()
m = mats()
W, D, H = 0.72, 0.6, 0.88
feet(m, W, D, h=0.06, r=0.024, inset=0.06)
k.box((W, D, H - 0.06), m["cream"], at=(0, 0, 0.06 + (H - 0.06) / 2), bevel=0.04, segments=3)
k.box((W - 0.14, 0.02, 0.36), m["cream"], at=(0, -D / 2 - 0.004, 0.34), bevel=0.02, segments=2)  # the oven door
k.box((W - 0.26, 0.02, 0.18), m["dark"], at=(0, -D / 2 - 0.012, 0.36), bevel=0.02, segments=2)   # its window
k.cylinder(0.012, W - 0.22, m["gold"], at=(0, -D / 2 - 0.04, 0.55), rot=(0, math.pi / 2, 0), sides=8)  # the handle
for n in range(4):
    k.cylinder(0.025, 0.025, m["gold"], at=(-0.22 + n * 0.147, -D / 2 - 0.012, H - 0.1), rot=(math.pi / 2, 0, 0), sides=12)
burner = k.material("burner", "#4A4A52", "metal")
for bx, by in ((-0.17, -0.12), (0.17, 0.12), (-0.17, 0.12), (0.17, -0.12)):
    k.torus(0.08, 0.012, burner, at=(bx, by, H + 0.006), sides=20, ring_sides=4)
k.box((W + 0.02, 0.06, 0.14), m["cream"], at=(0, D / 2 - 0.02, H + 0.07), bevel=0.02, segments=2)  # the back
# a pink kettle
kettle = k.material("kettle_pink", "#F2A6B8", "ceramic")
k.lathe([(0, H), (0.09, H), (0.1, H + 0.06), (0.085, H + 0.13), (0.04, H + 0.16), (0, H + 0.165)], kettle, at=(-0.17, -0.12, 0), sides=18)
k.tube([V((-0.08, -0.12, H + 0.05)), V((-0.02, -0.12, H + 0.1)), V((0.0, -0.12, H + 0.13))], [0.016, 0.012, 0.01], kettle, sides=6)
k.torus(0.07, 0.01, m["gold"], at=(-0.17, -0.12, H + 0.17), rot=(math.pi / 2, 0, 0), sides=14, ring_sides=4)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cosy_stove", opts, budget=3000)

# --- the bathtub -------------------------------------------------------------------------------
k.empty_scene()
m = mats()
outer = k.lathe([(0, 0.14), (0.3, 0.14), (0.38, 0.24), (0.42, 0.46), (0.44, 0.58), (0.455, 0.6)], m["cream"], sides=36)
inner = k.lathe([(0.455, 0.6), (0.42, 0.6), (0.39, 0.5), (0.35, 0.3), (0, 0.27)], m["white"], sides=36)
rim = k.torus(0.44, 0.02, m["gold"], at=(0, 0, 0.6), sides=36, ring_sides=5)
water = k.lathe([(0.4, 0.5), (0, 0.5)], k.material("bath_water", "#BFE4F2", "glass", rough=0.1, alpha=0.85), sides=36)
for o in (outer, inner, rim, water):
    o.scale = (1.75, 1, 1)
for sx in (-1, 1):  # gold claw feet
    for sy in (-1, 1):
        k.sphere(0.05, m["gold"], at=(sx * 0.48, sy * 0.24, 0.06), segments=10, rings=8, scale=(1, 1, 1.4))
k.tube([V((0.72, 0, 0.5)), V((0.76, 0, 0.78)), V((0.68, 0, 0.84)), V((0.62, 0, 0.78))], [0.02, 0.02, 0.018, 0.016], m["gold"], sides=8)
rng = random.Random(5)
for n in range(16):  # bubbles
    a = rng.uniform(0, 2 * math.pi)
    r = rng.uniform(0, 0.32)
    k.sphere(rng.uniform(0.04, 0.08), m["white"], at=(math.cos(a) * r * 1.75, math.sin(a) * r, 0.53), segments=10, rings=6, squash=0.7)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("bathtub", opts, budget=4000)

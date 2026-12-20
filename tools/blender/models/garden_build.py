"""Garden building pieces for the benchmark garden (My Land redesign, Part 1
stage 7: docs/design/MY_LAND_PART1_PRD.md). A Model Script: see
docs/BLENDER.md. Makes:

  garden_pergola     a wooden dining pergola: four posts on stone footings,
                     beams and rafters, corner braces, a climbing rose over
                     the top and down two posts (about 3 m square, 2.7 tall)
  garden_stone_wall  a low retaining wall of rounded stones in rough
                     courses, flat cap stones on top (2 m long, 0.7 tall)

Warm natural wood, light warm stone (the same stone maker as rocks.py, read
from that file), the palette's dusty pink roses. Materials keep their own
colours (kit pieces aren't coloured by the island): leaves are "leaves_own_…".
Every material has a name of its own: the game shares a pack's materials by name.

Build them:  tools\\blender\\make-model.ps1 garden_build
"""

import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

_here = os.path.dirname(os.path.abspath(__file__))
_source = open(os.path.join(_here, "rocks.py"), encoding="utf-8").read()
_shared = _source.split("# --- the rocks ---")[0]
_rocks = {"__file__": os.path.join(_here, "rocks.py"), "__name__": "rocks_shared"}
exec(compile(_shared, "rocks.py (shared part)", "exec"), _rocks)
stone, materials, box_uv = _rocks["stone"], _rocks["materials"], _rocks["box_uv"]
opts = _rocks["opts"]
TAU = 2 * math.pi


def lin(hex_colour, light=1.0):
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(min(1.0, (c ** 2.2) * light) for c in (r, g, b))


def spray_picture(name, seed):
    """A spray of climbing-rose leaves with a few dusty pink roses."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    m = c.size / 2
    for _ in range(14):
        a = rng.uniform(0, TAU)
        start = c.size * rng.uniform(0.0, 0.2)
        L = c.size * rng.uniform(0.2, 0.3)
        t = rng.uniform(0.85, 1.15)
        c.leaf(m + math.cos(a) * start, m + math.sin(a) * start, a, L, L * 0.55, lin("#4F6B3F", t), lin("#7E9A63", t))
    for _ in range(5):
        a = rng.uniform(0, TAU)
        r = c.size * rng.uniform(0.08, 0.3)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        c.disc(x, y, c.size * 0.075, lin("#D4A1A5", 1.05))
        c.disc(x, y, c.size * 0.04, lin("#B98287"))
    return c.image(name)


def stone_uv():
    """The stone picture mapped from the side each face looks to most (as rocks.py does)."""
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("stone"):
            box_uv(o, 0.6)


def card(at, w, h, mat, turn, tilt=0.0):
    c, s = math.cos(turn), math.sin(turn)
    top = (at[0] + c * tilt * h, at[1] + s * tilt * h, at[2] + h)
    k.ribbon([at, top], [w, w], mat, side=(-s, c, 0))


def lying(at, size, mat, turn, lift=0.0):
    c, s = math.cos(turn), math.sin(turn)
    a = (at[0] - c * size / 2, at[1] - s * size / 2, at[2])
    b = (at[0] + c * size / 2, at[1] + s * size / 2, at[2] + lift)
    k.ribbon([a, b], [size, size], mat, side=(-s, c, 0))


def pergola():
    k.empty_scene()
    rng = random.Random(31)
    wood = k.material("wood_pergola", "#A77B52")
    st, _ = materials(31, base="#BDB6A8", light="#D9D2C3", dark="#9C9587")
    st.name = "stone_pergola"  # (names of their own: the game shares a pack's materials by name)
    roses = k.picture_material("leaves_own_pergola", spray_picture("pergola_rose_spray", 31))
    H = 2.3
    P = 1.35
    for sx in (-1, 1):
        for sy in (-1, 1):
            stone(rng, (sx * P, sy * P, 0.0), (0.2, 0.2, 0.12), st, n=10, segments=1)
            k.box((0.14, 0.14, H), wood, at=(sx * P, sy * P, H / 2 + 0.1), bevel=0.02)
            # (corner braces from the post up to the beam)
            k.box((0.06, 0.06, 0.62), wood, at=(sx * P - sx * 0.2, sy * P, H - 0.12), rot=(0, -sx * math.radians(45), 0), bevel=0.01)
    for sy in (-1, 1):
        k.box((3.4, 0.12, 0.2), wood, at=(0, sy * P, H + 0.2), bevel=0.02)
    for i in range(7):
        x = -1.5 + i * 0.5
        k.box((0.07, 3.4, 0.12), wood, at=(x, 0, H + 0.36), bevel=0.012)
    # (the climbing rose: over the top, more on one side, and down two posts)
    for _ in range(24):
        x = rng.uniform(-1.6, 1.2)
        y = rng.uniform(-1.6, 1.6)
        lying((x, y, H + 0.44 + rng.uniform(0, 0.05)), rng.uniform(0.6, 0.85), roses, rng.uniform(0, TAU), lift=rng.uniform(0.05, 0.15))
    for sx, sy in ((-1, -1), (-1, 1)):
        for j in range(4):
            z = 0.4 + j * 0.5
            for q in range(2):
                a = q * math.pi / 2 + rng.uniform(-0.3, 0.3) + j
                card((sx * P + math.cos(a) * 0.08, sy * P + math.sin(a) * 0.08, z), 0.46, 0.6, roses, a + math.pi / 2, tilt=0.05)
    stone_uv()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_pergola", opts, budget=2400)


def stone_wall():
    k.empty_scene()
    rng = random.Random(33)
    st, _ = materials(33, base="#BDB6A8", light="#D9D2C3", dark="#9C9587")
    st.name = "stone_garden_wall"
    L = 2.0
    # (rough courses of rounded stones, each course's joints offset)
    z = 0.0
    for course, tall in enumerate((0.22, 0.2, 0.17)):
        x = -L / 2
        first = True
        while x < L / 2 - 1e-3:
            # (every other course starts with a half stone; the last stone reaches the end: square ends, walls meet flush)
            w = rng.uniform(0.18, 0.26) if (first and course % 2) else rng.uniform(0.32, 0.5)
            first = False
            if L / 2 - x - w < 0.2:
                w = L / 2 - x
            stone(rng, (x + w / 2, rng.uniform(-0.015, 0.015), z - 0.02), (w / 2 + 0.05, 0.24, tall / 2 + 0.04), st, n=12, segments=1, turn=rng.uniform(-0.05, 0.05), angular=0.6)
            x += w
        z += tall
    # (flat cap stones along the top)
    x = -L / 2
    while x < L / 2 - 0.05:
        w = min(rng.uniform(0.45, 0.62), L / 2 - x)
        stone(rng, (x + w / 2, 0.0, z - 0.03), (w / 2 + 0.04, 0.27, 0.06), st, n=10, segments=1, top_flat=0.6, angular=0.5)
        x += w
    stone_uv()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("garden_stone_wall", opts, budget=1900)


pergola()
stone_wall()

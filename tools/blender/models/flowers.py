"""Flowers (game: the flowers in the grass, and Build's Flowers patch). A Model
Script: see docs/BLENDER.md. Makes several models, one a kind:

  flower_daisy        white petals round a yellow heart
  flower_tulip        a pink cup of petals on long leaves
  flower_tulip_yellow the same, yellow
  flower_lavender     a little clump of lavender spikes
  flower_hydrangea    a soft blue-lavender ball of florets on broad leaves

Light: they're scattered in their thousands (40 to 170 triangles each). The
game sizes them (js/world/nature.js), so here only their shape matters. They
nod in the wind in the game. Stems and leaves keep their own green (the
material is "stem", not "leaves", so the island's colours don't tint them).

Build them:  tools\\blender\\make-model.ps1 flowers
"""

import math
import os
import random
import sys

import bmesh
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def mats(petal_hex, petal_name):
    stem = k.material("stem", "#4C9A3E", "leaves", rough=0.75, two_sided=True)
    petal = k.material(petal_name, petal_hex, "cloth", rough=0.7, two_sided=True)
    return stem, petal


def stem_and_leaves(stem, tall, leaves, leaf_len=0.13, leaf_w=0.035, sides=4):
    """A thin stem up to `tall`, and `leaves` leaves from its foot, curving out."""
    k.cylinder(0.007, tall, stem, at=(0, 0, tall / 2), sides=sides)
    for n in range(leaves):
        a = n / leaves * 2 * math.pi + 0.4
        d = (math.cos(a), math.sin(a), 0)
        L = leaf_len
        k.ribbon(
            [(0, 0, 0.0), (d[0] * L * 0.2, d[1] * L * 0.2, L * 0.35), (d[0] * L * 0.45, d[1] * L * 0.45, L * 0.62), (d[0] * L * 0.75, d[1] * L * 0.75, L * 0.72), (d[0] * L, d[1] * L, L * 0.66)],
            [0.0, leaf_w * 0.8, leaf_w, leaf_w * 0.7, 0.0],
            stem,
            side=(-d[1], d[0], 0),
        )


# --- daisy ----------------------------------------------------------------
k.empty_scene()
stem, petal = mats("#FAF6EE", "petal_white")
heart = k.material("flower_heart", "#F2C94C", "cloth")
H = 0.28
stem_and_leaves(stem, H, 2)
for n in range(12):
    a = n / 12 * 2 * math.pi
    c, s = math.cos(a), math.sin(a)
    k.ribbon([(c * 0.012, s * 0.012, H + 0.006), (c * 0.035, s * 0.035, H + 0.014), (c * 0.062, s * 0.062, H + 0.014), (c * 0.084, s * 0.084, H + 0.006)],
             [0.01, 0.022, 0.022, 0.012], petal, side=(-s, c, 0))
k.sphere(0.021, heart, at=(0, 0, H + 0.012), segments=8, rings=4, squash=0.6)
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("flower_daisy", opts, budget=200)


# --- tulips ---------------------------------------------------------------
def tulip(name, petal_hex, petal_name):
    k.empty_scene()
    stem, petal = mats(petal_hex, petal_name)
    H = 0.3
    k.cylinder(0.007, H, stem, at=(0, 0, H / 2), sides=4)
    # two long leaves hugging the stem, curling out at the top
    for a in (0.3, 0.3 + math.pi):
        d = (math.cos(a), math.sin(a))
        k.ribbon([(0, 0, 0), (d[0] * 0.03, d[1] * 0.03, 0.07), (d[0] * 0.045, d[1] * 0.045, 0.15), (d[0] * 0.08, d[1] * 0.08, 0.2)],
                 [0.0, 0.045, 0.035, 0.0], stem, side=(-d[1], d[0], 0))
    # a cup: three petals outside, three inside between them
    for n in range(6):
        a = n / 6 * 2 * math.pi
        r = 1.0 if n % 2 == 0 else 0.82
        c, s = math.cos(a), math.sin(a)
        k.ribbon([(c * 0.006, s * 0.006, H - 0.005), (c * 0.03 * r, s * 0.03 * r, H + 0.02), (c * 0.035 * r, s * 0.035 * r, H + 0.05), (c * 0.026 * r, s * 0.026 * r, H + 0.08)],
                 [0.018, 0.044, 0.044, 0.022], petal, side=(-s, c, 0))
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=120)


tulip("flower_tulip", "#F08AA8", "petal_pink")
tulip("flower_tulip_yellow", "#F7CF4F", "petal_yellow")


# --- lavender -------------------------------------------------------------
k.empty_scene()
stem, petal = mats("#9C88D8", "petal_lavender")
grey = k.material("stem_grey", "#7FA27A", "leaves", rough=0.8, two_sided=True)
spike = [(0, -0.004), (0.013, 0.012), (0.009, 0.028), (0.013, 0.044), (0.008, 0.062), (0, 0.082)]
for n, (a, tilt, tall) in enumerate([(0.0, 0.05, 0.34), (1.6, 0.24, 0.3), (3.3, 0.26, 0.31), (4.9, 0.22, 0.28)]):
    # each stem leans out a little; its spike sits on its top
    top = (math.sin(tilt) * math.cos(a) * tall, math.sin(tilt) * math.sin(a) * tall, math.cos(tilt) * tall)
    k.ribbon([(0, 0, 0), (top[0] * 0.5, top[1] * 0.5, top[2] * 0.5), top], [0.008, 0.007, 0.005], stem, side=(-math.sin(a), math.cos(a), 0))
    turn = Vector(top).normalized().to_track_quat("Z", "Y").to_euler()
    k.lathe(spike, petal, at=top, sides=4, rot=tuple(turn), uv="around")
for n in range(4):
    a = n / 4 * 2 * math.pi + 0.7
    d = (math.cos(a), math.sin(a))
    k.ribbon([(0, 0, 0), (d[0] * 0.04, d[1] * 0.04, 0.06), (d[0] * 0.08, d[1] * 0.08, 0.08)], [0.0, 0.016, 0.0], grey, side=(-d[1], d[0], 0))
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("flower_lavender", opts, budget=220)


# --- hydrangea ------------------------------------------------------------
k.empty_scene()
stem, petal = mats("#A9B4EC", "petal_blue")
petal2 = k.material("petal_lilac", "#C3A8E6", "cloth", rough=0.7, two_sided=True)
H = 0.22
stem_and_leaves(stem, H, 3, leaf_len=0.14, leaf_w=0.075, sides=5)
# the head: a ball of florets, a little lumpy (the same lumps every build)
import bpy  # noqa: E402
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.075)
head = bpy.context.object
rng = random.Random(3)
for v in head.data.vertices:
    v.co *= 1 + rng.uniform(-0.12, 0.12)
    v.co.z *= 0.8
head.location = (0, 0, H + 0.05)
head.data.materials.append(petal)
head.data.materials.append(petal2)
for f in head.data.polygons:  # (florets in two colours, like a real one)
    f.material_index = 1 if rng.random() < 0.4 else 0
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("flower_hydrangea", opts, budget=400, smooth_angle=15)

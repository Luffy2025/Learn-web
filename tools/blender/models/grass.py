"""Grass tufts and a fern. A Model Script: see docs/BLENDER.md. Makes:

  grass_tuft      six soft curved blades (18 triangles, like the old code tuft:
                  there are thousands of them)
  grass_tuft_tall five taller blades with a seed head (about 20)
  fern            a fern: seven arching fronds with leaflets (forest floors)

Their material is "leaves", so the game gives them the island's colours
(green; autumn, snow) and makes them sway in the wind.

Build them:  tools\\blender\\make-model.ps1 grass
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
rng = random.Random(11)


def blade_picture():
    """A blade's picture: dark at its foot, light at its tip, darker edges, a
    lighter vein down the middle (painted dark: the game brightens leaf pictures)."""
    c = k.Canvas(64)
    size = c.size
    for y in range(size):
        t = y / (size - 1)
        foot, tip = (0.04, 0.11, 0.04), (0.15, 0.3, 0.09)
        row = [foot[i] + (tip[i] - foot[i]) * t ** 0.8 for i in range(3)]
        for x in range(size):
            e = abs(x / (size - 1) - 0.5) * 2  # (0 in the middle, 1 at the edges)
            shade = 1.0 - 0.3 * e * e + (0.12 if e < 0.08 else 0.0)
            c.img[y, x] = (row[0] * shade, row[1] * shade, row[2] * shade, 1.0)
    return c.image("grass_blade")


def grass_material():
    # (solid, not see-through: there are thousands of tufts)
    return k.picture_material("leaves", blade_picture(), cutout=False)


def blade(leaves, angle, lean, tall, width, bend=1.0, at=(0, 0)):
    """One blade: wide at its foot, pointed, bending over as it rises (3 triangles)."""
    c, s = math.cos(angle), math.sin(angle)
    out = lean * tall
    k.ribbon(
        [(at[0], at[1], 0), (at[0] + c * out * 0.35, at[1] + s * out * 0.35, tall * 0.55), (at[0] + c * out * bend, at[1] + s * out * bend, tall)],
        [width, width * 0.7, 0.0],
        leaves,
        side=(-s, c, 0),
    )


# --- a short tuft ---------------------------------------------------------
k.empty_scene()
leaves = grass_material()  # (the game colours it)
for n in range(6):
    a = n / 6 * 2 * math.pi + rng.uniform(-0.3, 0.3)
    blade(leaves, a, rng.uniform(0.25, 0.45), rng.uniform(0.16, 0.24), 0.035, at=(math.cos(a) * 0.015, math.sin(a) * 0.015))
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("grass_tuft", opts, budget=20)

# --- a taller tuft with a seed head ---------------------------------------
k.empty_scene()
leaves = grass_material()
for n in range(5):
    a = n / 5 * 2 * math.pi + rng.uniform(-0.3, 0.3)
    blade(leaves, a, rng.uniform(0.2, 0.4), rng.uniform(0.22, 0.32), 0.03, at=(math.cos(a) * 0.012, math.sin(a) * 0.012))
# (a thin stalk with a little oat-like head, the same colour)
k.ribbon([(0, 0, 0), (0.02, 0, 0.22), (0.04, 0, 0.34), (0.05, 0, 0.4)], [0.008, 0.006, 0.02, 0.0], leaves, side=(0, 1, 0))
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("grass_tuft_tall", opts, budget=24)

# --- a fern ---------------------------------------------------------------
k.empty_scene()
leaves = k.material("leaves", "#FFFFFF", "leaves", two_sided=True)
bm = bmesh.new()
uv_layer = bm.loops.layers.uv.new("UVMap")


def tri(a, b, c):
    f = bm.faces.new((bm.verts.new(a), bm.verts.new(b), bm.verts.new(c)))
    for loop, uv in zip(f.loops, ((0, 0), (1, 0), (0.5, 1))):
        loop[uv_layer].uv = uv


FRONDS = 7
STEPS = 9
for n in range(FRONDS):
    a = n / FRONDS * 2 * math.pi + rng.uniform(-0.15, 0.15)
    c, s = math.cos(a), math.sin(a)
    L = rng.uniform(0.42, 0.52)
    lift = rng.uniform(1.4, 1.8)
    # the spine arches up and out, then droops at the tip
    spine = [Vector((c * L * t, s * L * t, L * lift * (t - 0.9 * t * t) * 1.6 + 0.01)) for t in (i / STEPS for i in range(STEPS + 1))]
    side = Vector((-s, c, 0))
    for i in range(1, STEPS + 1):
        p0, p1 = spine[i - 1], spine[i]
        along = p1 - p0
        t = i / STEPS
        # (the spine itself: a thin strip)
        tri(p0 - side * 0.006, p1, p0 + side * 0.006)
        if i == STEPS:
            continue
        # a leaflet either side, longest a third of the way out, pointing forward and drooping a little
        w = 0.11 * math.sin(math.pi * min(1.0, t * 1.15)) + 0.015
        for sd in (side, -side):
            tip = p1 + sd * w + along * 0.6 + Vector((0, 0, -0.012))
            tri(p0 + along * 0.15, tip, p1 + along * 0.1)
me = bpy.data.meshes.new("fern")
bm.to_mesh(me)
bm.free()
o = bpy.data.objects.new("fern", me)
bpy.context.scene.collection.objects.link(o)
o.data.materials.append(leaves)
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("fern", opts, budget=260)

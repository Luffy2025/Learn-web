"""Fountain (game id: kit.fountain). A Model Script: see docs/BLENDER.md.

A cream stone garden fountain with gold accents: a round basin on a low
step (ribs round its side, a rolled rim), water with lily pads and a pink
flower, a shaped column with gold rings, a big scalloped bowl, a small top
bowl and a gold finial, with curtains of falling water from both bowls.

Same footprint as the code fountain in js/world/kits.js (about 2 m across,
so its collision circle of 0.98 still fits), about 1.45 m tall, standing on
its pivot (0, 0, 0).

Materials the game can find by name: "water" (still water) and
"waterfall" (the falling sheets), e.g. to make them shimmer.

Build it:  tools\\blender\\make-model.ps1 fountain
"""

import math
import os
import random
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
k.empty_scene()

stone = k.material("stone", "#EEE2CC", "stone")
gold = k.material("gold", "gold", "metal")
lily = k.material("lily_pad", "leaf", "leaves", rough=0.55)
petal = k.material("petal", "pink", "cloth", rough=0.7)
heart = k.material("flower_heart", "#F2C94C", "cloth")

LOBES = 10          # scallops round the big bowl (and where its water pours)
SCALLOP = (LOBES, 0.05)
TOP_LOBES = 8
TOP_SCALLOP = (TOP_LOBES, 0.07)
# where the streams land (their foot, pushed out by the scallop they pour from)
BASIN_LAND = (0.66 * (1 + SCALLOP[1]), 0.362)
BOWL_LAND = (0.245 * (1 + TOP_SCALLOP[1]), 1.077)

# The water. Each "fx" is an effect the game adds (js/world/waterfx.js):
#   pool: ripples spreading from where the water lands (ripple_r out from the
#         middle, ripple_n streams round it; 0 streams: bubbling up in the middle)
#   stream: water flowing down (v along it, u across it)
#   foam: churning white where a stream lands
#   droplets: splashes jumping up and falling back
def pool(name, ripple_r, ripple_n):
    return k.material(name, "water", "glass", rough=0.06, alpha=0.84, emit="#1D6F86", emit_strength=0.25,
                      fx={"fx": "pool", "ripple_r": ripple_r, "ripple_n": ripple_n})


water = pool("water", BASIN_LAND[0], LOBES)
water_bowl = pool("water_bowl", BOWL_LAND[0], TOP_LOBES)
water_top = pool("water_top", 0.0, 0)
fall = k.material("waterfall", "#D6F1F7", "glass", rough=0.05, alpha=0.72, two_sided=True, emit="#6BB9CD", emit_strength=0.3,
                  fx={"fx": "stream"})
foam = k.material("foam", "#FFFFFF", "glass", rough=0.4, alpha=0.7, two_sided=True, emit="#FFFFFF", emit_strength=0.15,
                  fx={"fx": "foam"})
drops = k.material("droplets", "#EAF8FC", "glass", rough=0.05, alpha=0.85, emit="#BFE6F0", emit_strength=0.4,
                   fx={"fx": "droplets"})

# --- the basin ------------------------------------------------------------
# the low step it stands on
k.lathe([(0, 0), (1.05, 0), (1.06, 0.04), (1.04, 0.065), (1.0, 0.07), (0, 0.07)], stone, sides=48)
# the basin: up the outside, over the rolled rim, down the inside to its floor
k.lathe(
    [
        (0, 0.07), (0.96, 0.07), (0.95, 0.1), (0.94, 0.3), (0.96, 0.33),
        (1.0, 0.36), (1.01, 0.39), (0.99, 0.42), (0.95, 0.435), (0.9, 0.425),
        (0.875, 0.39), (0.87, 0.2), (0, 0.2),
    ],
    stone,
    sides=48,
)
# ribs round the side, with a gold band low down
for n in range(12):
    a = (n + 0.5) / 12 * 2 * math.pi
    k.box((0.05, 0.09, 0.22), stone, at=(0.955 * math.cos(a), 0.955 * math.sin(a), 0.205), rot=(0, 0, a), bevel=0.012, segments=1)
k.torus(0.952, 0.012, gold, at=(0, 0, 0.1), sides=48, ring_sides=6)

# still water, a little under the rim
k.lathe([(0.88, 0.36), (0, 0.36)], water, sides=48, uv="flat")

# --- lily pads and a flower ------------------------------------------------
pads = [(0.78, 40, 0.11), (0.76, 160, 0.09), (0.79, 255, 0.12)]
for dist, deg, size in pads:
    a = math.radians(deg)
    x, y = dist * math.cos(a), dist * math.sin(a)
    notch = deg + 180  # the notch points at the middle
    k.lathe([(size, 0.362), (size, 0.372), (0, 0.372)], lily, at=(x, y, 0), sides=14, arc=(notch + 20, notch + 340))
# a pink water lily on the biggest pad
fx, fy = 0.79 * math.cos(math.radians(255)), 0.79 * math.sin(math.radians(255))
for n in range(7):
    a = n / 7 * 2 * math.pi
    k.sphere(0.024, petal, at=(fx + 0.025 * math.cos(a), fy + 0.025 * math.sin(a), 0.395),
             segments=8, rings=6, scale=(1.6, 0.8, 0.55), rot=(0, -0.55, a))
k.sphere(0.014, heart, at=(fx, fy, 0.405), segments=8, rings=6)

# --- the column -----------------------------------------------------------
k.lathe(
    [
        (0, 0.2), (0.2, 0.2), (0.2, 0.25), (0.16, 0.29), (0.13, 0.35), (0.15, 0.41),
        (0.18, 0.49), (0.16, 0.57), (0.11, 0.64), (0.085, 0.72), (0.085, 0.82),
        (0.11, 0.87), (0.12, 0.92), (0, 0.92),
    ],
    stone,
    sides=24,
)
k.torus(0.1, 0.013, gold, at=(0, 0, 0.66), sides=24, ring_sides=6)
k.torus(0.1, 0.013, gold, at=(0, 0, 0.86), sides=24, ring_sides=6)

# --- the big scalloped bowl -----------------------------------------------
k.lathe(
    [
        (0, 0.91), (0.1, 0.91), (0.2, 0.94), (0.31, 0.99), (0.41, 1.05),
        (0.46, 1.085), (0.45, 1.11), (0.42, 1.115), (0.39, 1.09), (0.25, 1.035), (0, 1.02),
    ],
    stone,
    sides=60,
    wave=SCALLOP,
)
k.torus(0.44, 0.01, gold, at=(0, 0, 1.075), sides=60, ring_sides=6)  # a thin gold line under the lip
k.lathe([(0.385, 1.075), (0, 1.075)], water_bowl, sides=60, wave=SCALLOP, uv="flat")

# --- the small top bowl and the finial ------------------------------------
k.lathe([(0, 1.02), (0.07, 1.02), (0.06, 1.1), (0.045, 1.2), (0.06, 1.235), (0.07, 1.25), (0, 1.25)], stone, sides=20)
k.lathe(
    [(0, 1.245), (0.05, 1.245), (0.12, 1.28), (0.165, 1.325), (0.16, 1.345), (0.14, 1.345), (0.12, 1.32), (0, 1.305)],
    stone,
    sides=32,
    wave=TOP_SCALLOP,
)
k.lathe([(0.135, 1.33), (0, 1.33)], water_top, sides=32, wave=TOP_SCALLOP, uv="flat")
k.sphere(0.04, gold, at=(0, 0, 1.385), segments=14, rings=10)
k.cylinder(0.022, 0.07, gold, at=(0, 0, 1.45), sides=10, radius_top=0.0)

# --- falling water --------------------------------------------------------
# a stream pouring from each scallop (so you can still see the column)
def streams(profile, lobes, amount, width_deg):
    for n in range(lobes):
        mid = n * 360 / lobes  # the lobes stick out at these angles
        k.lathe(profile, fall, sides=4, wave=(lobes, amount), arc=(mid - width_deg / 2, mid + width_deg / 2))


# from the big bowl's lip down into the basin
streams([(0.47, 1.09), (0.51, 1.04), (0.55, 0.92), (0.6, 0.74), (0.635, 0.56), (0.655, 0.43), (0.66, 0.362)], LOBES, SCALLOP[1], 13)
# from the top bowl down into the big bowl
streams([(0.17, 1.345), (0.195, 1.3), (0.22, 1.21), (0.24, 1.13), (0.245, 1.077)], TOP_LOBES, TOP_SCALLOP[1], 16)


# --- splashes where the streams land --------------------------------------
def landings(land, lobes):
    r, z = land
    for n in range(lobes):
        a = math.radians(n * 360 / lobes)
        yield r * math.cos(a), r * math.sin(a), z


rng = random.Random(7)  # (the same splashes every build)


def droplets(x, y, z, count, size):
    """Little droplets at a splash. Each one's u is its own timing and v how
    high it jumps (1 = a big splash); the game moves them (fx "droplets")."""
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    for _ in range(count):
        phase = rng.random()
        c = (x + rng.uniform(-0.02, 0.02), y + rng.uniform(-0.02, 0.02), z + 0.005)
        d = 0.009 * size * rng.uniform(0.8, 1.3)
        v = [bm.verts.new((c[0] + dx * d, c[1] + dy * d, c[2] + dz * d * 1.3))
             for dx, dy, dz in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
        for a, b, top in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
            f = bm.faces.new((v[a], v[b], v[top]))
            for loop in f.loops:
                loop[uv_layer].uv = (phase, size)
    me = bpy.data.meshes.new("droplets")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("droplets", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(drops)


for (x, y, z), big in [(p, True) for p in landings(BASIN_LAND, LOBES)] + [(p, False) for p in landings(BOWL_LAND, TOP_LOBES)]:
    s = 1.0 if big else 0.6
    # a little crown of foam (v: 0 at the water, 1 at its top edge)
    k.lathe([(0.03 * s, 0.0), (0.05 * s, 0.025 * s), (0.075 * s, 0.04 * s)], foam, at=(x, y, z - 0.004), sides=10)
    droplets(x, y, z, 7 if big else 4, s)
# and the top bowl bubbles up round the finial
droplets(0, 0, 1.335, 5, 0.5)

# feature decoration: 3,000-10,000 triangles (style guide, section 13)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("fountain", opts, budget=10000)

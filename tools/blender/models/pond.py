"""A garden pond's things (My Land redesign, Part 1 stage 6:
docs/design/MY_LAND_PART1_PRD.md). A Model Script: see docs/BLENDER.md. Makes:

  pond_lilies            a cluster of lily pads, lying on the water
  pond_lilies_flowering  lily pads with two water lilies (pink and white)
  pond_waterfall         a small natural rock waterfall: rounded stones, a lip
                         the water spills over, a sheet of falling water and
                         soft foam where it lands

The rocks are made with rocks.py's own stone maker (read from that file, run
here without building the rocks). Materials the game knows by name:
"leaves_own" (pads: their own painted green), "petals_lily" (flowers),
"water_fall" (the falling water: the game makes it flow) and "water_foam".

Build them:  tools\\blender\\make-model.ps1 pond
"""

import math
import os
import random
import sys

import bmesh
import bpy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

# (rocks.py's shared part: everything before its list of rocks)
_here = os.path.dirname(os.path.abspath(__file__))
_source = open(os.path.join(_here, "rocks.py"), encoding="utf-8").read()
_shared = _source.split("# --- the rocks ---")[0]
_rocks = {"__file__": os.path.join(_here, "rocks.py"), "__name__": "rocks_shared"}
exec(compile(_shared, "rocks.py (shared part)", "exec"), _rocks)
stone, materials, moss_cap, box_uv = _rocks["stone"], _rocks["materials"], _rocks["moss_cap"], _rocks["box_uv"]
opts = _rocks["opts"]
TAU = 2 * math.pi


def lin(hex_colour, light=1.0):
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(min(1.0, (c ** 2.2) * light) for c in (r, g, b))


# --- pictures ------------------------------------------------------------------------------

def pad_picture(name):
    """A lily pad seen from above: soft green, lighter in the middle, fine veins from the middle out."""
    c = k.Canvas(128)
    m = c.size / 2
    c.disc(m, m, m * 0.98, lin("#5F7F4C"))
    c.disc(m, m, m * 0.7, lin("#6B8B55"))
    c.disc(m, m, m * 0.35, lin("#789760"))
    for q in range(13):
        a = q / 13 * TAU
        c.stroke(m, m, m + math.cos(a) * m * 0.92, m + math.sin(a) * m * 0.92, 1.6 * c.s, 0.6 * c.s, lin("#86A36C"))
    return c.image(name)


def petal_picture(name, colour, tip):
    c = k.Canvas(64)
    s = c.size
    c.leaf(s / 2, s * 0.98, -math.pi / 2, s * 0.94, s * 0.62, lin(colour, 0.92), lin(tip, 1.05), vein=False)
    return c.image(name)


def streaks_picture(name, seed):
    """Falling water: soft white-blue streaks down a see-through sheet."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    s = c.size
    c.img[:] = (0.7, 0.86, 0.9, 0.7)
    for _ in range(60):
        x = rng.uniform(0.02, 0.98) * s
        y0 = rng.uniform(-0.2, 0.9) * s
        L = rng.uniform(0.15, 0.45) * s
        c.stroke(x, y0, x + rng.uniform(-2, 2), y0 + L, rng.uniform(2, 5) * c.s, rng.uniform(1, 3) * c.s, (0.97, 0.99, 1.0), soft=3.0)
    return c.image(name)


def foam_picture(name, seed):
    rng = random.Random(seed)
    c = k.Canvas(128)
    m = c.size / 2
    for _ in range(40):
        a = rng.uniform(0, TAU)
        r = m * 0.7 * math.sqrt(rng.random())
        c.disc(m + math.cos(a) * r, m + math.sin(a) * r * 0.7, rng.uniform(4, 10) * c.s, (0.95, 0.98, 1.0), soft=4.0)
    return c.image(name)


# --- building ------------------------------------------------------------------------------

def pad(at, radius, mat, turn, notch=0.5, segments=10):
    """A flat lily pad: a disc with its notch (a fan, mapped from above)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    cx, cy, cz = at
    middle = bm.verts.new((cx, cy, cz))
    rim = []
    for i in range(segments + 1):
        a = turn + notch / 2 + i / segments * (TAU - notch)
        rim.append((bm.verts.new((cx + math.cos(a) * radius, cy + math.sin(a) * radius, cz + 0.004)), a))
    for (v0, a0), (v1, a1) in zip(rim, rim[1:]):
        f = bm.faces.new([middle, v0, v1])
        for loop, (u, v) in zip(f.loops, [(0.5, 0.5), (0.5 + math.cos(a0 - turn) * 0.49, 0.5 + math.sin(a0 - turn) * 0.49), (0.5 + math.cos(a1 - turn) * 0.49, 0.5 + math.sin(a1 - turn) * 0.49)]):
            loop[uv].uv = (u, v)
    me = bpy.data.meshes.new("pad")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("pad", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def lily(at, size, outer, inner, centre):
    """A water lily: two rings of pointed petals opening up out of the water, a yellow middle."""
    x, y, z = at
    for ring, (mat, n, lean, length, turn) in enumerate(((outer, 7, 0.9, size, 0.0), (inner, 5, 0.45, size * 0.8, 0.45))):
        for q in range(n):
            a = q / n * TAU + turn
            c, s = math.cos(a), math.sin(a)
            foot = (x + c * size * 0.08, y + s * size * 0.08, z + 0.01 + ring * 0.01)
            tip = (foot[0] + c * length * math.sin(lean), foot[1] + s * length * math.sin(lean), foot[2] + length * math.cos(lean))
            k.ribbon([foot, tip], [size * 0.42, size * 0.42], mat, side=(-s, c, 0))
    k.cylinder(size * 0.14, size * 0.14, centre, at=(x, y, z + 0.03), sides=6)


def lilies(name, flowers):
    k.empty_scene()
    rng = random.Random(len(name))
    pads = k.picture_material("leaves_own", pad_picture("lily_pad"))
    n = 5 if flowers else 6
    spots = []
    while len(spots) < n:
        a = rng.uniform(0, TAU)
        r = 0.5 * math.sqrt(rng.random())
        size = rng.uniform(0.12, 0.22)
        p = (math.cos(a) * r, math.sin(a) * r)
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > (size + qs) * 0.85 for q, qs in spots):
            spots.append((p, size))
    for (p, size) in spots:
        pad((p[0], p[1], 0.0), size, pads, rng.uniform(0, TAU))
    if flowers:
        pink = k.picture_material("petals_lily", petal_picture("lily_petal_pink", "#E3AFC0", "#F3D6DF"))
        white = k.picture_material("petals_lily_white", petal_picture("lily_petal_white", "#EEE6DA", "#FFFFFF"))
        centre = k.material("petals_lily_middle", "#E3C45A")
        (p0, s0), (p1, s1) = spots[0], spots[2]
        lily((p0[0], p0[1], 0.0), 0.13, pink, pink, centre)
        lily((p1[0], p1[1], 0.0), 0.11, white, white, centre)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=220 if flowers else 90)


def waterfall():
    k.empty_scene()
    rng = random.Random(21)
    st, mo = materials(21, moss=True, base="#A8AAAE", light="#CDCECF")
    # (the stones: a big one behind, two either side, the lip the water spills over, small ones in front)
    stone(rng, (0.0, 0.42, 0.0), (0.72, 0.42, 0.62), st, n=18, segments=2, turn=0.1)
    left = stone(rng, (-0.66, 0.02, 0.0), (0.42, 0.44, 0.44), st, n=16, segments=2, turn=0.6)
    stone(rng, (0.64, 0.08, 0.0), (0.46, 0.42, 0.5), st, n=16, segments=2, turn=-0.4)
    stone(rng, (0.0, 0.1, 0.62), (0.42, 0.34, 0.16), st, n=14, segments=2, top_flat=0.5)
    stone(rng, (-0.5, -0.5, 0.0), (0.22, 0.2, 0.16), st, n=12, segments=2)
    stone(rng, (0.52, -0.46, 0.0), (0.26, 0.22, 0.18), st, n=12, segments=2)
    moss_cap(left, mo, rng, up=0.35, thick=0.04, patchy=0.3, freq=3.0)
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("stone"):
            box_uv(o, 0.9)
    # (the water: over the lip, falling, a little wider as it goes; foam where it lands)
    fall = k.picture_material("water_fall", streaks_picture("waterfall_streaks", 21))
    k.ribbon([(0.0, 0.22, 0.97), (0.0, -0.08, 0.95), (0.0, -0.2, 0.7), (0.0, -0.26, 0.38), (0.0, -0.3, 0.04)], [0.3, 0.32, 0.34, 0.37, 0.42], fall, side=(1, 0, 0))
    foam = k.picture_material("water_foam", foam_picture("waterfall_foam", 21))
    k.ribbon([(0.0, -0.05, 0.03), (0.0, -0.75, 0.03)], [0.8, 0.8], foam, side=(1, 0, 0))
    k.collide_parts(skip=("water", "fall", "foam", "mist"))  # (its stones (docs/COLLISION.md))
    k.collide_water()  # (its falling water: a wall at any height)
    k.finish("pond_waterfall", opts, budget=2400)


lilies("pond_lilies", False)
lilies("pond_lilies_flowering", True)
waterfall()

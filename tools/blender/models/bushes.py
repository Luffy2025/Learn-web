"""Bushes (game id: nature.bush), lush and painterly. A Model Script: see
docs/BLENDER.md. Makes:

  bush_leafy      a round bush, dense with clusters of painted leaves
  bush_leafy_wide a lower, wider one
  bush_hydrangea  a leafy bush with big fluffy flower heads
  bush_blossom    a leafy bush dotted with clusters of small five-petal flowers

Built like the leafy trees and pines: cards with painted pictures on them (the
leaves, the flowers: painted here), round a darker core that fills the gaps.
Materials: "leaves" and "leaves_shade" (the game gives them the island's
leaf colours), "blooms" (painted near-white: the game gives each bush one of
the island's flower colours: blue, lilac, pink, white…).

Build them:  tools\\blender\\make-model.ps1 bushes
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
SIZE = 256  # (bushes are small on screen: soft 256 pictures, light on phones)


# --- the pictures ------------------------------------------------------------
def paint_leaves(seed):
    """A cluster of pointed leaves spreading from the middle (dark: the game brightens it)."""
    rng = random.Random(seed)
    c = k.Canvas(SIZE)
    m = SIZE / 2
    n = 10
    for i in range(n):
        a = i / n * 2 * math.pi + rng.uniform(-0.25, 0.25)
        length = SIZE * rng.uniform(0.3, 0.44)
        width = length * rng.uniform(0.42, 0.55)
        tone = rng.uniform(0.8, 1.2)
        start = SIZE * 0.04
        c.leaf(m + math.cos(a) * start, m + math.sin(a) * start, a, length, width,
               (0.05 * tone, 0.13 * tone, 0.05 * tone), (0.13 * tone, 0.29 * tone, 0.09 * tone))
    return c.image("bush_leaves_%d" % seed)


def paint_hydrangea(seed):
    """A round head of little four-petal florets, near-white, lit from above."""
    rng = random.Random(seed)
    c = k.Canvas(SIZE)
    m, R = SIZE / 2, SIZE * 0.44
    spots = []
    while len(spots) < 46:
        x, y = rng.uniform(-R, R), rng.uniform(-R, R)
        if x * x + y * y < (R * 0.9) ** 2:
            spots.append((x, y))
    for x, y in sorted(spots, key=lambda p: -p[1]):  # (the lower ones last: in front)
        light = 0.98 - 0.28 * (0.5 - 0.5 * y / R) - 0.06 * rng.random()
        petal = (light, light, light)
        turn = rng.uniform(0, math.pi / 2)
        for q in range(4):
            a = turn + q * math.pi / 2
            c.disc(m + x + math.cos(a) * 7 * c.s * 2, m + y + math.sin(a) * 7 * c.s * 2, 7.5 * c.s * 2, petal)
        c.disc(m + x, m + y, 3 * c.s * 2, (light * 0.62,) * 3)
    return c.image("hydrangea_%d" % seed)


def paint_blossoms(seed):
    """A few small five-petal flowers, near-white, with darker hearts."""
    rng = random.Random(seed)
    c = k.Canvas(SIZE)
    m = SIZE / 2
    for _ in range(7):
        r = rng.uniform(0, SIZE * 0.3)
        a = rng.uniform(0, 2 * math.pi)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        size = SIZE * rng.uniform(0.07, 0.1)
        light = rng.uniform(0.86, 1.0)
        turn = rng.uniform(0, 2 * math.pi)
        for q in range(5):
            b = turn + q * 2 * math.pi / 5
            c.leaf(x, y, b, size * 1.35, size * 1.05, (light * 0.85,) * 3, (light,) * 3, vein=False)
        c.disc(x, y, size * 0.28, (0.62, 0.55, 0.4))
    return c.image("blossoms_%d" % seed)


# --- the bush ------------------------------------------------------------------
def bush(name, radius, tall, leaf_cards, seed, heads=0, blossoms=0, budget=400):
    k.empty_scene()
    rng = random.Random(seed)
    leaves = k.picture_material("leaves", paint_leaves(seed))
    shade = k.material("leaves_shade", "#FFFFFF", "leaves")  # (the dark middle: the game colours it)
    blooms = None
    if heads:
        blooms = k.picture_material("blooms", paint_hydrangea(seed))
    elif blossoms:
        blooms = k.picture_material("blooms", paint_blossoms(seed))

    centre = Vector((0, 0, tall * 0.48))
    squash = tall / (2 * radius) * 1.05

    # the dark core: a soft lumpy dome, mostly hidden, so no gaps show through
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=radius * 0.72)
    core = bpy.context.object
    for v in core.data.vertices:
        v.co *= 1 + rng.uniform(-0.08, 0.08)
        v.co.z = max(v.co.z * squash, -centre.z + 0.02)
    core.location = centre
    core.data.materials.append(shade)

    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")

    def card(p, normal, half, spin):
        n = normal.normalized()
        t1 = n.cross(Vector((0.3, 0.2, 0.93)) if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
        t1 = t1 * math.cos(spin) + n.cross(t1) * math.sin(spin)
        t2 = n.cross(t1)
        corners = [p - t1 * half - t2 * half, p + t1 * half - t2 * half, p + t1 * half + t2 * half, p - t1 * half + t2 * half]
        f = bm.faces.new([bm.verts.new(c) for c in corners])
        for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop[uv].uv = st

    def on_dome(lowest=-0.35):
        while True:
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
            if d.z > lowest:
                return d

    # leaf clusters all over the dome, facing out (and a bit up, to catch the light)
    for _ in range(leaf_cards):
        d = on_dome()
        r = radius * rng.uniform(0.78, 1.0)
        p = centre + Vector((d.x * r, d.y * r, d.z * r * squash))
        card(p, d + Vector((0, 0, 0.5)), radius * rng.uniform(0.27, 0.36), rng.uniform(0, 2 * math.pi))
    if blooms:
        bm_leaves = bm
        bm2 = bmesh.new()
        uv2 = bm2.loops.layers.uv.new("UVMap")

        def bloom_card(p, normal, half, spin):
            n = normal.normalized()
            t1 = n.cross(Vector((0.3, 0.2, 0.93)) if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
            t1 = t1 * math.cos(spin) + n.cross(t1) * math.sin(spin)
            t2 = n.cross(t1)
            corners = [p - t1 * half - t2 * half, p + t1 * half - t2 * half, p + t1 * half + t2 * half, p - t1 * half + t2 * half]
            f = bm2.faces.new([bm2.verts.new(c) for c in corners])
            for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
                loop[uv2].uv = st

        if heads:
            # big round heads standing out of the leaves: each is crossed cards, round from any side
            for _ in range(heads):
                d = on_dome(lowest=0.05)
                p = centre + Vector((d.x * radius * 1.1, d.y * radius * 1.1, d.z * radius * squash * 1.12))
                half = radius * rng.uniform(0.3, 0.38)
                up = Vector((0, 0, 1))
                for q in range(3):
                    a = q * math.pi / 3 + rng.uniform(0, 0.4)
                    bloom_card(p, Vector((math.cos(a), math.sin(a), 0)), half, 0.0)
                bloom_card(p + Vector((0, 0, half * 0.25)), up + d * 0.3, half * 0.95, rng.uniform(0, 6))
        else:
            # clusters of small flowers dotted over the outside
            for _ in range(blossoms):
                d = on_dome(lowest=0.0)
                p = centre + Vector((d.x * radius * 1.14, d.y * radius * 1.14, d.z * radius * squash * 1.14))
                bloom_card(p, d + Vector((0, 0, 0.4)), radius * rng.uniform(0.26, 0.32), rng.uniform(0, 6))
        me2 = bpy.data.meshes.new("blooms")
        bm2.to_mesh(me2)
        bm2.free()
        o2 = bpy.data.objects.new("blooms", me2)
        bpy.context.scene.collection.objects.link(o2)
        o2.data.materials.append(blooms)
    me = bpy.data.meshes.new("leaves")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("leaves", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(leaves)
    k.collide_trunk(part="lea", low=0.15, margin=0.03)  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=80)


bush("bush_leafy", radius=0.5, tall=0.8, leaf_cards=95, seed=1)
bush("bush_leafy_wide", radius=0.62, tall=0.7, leaf_cards=110, seed=2)
bush("bush_hydrangea", radius=0.52, tall=0.82, leaf_cards=80, seed=3, heads=12)
bush("bush_blossom", radius=0.5, tall=0.8, leaf_cards=80, seed=4, blossoms=30)

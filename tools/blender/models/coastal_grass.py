"""Coastal grass (Lantern Cove, section 04: docs/design/lantern-cove/section-04/brief.md, picture
04C-coast.png). A Model Script: see docs/BLENDER.md. Makes:

  reeds_dune   a clump of beach grass about 0.5 m tall: thirty-odd long arching blades leaning
               out from the middle, olive at the root fading to straw at the tips, a few
               feathery seed heads

Its colours are its own (materials named "…_own": the game doesn't recolour them): olive
#8E9B5E low down, straw #CDBF86 at the tips. Put by name only (nature.reeds@reeds_dune).

Build it:  tools\\blender\\make-model.ps1 coastal_grass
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


def mesh_of(bm, name, mat):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)


def dune(name, seed, blades, budget):
    k.empty_scene()
    rng = random.Random(seed)
    root = k.material("leaves_own_root", "#8E9B5E", "leaves", rough=0.95, two_sided=True)
    tip = k.material("leaves_own", "#CDBF86", "leaves", rough=0.95, two_sided=True)
    low, high = bmesh.new(), bmesh.new()
    segs = 4
    for b in range(blades):
        a = rng.uniform(0, 2 * math.pi)
        lean = rng.uniform(0.25, 0.75)  # (how far out it leans)
        tall = rng.uniform(0.38, 0.55)
        w0 = rng.uniform(0.018, 0.026)
        start = Vector((math.cos(a), math.sin(a), 0)) * rng.uniform(0.0, 0.05)
        out = Vector((math.cos(a), math.sin(a), 0))
        side = Vector((-math.sin(a), math.cos(a), 0))
        pts = []
        for i in range(segs + 1):
            t = i / segs
            # (up, then arching out and a little down at the tip)
            pts.append(start + out * (lean * tall * t * t) + Vector((0, 0, tall * (t - 0.35 * lean * t * t))))
        for i in range(segs):
            t0, t1 = i / segs, (i + 1) / segs
            wa, wb = w0 * (1 - t0) + 0.002, w0 * (1 - t1) + 0.002
            bm = low if i < 2 else high
            v = [bm.verts.new(pts[i] - side * wa), bm.verts.new(pts[i] + side * wa), bm.verts.new(pts[i + 1] + side * wb), bm.verts.new(pts[i + 1] - side * wb)]
            bm.faces.new(v)
        # (a few feathery seed heads: a thin card at the top of the straighter blades)
        if lean < 0.4 and rng.random() < 0.5:
            p = pts[-1]
            head = 0.09
            v = [high.verts.new(p - side * 0.012), high.verts.new(p + side * 0.012), high.verts.new(p + side * 0.008 + Vector((0, 0, head))), high.verts.new(p - side * 0.008 + Vector((0, 0, head)))]
            high.faces.new(v)
    mesh_of(low, "root", root)
    mesh_of(high, "tips", tip)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=80)


dune("reeds_dune", seed=83, blades=34, budget=320)

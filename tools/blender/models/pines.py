"""Pine trees (game id: nature.pine). A Model Script: see docs/BLENDER.md. Makes:

  pine_tall   a tall slim pine
  pine_full   a shorter, fuller pine
  pine_lite   a light pine for phones (fewer cards, a smaller picture)

Built like the leafy trees: the branches are little cards with a picture of a
spray of needles on them (soft and painted, like the leafy trees' leaves),
in whorls round the trunk, drooping, shorter towards the top. The picture is
painted here, so the model can be rebuilt exactly. Its material is "leaves",
so the game greys the picture and colours it (the island's pine green;
autumn, snow…) and the branches sway a little.

Build them:  tools\\blender\\make-model.ps1 pines
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


# --- the needles' picture ---------------------------------------------------
def paint_needles(name, size, seed):
    """A spray of needles along a twig (the twig runs left to right through the
    middle), on a see-through background. Soft painted strokes."""
    rng = random.Random(seed)
    img = np.zeros((size, size, 4), np.float32)
    s = size / 512

    def stroke(x0, y0, x1, y1, w0, w1, colour):
        # a tapered stroke from (x0, y0) to (x1, y1), soft at its edge, painted over what's there
        pad = max(w0, w1) + 3
        lo_x, hi_x = int(max(0, min(x0, x1) - pad)), int(min(size, max(x0, x1) + pad + 1))
        lo_y, hi_y = int(max(0, min(y0, y1) - pad)), int(min(size, max(y0, y1) + pad + 1))
        if lo_x >= hi_x or lo_y >= hi_y:
            return
        yy, xx = np.mgrid[lo_y:hi_y, lo_x:hi_x].astype(np.float32) + 0.5
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
        d = np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy))
        r = (w0 + (w1 - w0) * t) / 2
        a = np.clip((r - d) / (1.4 * s) + 0.5, 0, 1)[..., None]
        patch = img[lo_y:hi_y, lo_x:hi_x]
        c = np.array([*colour, 1.0], np.float32)
        patch[:] = patch * (1 - a) + c * a

    # (dark: the game brightens leaf pictures a lot before colouring them, so these keep
    # their light and dark needles there)
    greens = [(0.06, 0.16, 0.07), (0.09, 0.21, 0.09), (0.13, 0.28, 0.12), (0.17, 0.34, 0.15)]
    mid = size / 2

    def spray(x0, y0, angle, length, needle, density):
        """A twig from (x0, y0) at `angle`, needles both sides angled towards its tip:
        long near the base, short at the tip; darker underneath, lighter on top."""
        ca, sa = math.cos(angle), math.sin(angle)
        for layer in range(2):
            steps = int(density * (1 if layer == 0 else 0.75))
            for i in range(steps):
                t = 0.03 + 0.94 * (i + rng.random() * 0.7) / steps
                x, y = x0 + ca * length * t, y0 + sa * length * t
                for side in (-1, 1):
                    L = needle * rng.uniform(0.75, 1.0) * (1 - 0.55 * t) * (0.8 if layer else 1)
                    off = math.radians(rng.uniform(30, 58)) * side
                    ex, ey = x + math.cos(angle + off) * L, y + math.sin(angle + off) * L
                    colour = greens[rng.randrange(0, 2) if layer == 0 else rng.randrange(2, 4)]
                    stroke(x, y, ex, ey, 7 * s, 1.5 * s, colour)
        stroke(x0, y0, x0 + ca * length * 0.97, y0 + sa * length * 0.97, 6 * s, 2 * s, (0.16, 0.12, 0.07))

    # a fan of three sprays from the left edge: the picture is full, like the leafy trees' leaf clusters
    spray(size * 0.18, mid - 4 * s, math.radians(28), size * 0.62, size * 0.2, 22)
    spray(size * 0.18, mid + 4 * s, math.radians(-28), size * 0.62, size * 0.2, 22)
    spray(size * 0.01, mid, 0.0, size * 0.97, size * 0.24, 34)
    image = bpy.data.images.new(name, size, size, alpha=True)
    image.pixels.foreach_set(img.ravel())
    image.pack()
    return image


def needles_material(image):
    m = bpy.data.materials.new("leaves")
    m.use_nodes = True
    m.use_backface_culling = False  # (cards: seen from both sides)
    m.surface_render_method = "BLENDED"
    nodes = m.node_tree.nodes
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    m.node_tree.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    m.node_tree.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = 0.8
    return m


# --- the tree -----------------------------------------------------------------
def pine(name, tall, wide, tiers, per_tier, cards, picture, seed, budget):
    k.empty_scene()
    rng = random.Random(seed)
    bark = k.material("bark", "#7E5236", "wood")
    needles = needles_material(paint_needles(name + "_needles", picture, seed))
    # (the trunk: thick at its foot, thin and hidden inside the crown at the top)
    k.lathe([(0, 0), (wide * 0.065, 0), (wide * 0.045, tall * 0.08), (wide * 0.02, tall * 0.6), (0, tall * 0.8)], bark, sides=7)

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    def card(base, d, side, length, width, droop):
        """A card along direction d from base, bending down along its length (3 rows: 4 triangles)."""
        rows = []
        for i, f in enumerate((0.0, 0.5, 1.0)):
            p = base + d * length * f + Vector((0, 0, -droop * f * f))
            rows.append((bm.verts.new(p - side * width / 2), bm.verts.new(p + side * width / 2), f))
        for (a0, a1, f0), (b0, b1, f1) in zip(rows, rows[1:]):
            face = bm.faces.new((a0, b0, b1, a1))
            for loop, uv in zip(face.loops, ((f0, 0), (f1, 0), (f1, 1), (f0, 1))):
                loop[uv_layer].uv = uv

    golden = math.pi * (3 - math.sqrt(5))
    z0 = tall * 0.2
    for i in range(tiers):
        t = i / (tiers - 1)
        z = z0 + (tall * 0.9 - z0) * t
        reach = wide * ((1 - t) ** 0.85 * 0.82 + 0.22)
        for j in range(per_tier):
            a = j / per_tier * 2 * math.pi + i * golden + rng.uniform(-0.2, 0.2)
            out = Vector((math.cos(a), math.sin(a), 0))
            up = 0.3 - 0.25 * (1 - t)  # (low branches level, high ones a little up)
            d = (out + Vector((0, 0, up))).normalized()
            across = Vector((-math.sin(a), math.cos(a), 0))
            base = Vector((0, 0, z)) + out * wide * 0.03
            droop = reach * (0.1 + 0.14 * (1 - t))
            # cards along the branch: one flat-ish, one rolled up (volume from the side), one at its tip
            for n in range(cards):
                roll = (0.15, -0.6, 0.35)[n % 3] + rng.uniform(-0.15, 0.15)
                side = (across * math.cos(roll) + Vector((0, 0, 1)).cross(across).cross(across) * -math.sin(roll)).normalized()
                start = (0.0, 0.1, 0.45)[n % 3] * reach
                length = (0.75, 0.85, 0.6)[n % 3] * reach
                card(base + d * start, d, side, length, length * 1.05, droop * (0.6 + 0.4 * (n % 3 == 2)))
    # the top: a few crossed cards pointing up
    for n in range(3):
        a = n / 3 * math.pi
        side = Vector((math.cos(a), math.sin(a), 0))
        card(Vector((0, 0, tall * 0.74)), Vector((0.02, 0, 1)).normalized(), side, tall * 0.28, tall * 0.18, 0.0)
    me = bpy.data.meshes.new("branches")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("branches", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(needles)
    k.finish(name, opts, budget=budget, smooth_angle=60)


pine("pine_tall", tall=2.4, wide=1.0, tiers=11, per_tier=7, cards=3, picture=512, seed=1, budget=1100)
pine("pine_full", tall=2.0, wide=1.25, tiers=10, per_tier=8, cards=3, picture=512, seed=2, budget=1100)
pine("pine_lite", tall=2.3, wide=1.05, tiers=7, per_tier=6, cards=2, picture=256, seed=3, budget=400)

"""Storybook trees (Lantern Cove, section 04: docs/design/lantern-cove/section-04/brief.md,
its pictures 04A-tree.png and 04B-glade.png). A Model Script: see docs/BLENDER.md. Makes:

  tree_story_spread   a spreading broadleaf, wider than tall: a thick trunk widening into
                      roots, forking into heavy curving limbs (one low and spreading),
                      a crown of separate rounded leaf clumps with gaps between them
  tree_story_round    an everyday woodland broadleaf: a trunk forking into a few limbs,
                      a broad rounded crown of clumps
  tree_story_tall     a taller, oval woodland broadleaf
  tree_story_lean     a woodland broadleaf leaning to one side, its crown lopsided
  pine_story          a soft tiered pine: rounded scalloped tiers, no spiky needles
  …_lite              lighter copies for phones

What's new, against trees.py and garden_trees.py (whose way of growing these share, read
from trees.py), following docs/ASSET_GUIDELINES.md (section 3): each branch end has a clump of
big painted lobed-leaf cards, a full shell with some inside, no solid core; the cards are lit
as if they were the clump's rounded surface (soft normals, set by finish_soft() after the
parts are joined) and shaded smoothly from forest green underneath to the full green on top
(a vertex colour the game multiplies by the island's tree green). So each clump reads as one
soft rounded mass, like the pictures.

Build them:  tools\\blender\\make-model.ps1 storybook_trees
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

# (trees.py's shared part: everything before its list of trees, run here without building them)
_here = os.path.dirname(os.path.abspath(__file__))
_source = open(os.path.join(_here, "trees.py"), encoding="utf-8").read()
_shared = _source.split("# --- the trees ---")[0]
_trees = {"__file__": os.path.join(_here, "trees.py"), "__name__": "trees_shared"}
exec(compile(_shared, "trees.py (shared part)", "exec"), _trees)
Tree, Cards, _oak_leaf, _tones = _trees["Tree"], _trees["Cards"], _trees["_oak_leaf"], _trees["_tones"]
opts = _trees["opts"]
UP = Vector((0, 0, 1))


def paint_story(name, size, seed, dark=(0.07, 0.14, 0.05), light=(0.13, 0.25, 0.08)):
    """Big soft lobed leaves (rounded lobes, like the pictures'), overlapping into a cushion:
    painted dark and soft (the game brightens and colours them), little difference between
    leaves, so a clump reads as one soft mass with a gentle leafy edge."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    for layer in range(3):
        for i in range(7 if layer < 2 else 5):
            a = rng.uniform(0, 2 * math.pi)
            start = size * rng.uniform(0.0, 0.14)
            L = size * rng.uniform(0.3, 0.38) * (1.0 - 0.12 * layer)
            base, tip = _tones(rng, dark, light)
            lift = 1.0 + 0.14 * layer  # (the top layers a little lighter)
            base, tip = tuple(x * lift for x in base), tuple(x * lift for x in tip)
            _oak_leaf(c, m + math.cos(a) * start, m + math.sin(a) * start, a, L, base, tip)
    return c.image(name)


def cushions(tree, top, radius, per, card=0.6, squash=0.62, lite=False):
    """The leaves: a clump at each branch end, all cards of one picture (docs/ASSET_GUIDELINES.md, section 3): a
    shell of cards round a rounded clump (more on top, fewer underneath, some inside so it's full, no solid core),
    each facing out. Returns the clumps [(centre, radius, squash)]: finish_soft() lights each card as if it were
    the clump's rounded surface (soft normals) and shades it light on top, forest green underneath."""
    rng = tree.rng
    if lite:
        per = max(8, round(per * 0.55))
        card *= 1.2
    clumps = []
    for p, d, w in tree.tips:
        r = radius * w * rng.uniform(0.85, 1.15)
        c = p + d * r * 0.2 + UP * r * 0.3
        clumps.append((c, r, squash))
        for _ in range(max(6, round(per * w))):
            while True:
                q = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
                if q.z > -0.55 or rng.random() < 0.25:
                    break
            at = c + Vector((q.x, q.y, q.z * squash)) * r * rng.uniform(0.45, 0.95)
            n = q + Vector((rng.gauss(0, 0.15), rng.gauss(0, 0.15), rng.gauss(0, 0.15)))
            top.card(at, n, r * card * rng.uniform(0.85, 1.15), spin=rng.uniform(0, 2 * math.pi))
    return clumps


def finish_soft(name, clumps, budget, smooth_angle=60):
    """k.finish(), with the leaves' soft normals and shading set after the parts are joined (the kit's tidying
    would undo them): each leaf corner's normal points out from its clump's middle (a dome: never straight down),
    and a colour from forest-green dark at the clump's bottom to full at its top (the game multiplies the tree's
    green by it)."""
    k._apply_all()
    o = k._join(name)
    k._tidy(o, smooth_angle)
    me = o.data
    leaf_mats = {i for i, m in enumerate(me.materials) if m and m.name.startswith("leaves")}
    leafv = set()
    for poly in me.polygons:
        if poly.material_index in leaf_mats:
            leafv.update(poly.vertices)
    normals, shade = [], []
    for v in me.vertices:
        if v.index in leafv:
            p = v.co
            c, r, sq = min(clumps, key=lambda cl: Vector(((p.x - cl[0].x), (p.y - cl[0].y), (p.z - cl[0].z) / cl[2])).length / cl[1])
            dv = Vector((p.x - c.x, p.y - c.y, (p.z - c.z) / sq))
            n = dv.normalized() if dv.length > 1e-6 else UP.copy()
            n.z = max(n.z, -0.3)
            normals.append((n + UP * 0.3).normalized())
            t = max(0.0, min(1.0, dv.z / r * 0.6 + 0.55))
            shade.append(0.6 + 0.4 * t)
        else:
            normals.append(v.normal.copy())
            shade.append(1.0)
    me.normals_split_custom_set_from_vertices(normals)
    col = me.color_attributes.new("Col", "BYTE_COLOR", "POINT")
    for i, sv in enumerate(shade):
        col.data[i].color = (sv, sv, sv, 1.0)
    me.color_attributes.active_color = col
    try:
        me.color_attributes.render_color_index = me.color_attributes.active_color_index
    except Exception:
        pass
    size = k._pivot_bottom_middle(o)
    tris = k.triangles(o)
    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    k.export_selection(o)
    common = dict(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_materials="EXPORT", export_extras=True, export_normals=True)
    try:
        bpy.ops.export_scene.gltf(**common, export_vertex_color="ACTIVE")
    except TypeError:
        bpy.ops.export_scene.gltf(**common, export_colors=True)
    mats = [sl.material.name for sl in o.material_slots if sl.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        k.preview(o, name, os.path.abspath(opts.preview), size)


def bark_of(name, seed, lite):
    return k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#815C42", "#57402E", "#A88264", seed=seed, style="ridged", moss=0.25), cutout=False, rough=0.92, two_sided=False)


def leaf_sets(name, seed, lite):
    size = 256 if lite else 512
    return Cards("leaves", k.picture_material("leaves", paint_story(name + "_leaves", size, seed)))


def spread(name, seed, lite, budget):
    """The picture A tree: about 7 m tall, 8 to 9 m across."""
    k.empty_scene()
    tall = 7.0
    bark = bark_of(name, seed, lite)
    top = leaf_sets(name, seed, lite)
    spec = {
        "flare": 1.8,
        "levels": [
            {"segs": 5, "sides": 12, "bend": 0.05, "pull": 0.02, "children": 5, "even": True, "from": 0.7, "to": 0.98, "angle": 60, "up": 0.1, "taper": 0.55},
            {"ratio": 1.1, "thick": 0.72, "segs": 5, "sides": 8, "bend": 0.13, "pull": 0.02, "children": (2, 3), "from": 0.35, "to": 0.95, "angle": 42, "up": 0.28, "shorter": 0.25, "tip_leaves": True},
            {"ratio": 0.5, "thick": 0.6, "segs": 3, "sides": 5, "bend": 0.18, "pull": 0.08, "mid": False},
        ],
    }
    t = Tree(spec, seed, lite)
    R = tall * 0.075
    t.grow(Vector((0, 0, 0)), Vector((0.03, 0.02, 1)), tall * 0.34, R, 0)
    # (the lower spreading limb: out from the trunk low down, nearly level, rising at its end)
    t.grow(Vector((0, 0, tall * 0.22)), Vector((1, 0.35, 0.7)), tall * 0.4, R * 0.6, 1)
    t.roots(R, 8, tall * 0.12, high=2.4, thick=0.5)
    t.build(bark, tile=1.5)
    k.collide_trunk()  # (what stops you: round all its bark from a step up to your head)
    clumps = cushions(t, top, radius=tall * 0.2, per=30, squash=0.8, lite=lite)
    top.done()
    k.collide_crown(2.0)  # (its crown, from 2 m up)
    finish_soft(name, clumps, budget)


WOOD = {
    # trunk: its share of the height; angle: how far out the limbs lean; radius: a cushion's size
    "round": {"trunk": 0.3, "angle": 50, "up": 0.22, "radius": 0.28, "squash": 0.85, "lean": (0.03, 0.02)},
    "tall": {"trunk": 0.32, "angle": 36, "up": 0.34, "radius": 0.25, "squash": 0.95, "lean": (0.02, 0.03)},
    "lean": {"trunk": 0.31, "angle": 46, "up": 0.2, "radius": 0.27, "squash": 0.85, "lean": (0.22, 0.05)},
}


def woodland(name, seed, shape, lite, budget):
    """Picture B's everyday woodland broadleaf: about 5.5 m."""
    k.empty_scene()
    tall = 5.5
    sh = WOOD[shape]
    bark = bark_of(name, seed, lite)
    top = leaf_sets(name, seed, lite)
    spec = {
        "flare": 1.55,
        "levels": [
            {"segs": 5, "sides": 9, "bend": 0.05, "pull": 0.03, "children": (3, 4), "from": 0.62, "to": 0.98, "angle": sh["angle"], "up": sh["up"], "taper": 0.5},
            {"ratio": 0.85, "thick": 0.7, "segs": 4, "sides": 6, "bend": 0.14, "pull": 0.05, "children": (2, 3), "from": 0.4, "to": 0.95, "angle": 40, "up": 0.3, "shorter": 0.3, "tip_leaves": True},
            {"ratio": 0.5, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.18, "pull": 0.08, "mid": True},
        ],
    }
    t = Tree(spec, seed, lite)
    R = tall * 0.055
    t.grow(Vector((0, 0, 0)), Vector((sh["lean"][0], sh["lean"][1], 1)), tall * sh["trunk"], R, 0)
    t.roots(R, 6, tall * 0.08, high=2.2, thick=0.45)
    t.build(bark, tile=1.3)
    k.collide_trunk()  # (what stops you (docs/COLLISION.md): round all its bark from a step up to your head)
    clumps = cushions(t, top, radius=tall * sh["radius"], per=24, squash=sh["squash"], lite=lite)
    top.done()
    k.collide_crown(2.0)  # (its crown, from 2 m up: over your head, there for the camera and jumping)
    finish_soft(name, clumps, budget)


def soft_pine(name, seed, lite, budget):
    """Picture B's soft pine: about 5.5 m, six rounded tiers with scalloped, drooping edges
    on a short trunk; solid, smooth (the game draws its own fine leaf pattern on it)."""
    k.empty_scene()
    rng = random.Random(seed)
    tall = 5.5
    bark = bark_of(name, seed, lite)
    needles = k.material("leaves", "#3F5A3A", "leaves", rough=0.95)
    k.branch([Vector((0, 0, 0)), Vector((0, 0, tall * 0.35))], [tall * 0.045, tall * 0.035], bark, sides=6 if lite else 8, tile=1.2)
    tiers = 5 if lite else 6
    around = 14 if lite else 22
    scallops = 7
    bm = bmesh.new()
    for i in range(tiers):
        f = i / (tiers - 1)
        base_z = tall * (0.16 + 0.68 * f)
        R = tall * (0.33 - 0.25 * f) * rng.uniform(0.93, 1.07)
        h = tall * (0.27 - 0.07 * f)
        apex = bm.verts.new((0, 0, base_z + h * (0.75 if i < tiers - 1 else 0.85)))
        ring_top, ring_rim, ring_under = [], [], []
        turn = rng.uniform(0, 6.3)
        for j in range(around):
            a = j / around * 2 * math.pi
            wave = 0.5 + 0.5 * math.cos(a * scallops + turn)
            rr = R * (0.78 + 0.22 * wave)
            droop = h * (0.12 + 0.18 * (1 - wave))
            ca, sa = math.cos(a), math.sin(a)
            ring_top.append(bm.verts.new((ca * rr * 0.72, sa * rr * 0.72, base_z + h * 0.32)))  # (a rounded shoulder, not a straight cone)
            ring_rim.append(bm.verts.new((ca * rr, sa * rr, base_z - droop)))
            ring_under.append(bm.verts.new((ca * rr * 0.45, sa * rr * 0.45, base_z + h * 0.08)))
        for j in range(around):
            n = (j + 1) % around
            bm.faces.new([apex, ring_top[j], ring_top[n]])
            bm.faces.new([ring_top[j], ring_rim[j], ring_rim[n], ring_top[n]])
            bm.faces.new([ring_rim[j], ring_under[j], ring_under[n], ring_rim[n]])
        centre = bm.verts.new((0, 0, base_z + h * 0.1))
        for j in range(around):
            bm.faces.new([centre, ring_under[(j + 1) % around], ring_under[j]])
    me = bpy.data.meshes.new("tiers")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("tiers", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(needles)
    k.collide_trunk()  # (what stops you: its trunk)
    k.collide_crown(0.6)  # (its needles, from the lowest: the camera's, not walking's (docs/COLLISION.md))
    k.finish(name, opts, budget=budget, smooth_angle=70)


spread("tree_story_spread", seed=61, lite=False, budget=6000)
spread("tree_story_spread_lite", seed=61, lite=True, budget=2600)
woodland("tree_story_round", seed=67, shape="round", lite=False, budget=4200)
woodland("tree_story_round_lite", seed=67, shape="round", lite=True, budget=2100)
woodland("tree_story_tall", seed=71, shape="tall", lite=False, budget=4200)
woodland("tree_story_tall_lite", seed=71, shape="tall", lite=True, budget=2100)
woodland("tree_story_lean", seed=73, shape="lean", lite=False, budget=4200)
woodland("tree_story_lean_lite", seed=73, shape="lean", lite=True, budget=2100)
soft_pine("pine_story", seed=79, lite=False, budget=1200)
soft_pine("pine_story_lite", seed=79, lite=True, budget=600)

"""The jacaranda (game id: nature.tree@jacaranda). A Model Script: see docs/BLENDER.md
and docs/SUNRISE_NATURE_ART.md. Makes:

  tree_jacaranda       about 7.5 m: a short dark trunk splitting into long limbs that
                       arch up and out, a wide, flat-topped crown of lilac flowers (a
                       few feathery green leaves among them), fallen petals on the ground
                       under it
  tree_jacaranda_lite  a lighter copy for phones

Planted in pairs along a road, the crowns meet over it (the Explore world's road
to the Flower Garden). Grown with the tree families' machinery (trees.py: Tree,
Cards, crown), read from that file without building its trees.

Materials: "bark" (painted), "leaves_own" (the flowers in their own lilac: the game
neither greys nor tints them; they sway), "petals" (the fallen petals: a picture
lying on the ground, kept as it is).

Build them:  tools\\blender\\make-model.ps1 jacaranda
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

_here = os.path.dirname(os.path.abspath(__file__))
_source = open(os.path.join(_here, "trees.py"), encoding="utf-8").read()
_trees = {"__file__": os.path.join(_here, "trees.py"), "__name__": "trees_shared"}
exec(compile(_source.split("# --- the trees ---")[0], "trees.py (shared part)", "exec"), _trees)
Tree, Cards, crown = _trees["Tree"], _trees["Cards"], _trees["crown"]
opts = _trees["opts"]

# (linear colours: lilac to violet, the jacaranda's own)
LILACS = [(0.86, 0.72, 1.0), (0.78, 0.63, 0.98), (0.7, 0.56, 0.95), (0.93, 0.83, 1.0), (0.82, 0.67, 0.99)]  # (soft lavender)
DEEP = (0.42, 0.3, 0.72)
FERN = ((0.04, 0.1, 0.03), (0.1, 0.22, 0.06))


def paint_flowers(name, size, seed):
    """Jacaranda flower heads: loose cones of little bell flowers, lilac and violet,
    lighter at their tips; a few fine fern-like leaves behind them."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    # (the leaves behind: thin fronds of tiny leaflets)
    for _ in range(5):
        a = rng.uniform(0, 2 * math.pi)
        L = size * rng.uniform(0.25, 0.36)
        x0, y0 = m + math.cos(a) * size * 0.05, m + math.sin(a) * size * 0.05
        c.stroke(x0, y0, x0 + math.cos(a) * L, y0 + math.sin(a) * L, 2.5 * c.s, 1 * c.s, (0.06, 0.08, 0.03))
        for i in range(1, 10):
            f = i / 10
            px, py = x0 + math.cos(a) * L * f, y0 + math.sin(a) * L * f
            for side in (-1, 1):
                c.leaf(px, py, a + side * 1.1, size * 0.045 * (1.1 - f * 0.5), size * 0.016, FERN[0], FERN[1], vein=False)
    # (the flower heads: each a cone of bells, its foot towards the middle)
    for _ in range(15):
        r = rng.uniform(0, size * 0.28)
        a = rng.uniform(0, 2 * math.pi)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        out = a + rng.uniform(-0.7, 0.7) if r > size * 0.05 else rng.uniform(0, 2 * math.pi)
        L = size * rng.uniform(0.15, 0.22)
        col = LILACS[rng.randrange(len(LILACS))]
        for i in range(16):
            f = rng.uniform(0, 1)
            spread = (1 - f) * L * 0.38 + L * 0.06
            side = rng.uniform(-1, 1)
            bx = x + math.cos(out) * L * f - math.sin(out) * spread * side
            by = y + math.sin(out) * L * f + math.cos(out) * spread * side
            light = 0.75 + 0.35 * f
            tip = tuple(min(1.0, v * light) for v in col)
            base = tuple(v * 0.65 + d * 0.35 for v, d in zip(col, DEEP))
            bs = size * rng.uniform(0.026, 0.036)
            c.leaf(bx, by, out + rng.uniform(-0.8, 0.8), bs * 1.5, bs * 1.1, base, tip, vein=False)
        c.disc(x + math.cos(out) * L, y + math.sin(out) * L, size * 0.012, tuple(min(1.0, v * 1.15) for v in col))
    return c.image(name)


def paint_petals(name, size, seed):
    """Fallen flowers on the ground: thick in the middle, fewer towards the edge (it
    fades out, so the cards' edges never show)."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    for _ in range(2600):
        r = size * 0.47 * math.sqrt(rng.uniform(0, 1))
        a = rng.uniform(0, 2 * math.pi)
        if rng.uniform(0, 1) < (r / (size * 0.47)) ** 5:
            continue  # (thinner towards the edge)
        col = LILACS[rng.randrange(len(LILACS))]
        col = tuple(v * rng.uniform(0.8, 1.05) for v in col)
        L = size * rng.uniform(0.018, 0.028)
        c.leaf(m + math.cos(a) * r, m + math.sin(a) * r, rng.uniform(0, 2 * math.pi), L, L * 0.75, tuple(v * 0.75 for v in col), col, vein=False)
    return c.image(name)


def jacaranda(name, seed, lite, budget):
    k.empty_scene()
    tall = 7.5
    rng = random.Random(seed + 7)
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#4E4440", "#2E2724", "#6E625A", seed=seed, style="ridged"), cutout=False, rough=0.9, two_sided=False)
    flowers = Cards("leaves_own", k.picture_material("leaves_own", paint_flowers(name + "_flowers", 256 if lite else 512, seed)))
    petals = Cards("petals", k.picture_material("petals", paint_petals(name + "_petals", 256 if lite else 512, seed + 1)))
    spec = {
        "flare": 1.4,
        "levels": [
            # (a short trunk that splits into four or five long limbs, leaning well out and arching up)
            {"segs": 4, "sides": 9, "bend": 0.06, "pull": 0.0, "children": (4, 5), "from": 0.8, "to": 0.99, "angle": 62, "up": 0.05, "taper": 0.6, "even": True},
            {"ratio": 1.6, "thick": 0.72, "segs": 6, "sides": 7, "bend": 0.12, "pull": 0.09, "children": (5, 6), "from": 0.4, "angle": 44, "up": 0.12, "shorter": 0.25},
            {"ratio": 0.42, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.2, "pull": 0.06},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.04, 0.03, 1)), tall * 0.3, tall * 0.045, 0)
    t.roots(tall * 0.045, 6, tall * 0.07)
    t.build(bark, tile=1.2)
    # (a wide crown, flat-ish on top: clusters spread and squashed, facing up to the sun)
    crown(t, [(flowers, 1)], radius=tall * 0.13, per=16, card=0.6, lift=0.25, squash=0.5, lowest=-0.2, up=0.6)
    flowers.done()
    # (the fallen petals: overlapping pictures lying flat, just above the ground, under the crown)
    up = Vector((0, 0, 1))
    # (one under the trunk, a ring round it out to about 5.5 m: in an avenue 9 m apart, each tree's petals
    # meet the next one's, one carpet along the road)
    ring = 5 if lite else 8
    for i in range(ring + 1):
        a = i * 2 * math.pi / ring + rng.uniform(-0.2, 0.2)
        r = 0 if i == 0 else rng.uniform(2.9, 3.5)
        p = Vector((math.cos(a) * r, math.sin(a) * r, 0.03 + i * 0.003))
        petals.card(p, up, 2.3 if i == 0 else rng.uniform(2.0, 2.3), spin=rng.uniform(0, 2 * math.pi))
    petals.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


jacaranda("tree_jacaranda", seed=61, lite=False, budget=5600)
jacaranda("tree_jacaranda_lite", seed=61, lite=True, budget=2100)

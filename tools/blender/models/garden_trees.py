"""Garden trees (My Land redesign, Part 1 stage 4: docs/design/MY_LAND_PART1_PRD.md).
A Model Script: see docs/BLENDER.md. Mature broadleaf trees with broad, rounded,
irregular canopies, like the trees in docs/design/images/target-overhead.png:

  tree_garden_round    about 5.5 m: a short trunk, limbs spreading wide, a domed crown
  tree_garden_spread   lower and wider: an umbrella of a crown on spreading limbs
  tree_garden_oval     a medium tree with a fuller, rounder crown
  tree_garden_blossom  a round flowering tree: blossom clusters among its leaves
  …_lite               lighter copies for phones (fewer leaf cards, smaller pictures)

They're grown with the tree families' own machinery (tools/blender/models/trees.py:
its leaf pictures, Tree, Cards and crown), read from that file without building its
trees, so both families share one way of growing. The leaf pictures here are
softer (less difference between the dark and light leaves), so the crowns read
as soft masses of foliage under the game's warm light.

Materials: "bark" (painted), "leaves" (the game colours them with the land's
greens, and they sway), "blooms" (near-white: the game colours them with the
land's blossom colours).

Build them:  tools\\blender\\make-model.ps1 garden_trees
"""

import os
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

# (trees.py's shared part: everything before its list of trees, run here without building them)
_here = os.path.dirname(os.path.abspath(__file__))
_source = open(os.path.join(_here, "trees.py"), encoding="utf-8").read()
_shared = _source.split("# --- the trees ---")[0]
_trees = {"__file__": os.path.join(_here, "trees.py"), "__name__": "trees_shared"}
exec(compile(_shared, "trees.py (shared part)", "exec"), _trees)
Tree, Cards, crown = _trees["Tree"], _trees["Cards"], _trees["crown"]
paint_broadleaf, paint_blossom = _trees["paint_broadleaf"], _trees["paint_blossom"]
opts = _trees["opts"]

SOFT_DARK = (0.08, 0.15, 0.06)  # (the leaves' picture: softer than the forest trees')
SOFT_LIGHT = (0.15, 0.26, 0.1)

SHAPES = {
    # angle: how far the limbs lean out; pull: up (+) or flat (-); squash: the crown's
    # height against its width; trunk: the trunk's share of the height
    "round": {"trunk": 0.42, "angle": 62, "pull": 0.02, "squash": 0.75, "radius": 0.17, "lift": 0.2},
    "spread": {"trunk": 0.52, "angle": 72, "pull": -0.02, "squash": 0.6, "radius": 0.17, "lift": 0.22},
    "oval": {"trunk": 0.4, "angle": 46, "pull": 0.05, "squash": 0.95, "radius": 0.15, "lift": 0.22},
}


def garden_tree(name, seed, tall, shape, lite, budget, blossom=False):
    k.empty_scene()
    sh = SHAPES[shape]
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#76583F", "#4E3A29", "#9C7D5E", seed=seed, style="ridged"), cutout=False, rough=0.9, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_broadleaf(name + "_leaves", 256 if lite else 512, seed, leaves=20, dark=SOFT_DARK, light=SOFT_LIGHT)))
    sets = [(leaves, 1.0)]
    blooms = None
    if blossom:
        blooms = Cards("blooms", k.picture_material("blooms", paint_blossom(name + "_blooms", 256 if lite else 512, seed + 1)))
        sets = [(leaves, 0.65), (blooms, 0.35)]
    spec = {
        "flare": 1.45,
        "levels": [
            {"segs": 5, "sides": 10, "bend": 0.05, "pull": 0.04, "children": (6, 7), "from": 0.55, "to": 0.98, "angle": sh["angle"], "up": 0.22, "taper": 0.5},
            {"ratio": 0.78, "thick": 0.7, "segs": 4, "sides": 6, "bend": 0.15, "pull": sh["pull"], "children": (3, 4), "from": 0.3, "angle": 44, "up": 0.2, "shorter": 0.3},
            {"ratio": 0.5, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.2, "pull": 0.05},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.03, 0.02, 1)), tall * sh["trunk"], tall * 0.05, 0)
    t.roots(tall * 0.05, 6, tall * 0.08)
    t.build(bark)
    crown(t, sets, radius=tall * sh["radius"], per=20, card=0.62, lift=sh["lift"], squash=sh["squash"])
    leaves.done()
    if blooms:
        blooms.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


garden_tree("tree_garden_round", seed=31, tall=5.5, shape="round", lite=False, budget=5200)
garden_tree("tree_garden_round_lite", seed=31, tall=5.5, shape="round", lite=True, budget=1900)
garden_tree("tree_garden_spread", seed=37, tall=4.6, shape="spread", lite=False, budget=5200)
garden_tree("tree_garden_spread_lite", seed=37, tall=4.6, shape="spread", lite=True, budget=1900)
garden_tree("tree_garden_oval", seed=41, tall=5.0, shape="oval", lite=False, budget=5200)
garden_tree("tree_garden_oval_lite", seed=41, tall=5.0, shape="oval", lite=True, budget=1900)
garden_tree("tree_garden_blossom", seed=43, tall=4.8, shape="round", lite=False, budget=5400, blossom=True)
garden_tree("tree_garden_blossom_lite", seed=43, tall=4.8, shape="round", lite=True, budget=2000, blossom=True)

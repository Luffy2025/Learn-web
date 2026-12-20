"""Garden lantern (game id: sunrise.lantern). A Model Script: see docs/BLENDER.md.

A storybook lamp post, 2.3 m (docs/SIZES.md: a standing lantern 1.8 to
2.6 m): a foot of two steps, a cream post with grooves down it and
gold collars, a curly iron arm with a little hanging basket of pink
flowers, and on top a gold lantern: corner posts, warm glass panes
(material "glow", which the game lights up at night), a
curved roof with an overhang and a finial with a ring.

The game draws it in place of the code lantern (js/world/render/actors.js);
where you can't walk is there too (about 0.36 m square, 2.3 m high).
Standing on its pivot (0, 0, 0).

Build it:  tools\\blender\\make-model.ps1 lantern
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
k.empty_scene()
rng = random.Random(5)

ivory = k.material("ivory_paint", "ivory", "painted")
gold = k.material("gold", "gold", "metal")
iron = k.material("lantern_iron", "#3F4048", "metal", rough=0.55, metal=0.5)
glass = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.85)  # the game turns it up and down
leaf = k.material("lantern_leaf", "#5DAE52", "leaves", rough=0.9)
pink = k.material("lantern_bloom", "#F59ABD", "cloth")
# (six materials: each is a draw for every lantern, and lanterns are drawn one by one)

# --- the foot: two steps --------------------------------------------
k.box((0.36, 0.36, 0.1), ivory, at=(0, 0, 0.05), bevel=0.02, segments=2)
k.box((0.27, 0.27, 0.1), ivory, at=(0, 0, 0.15), bevel=0.018, segments=2)

# --- the post: cream, grooved, gold collars, a moulded top ----------------
P0, P1 = 0.2, 1.68
k.lathe([(0.075, P0), (0.08, P0 + 0.03), (0.065, P0 + 0.08), (0.0, P0 + 0.08)], ivory, sides=4, rot=(0, 0, math.pi / 4))  # (a square base)
k.box((0.085, 0.085, P1 - P0 - 0.1), ivory, at=(0, 0, (P0 + 0.08 + P1 - 0.02) / 2), bevel=0.014, segments=2)
for z in (0.36, 1.46):
    k.box((0.11, 0.11, 0.03), gold, at=(0, 0, z), bevel=0.008)
k.lathe([(0.05, P1 - 0.04), (0.075, P1), (0.11, P1 + 0.03), (0.11, P1 + 0.06), (0.0, P1 + 0.06)], ivory, sides=4, rot=(0, 0, math.pi / 4))

# --- a curly iron arm with a hanging basket of flowers ---------------------
arm = []
for i in range(9):
    t = i / 8
    arm.append((0.04 + 0.3 * t, 0, 1.5 + 0.08 * math.sin(t * math.pi)))
k.tube(arm, [0.012] * len(arm), iron, sides=5)
curl = [(0.06 + 0.07 * math.cos(a) + 0.07, 0, 1.43 + 0.05 * math.sin(a)) for a in (math.pi * (1 - i / 8) * 1.6 for i in range(9))]
k.tube(curl, [0.008] * len(curl), iron, sides=4)
for i in range(3):  # (three chains, from the basket's rim up to the arm's end)
    a = i / 3 * 2 * math.pi
    k.tube([(0.34 + math.cos(a) * 0.1, math.sin(a) * 0.1, 1.3), (0.34, 0, 1.5)], [0.004, 0.004], iron, sides=3)
k.lathe([(0.0, 1.2), (0.05, 1.2), (0.1, 1.26), (0.11, 1.3), (0.095, 1.3), (0.0, 1.26)], iron, at=(0.34, 0, 0), sides=12)
for i in range(7):
    a = i / 7 * 2 * math.pi
    k.sphere(0.04, leaf, at=(0.34 + math.cos(a) * 0.07, math.sin(a) * 0.07, 1.31), segments=6, rings=4, squash=0.8)
    k.sphere(0.025, pink, at=(0.34 + math.cos(a + 0.4) * 0.06, math.sin(a + 0.4) * 0.06, 1.35), segments=6, rings=4)
for i in range(4):  # (trailing leaves over the edge)
    a = i / 4 * 2 * math.pi + 0.3
    k.sphere(0.03, leaf, at=(0.34 + math.cos(a) * 0.1, math.sin(a) * 0.1, 1.24), segments=6, rings=4, squash=1.4)

# --- the lantern ----------------------------------------------------------
y0 = P1 + 0.06     # where the lantern sits
w = 0.2            # width of the glass box
h = 0.26           # height of the glass box
k.box((w + 0.06, w + 0.06, 0.03), gold, at=(0, 0, y0 + 0.015), bevel=0.008)   # tray
for sx in (-1, 1):
    for sy in (-1, 1):
        k.box((0.024, 0.024, h), gold, at=(sx * w / 2, sy * w / 2, y0 + 0.03 + h / 2), bevel=0.005)
k.box((w + 0.03, w + 0.03, 0.022), gold, at=(0, 0, y0 + 0.03 + h - 0.011), bevel=0.006)
for a in (0, math.pi / 2):  # (a bar across each pane)
    k.box((w + 0.012, 0.012, 0.012), gold, at=(0, 0, y0 + 0.03 + h * 0.55), rot=(0, 0, a))
k.box((w - 0.006, w - 0.006, h - 0.02), glass, at=(0, 0, y0 + 0.03 + (h - 0.02) / 2))
# the roof: curving out at its edge, a cap, a finial with a ring
top = y0 + 0.03 + h
k.lathe([(0.0, top), (w * 0.95, top), (w * 0.95, top + 0.02), (w * 0.62, top + 0.06), (w * 0.3, top + 0.12), (0.03, top + 0.16), (0.0, top + 0.16)], gold, sides=4, rot=(0, 0, math.pi / 4))
k.sphere(0.028, gold, at=(0, 0, top + 0.18), segments=12, rings=8)
k.torus(0.026, 0.006, gold, at=(0, 0, top + 0.225), rot=(math.pi / 2, 0, 0), sides=14, ring_sides=6)

k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("lantern", opts, budget=3000, keep_origin=True)

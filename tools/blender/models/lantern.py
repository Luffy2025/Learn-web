"""Garden lantern (game id: sunrise.lantern). A Model Script: see docs/BLENDER.md.

A cream painted post on a two-step plinth, with a gold lantern on top:
four corner posts, a tray, warm glass panes (material "glow", which the game
lights up at night), a candle inside, a roof with an overhang and a finial.

Same size as the code lantern in js/world/actors.js: 1.5 m tall, about
0.24 m across at the base, standing on its pivot (0, 0, 0).

Build it:  tools\\blender\\make-model.ps1 lantern
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
k.empty_scene()

ivory = k.material("ivory_paint", "ivory", "painted")
gold = k.material("gold", "gold", "metal")
glass = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.85)  # the game turns it up and down
wax = k.material("candle", "#FBF4E6", "ceramic")
flame = k.material("flame", "#FFD27A", "glass", emit="#FFB347", emit_strength=2.0)

# --- the post -------------------------------------------------------------
k.box((0.26, 0.26, 0.07), ivory, at=(0, 0, 0.035), bevel=0.015)          # plinth, bottom step
k.box((0.2, 0.2, 0.06), ivory, at=(0, 0, 0.1), bevel=0.012)              # plinth, top step
k.box((0.085, 0.085, 0.9), ivory, at=(0, 0, 0.58), bevel=0.012)          # the post
k.box((0.11, 0.11, 0.03), gold, at=(0, 0, 0.2), bevel=0.008)             # gold collar, low
k.box((0.11, 0.11, 0.03), gold, at=(0, 0, 0.98), bevel=0.008)            # gold collar, high
k.box((0.16, 0.16, 0.05), ivory, at=(0, 0, 1.055), bevel=0.012)          # capital

# --- the lantern ----------------------------------------------------------
y0 = 1.08          # where the lantern sits
w = 0.18           # width of the glass box
h = 0.25           # height of the glass box
k.box((w + 0.05, w + 0.05, 0.03), gold, at=(0, 0, y0 + 0.015), bevel=0.008)   # tray
for sx in (-1, 1):
    for sy in (-1, 1):
        k.box((0.022, 0.022, h), gold, at=(sx * w / 2, sy * w / 2, y0 + 0.03 + h / 2), bevel=0.005)
# a band round the top of the glass, and the glass itself
k.box((w + 0.03, w + 0.03, 0.022), gold, at=(0, 0, y0 + 0.03 + h - 0.011), bevel=0.006)
k.box((w - 0.006, w - 0.006, h - 0.02), glass, at=(0, 0, y0 + 0.03 + (h - 0.02) / 2))
# a candle and its flame, inside
k.cylinder(0.028, 0.09, wax, at=(0, 0, y0 + 0.03 + 0.045), sides=12, bevel=0.004)
k.sphere(0.014, flame, at=(0, 0, y0 + 0.03 + 0.105), segments=8, rings=6, squash=1.8)

# roof: an overhanging pyramid, a little cap and a finial with a ring
top = y0 + 0.03 + h
k.pyramid(w + 0.11, 0.11, gold, at=(0, 0, top + 0.055), bevel=0.006, top=0.02)
k.box((w + 0.11, w + 0.11, 0.015), gold, at=(0, 0, top + 0.0075), bevel=0.005)  # roof's edge
k.sphere(0.024, gold, at=(0, 0, top + 0.13), segments=12, rings=8)
k.torus(0.025, 0.006, gold, at=(0, 0, top + 0.175), rot=(math.pi / 2, 0, 0), sides=14, ring_sides=6)

# small prop: 100-1,000 triangles; common furniture 500-3,000 (style guide, section 13)
k.finish("lantern", opts, budget=3000)

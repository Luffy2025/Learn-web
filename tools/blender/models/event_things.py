"""The Farm's event things (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c"): Lunar New Year's red lantern post,
from the event's stall, placed in Build as often as you like (an earned thing: decision 0012's `farm_event`). A Model
Script: see docs/BLENDER.md. Sunrise's own soft storybook shapes, in proportion to the avatar (about 1.6 m: SIZES.md), a
prop's budget (ASSET_GUIDELINES.md), collision built in (COLLISION.md).

Its reference first:

  event_lantern_post   About 1.9 m: a dark red wooden post on a stone foot, a crossbar near its top, a round red paper
                       lantern hanging from each end (glowing at night), gold caps and tassels. (Not Lantern Market's
                       souvenir post: two round red lanterns, gold, a red post.)

Build them:  tools\\blender\\make-model.ps1 event_things
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def lantern_post():
    k.empty_scene()
    stone = k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    post = k.material("event_red_wood", "#8E2E24", "painted", rough=0.75)
    gold = k.material("event_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    paper = k.material("event_glow", "#E8402E", "cloth", emit="#FF5A3A", emit_strength=0.8)
    k.box((0.34, 0.34, 0.14), stone, at=(0, 0, 0.07), bevel=0.02, segments=1)
    k.box((0.1, 0.1, 1.76), post, at=(0, 0, 1.0), bevel=0.012, segments=1)
    k.box((0.9, 0.08, 0.08), post, at=(0, 0, 1.78), bevel=0.01, segments=1)
    k.sphere(0.06, gold, at=(0, 0, 1.92), segments=10, rings=6)
    for sx in (-1, 1):
        x = sx * 0.38
        k.cylinder(0.006, 0.12, gold, at=(x, 0, 1.68), sides=6)
        k.cylinder(0.07, 0.03, gold, at=(x, 0, 1.6), sides=12)
        k.sphere(0.14, paper, at=(x, 0, 1.45), segments=14, rings=8, scale=(1, 1, 0.82))
        k.cylinder(0.07, 0.03, gold, at=(x, 0, 1.31), sides=12)
        k.cylinder(0.012, 0.14, gold, at=(x, 0, 1.22), sides=6)
    k.collide_cylinder(0.18, 1.95)
    k.finish("event_lantern_post", opts, budget=3000)


lantern_post()

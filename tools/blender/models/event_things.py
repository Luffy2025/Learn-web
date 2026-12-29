"""The Farm's event things (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c"): Lunar New Year's red lantern post,
from the event's stall, placed in Build as often as you like (an earned thing: decision 0012's `farm_event`). A Model
Script: see docs/BLENDER.md. Sunrise's own soft storybook shapes, in proportion to the avatar (about 1.6 m: SIZES.md), a
prop's budget (ASSET_GUIDELINES.md; stage 7h: one material of two tiny pictures, `k.painted_bands`), collision built in
(COLLISION.md).

Its reference first:

  event_lantern_post   About 1.9 m: a dark red wooden post on a stone foot, a crossbar near its top, a round red paper
                       lantern hanging from each end (glowing at night), gold caps and tassels. (Not Lantern Market's
                       souvenir post: two round red lanterns, gold, a red post.)

  event_lion           Stage 7c2a, the premium side's step 10: a lion dance lion (about 0.85 m tall, 1.1 m long), a
                       statue for Build on a low stone plinth: a big round red head with a gold brow and a little gold
                       horn, big white eyes with dark middles, an open gold jaw, white fur trim round its face and
                       ears, a red cloth body with gold scallops draped behind on four short legs with gold paws, a
                       white fluffy tail. (Not a real lion or a dragon: the dance costume's big round head and cloth.)

Build them:  tools\\blender\\make-model.ps1 event_things
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


FAMILY = ["farm_stone", "event_red_wood", "event_gold", "event_glow", "event_red_cloth", "event_white_fur", "event_eye_dark"]


def family():
    """Stage 7h: both things' materials, so each one's painted bands are the same picture (`event_things_paint`: one
    material, one draw; k.painted_bands)."""
    k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    k.material("event_red_wood", "#8E2E24", "painted", rough=0.75)
    k.material("event_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    k.material("event_glow", "#E8402E", "cloth", emit="#FF5A3A", emit_strength=0.8)
    k.material("event_red_cloth", "#C8302A", "cloth", rough=0.85)
    k.material("event_white_fur", "#F4EEE2", "cloth", rough=0.95)
    k.material("event_eye_dark", "#1E1410", "painted", rough=0.5)


def lantern_post():
    k.empty_scene()
    family()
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
    k.painted_bands("event_things_paint", FAMILY)
    k.collide_cylinder(0.18, 1.95)
    k.finish("event_lantern_post", opts, budget=3000)


def lion():
    k.empty_scene()
    family()
    stone = k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    red = k.material("event_red_cloth", "#C8302A", "cloth", rough=0.85)
    gold = k.material("event_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    fur = k.material("event_white_fur", "#F4EEE2", "cloth", rough=0.95)
    dark = k.material("event_eye_dark", "#1E1410", "painted", rough=0.5)
    k.box((1.15, 0.5, 0.1), stone, at=(0.05, 0, 0.05), bevel=0.02, segments=1)
    # (the body: a red cloth hump draped behind, gold scallops along its edge, four short legs with gold paws)
    k.sphere(0.26, red, at=(0.22, 0, 0.44), segments=14, rings=8, scale=(1.55, 0.95, 0.78))
    for i in range(6):
        x = -0.12 + i * 0.13
        for sy in (-1, 1):
            k.sphere(0.045, gold, at=(x, sy * 0.19, 0.33), segments=8, rings=5, scale=(1.2, 0.6, 0.8))
    for x in (-0.1, 0.5):
        for sy in (-1, 1):
            k.cylinder(0.06, 0.2, red, at=(x, sy * 0.13, 0.2), sides=10)
            k.sphere(0.07, gold, at=(x - 0.02, sy * 0.13, 0.12), segments=10, rings=6, scale=(1.2, 1, 0.6))
    k.sphere(0.1, fur, at=(0.6, 0, 0.55), segments=10, rings=6)  # (the tail)
    # (the head: big and round, a gold brow and horn, white eyes, an open gold jaw, white fur round the face and ears)
    hx, hz = -0.32, 0.62
    k.sphere(0.27, red, at=(hx, 0, hz), segments=16, rings=10, scale=(0.95, 1.05, 0.95))
    k.box((0.12, 0.46, 0.07), gold, at=(hx - 0.14, 0, hz + 0.17), bevel=0.02, segments=1, rot=(0, -0.5, 0))
    k.cylinder(0.035, 0.1, gold, at=(hx - 0.08, 0, hz + 0.3), sides=8, radius_top=0.005, rot=(0, -0.3, 0))
    for sy in (-1, 1):
        k.sphere(0.08, fur, at=(hx - 0.2, sy * 0.11, hz + 0.07), segments=12, rings=8)
        k.sphere(0.04, dark, at=(hx - 0.27, sy * 0.11, hz + 0.07), segments=10, rings=6)
        k.sphere(0.07, fur, at=(hx + 0.04, sy * 0.25, hz + 0.18), segments=10, rings=6, scale=(1, 0.6, 1.3))  # (the ears)
    k.box((0.2, 0.36, 0.06), gold, at=(hx - 0.2, 0, hz - 0.17), bevel=0.02, segments=1, rot=(0, 0.25, 0))  # (the open jaw)
    k.box((0.12, 0.3, 0.03), red, at=(hx - 0.18, 0, hz - 0.12), bevel=0.01, segments=1)  # (the mouth's inside)
    for a in range(9):
        t = math.pi * (0.15 + 0.7 * a / 8)
        k.sphere(0.05, fur, at=(hx - 0.06, math.cos(t) * 0.27, hz - 0.12 + math.sin(t) * 0.08 - 0.05), segments=8, rings=5)
    # (turned to face the front (-y), as Build places things)
    import bpy
    for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        o.location = (-o.location.y, o.location.x, o.location.z)
        o.rotation_euler.z += math.pi / 2
    k.painted_bands("event_things_paint", FAMILY)
    k.collide_box((0.55, 1.15, 0.9), at=(0, 0.05, 0.45))
    k.finish("event_lion", opts, budget=4000)


lantern_post()
lion()

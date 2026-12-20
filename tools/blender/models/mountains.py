"""The Mountain Region and the Snowy Peaks (the Explore world,
docs/design/EXPLORE_WORLD_PRD.md, stage 5), like the picture. A Model Script:
see docs/BLENDER.md. Makes:

  watchtower     a wooden watchtower, 9.5 m: four log legs with cross braces, a
                 platform 6 m up with a railing, a peaked shingle roof, a flag, a
                 lantern, a ladder (kit.watchtower; kit.block_watchtower's
                 footprint).
  cliff_falls    a waterfall off a cliff, 34 m tall, 8 m wide (docs/SIZES.md:
                 one waterfall as tall as its cliff, not small ones stacked): a
                 sheet of falling water that flows in the game (fx stream),
                 churning foam where it lands, a round pool with ripples (fx
                 pool). kit.cliff_falls (the castle's cliff).
  frozen_falls   the Snowy Peaks' frozen waterfall, 34 m: a sheet of pale blue
                 ice with ridges and icicles, a frozen pool with ice chunks
                 (kit.frozen_falls).
  ice_crystals   a cluster of pale blue crystals that glow a little, up to 4 m
                 (kit.ice_crystals: by the frozen waterfall, and on Luminous
                 Isle).

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 mountains
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()
FALL_H, FALL_W = 34.0, 8.0


def watchtower():
    k.empty_scene()
    house = b.Builder(701, tiles=(0.55, 0.4, 0.3), tag="watchtower", ridge="#5A3E2C")
    log = k.material("log_wood", "#8A6142", "wood")
    plank = k.material("oak", "oak", "wood")
    banner = k.material("banner_purple", "#7B5BB5", "cloth")
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    P = 1.8  # (where the legs stand: ±P)
    PLAT = 6.0
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.cylinder(0.2, PLAT + 2.6, log, at=(sx * P, sy * P, (PLAT + 2.6) / 2), sides=8)
            k.box((0.6, 0.6, 0.3), house.stone, at=(sx * P, sy * P, 0.15), segments=1)
    # cross braces on each side, two levels
    for z0 in (0.5, 3.2):
        for side, (ax, ay) in (("x", (1, 0)), ("y", (0, 1))):
            for s in (-1, 1):
                d = math.hypot(2 * P, 2.6)
                rot = (0, math.atan2(2 * P, 2.6), 0) if side == "x" else (math.atan2(2 * P, 2.6), 0, 0)
                at = (0, s * P, z0 + 1.3) if side == "x" else (s * P, 0, z0 + 1.3)
                for flip in (1, -1):
                    r = (rot[0] * flip, rot[1] * flip, 0)
                    k.box((0.12, 0.12, d), log, at=at, rot=r, segments=1)
    # the platform, its railing
    k.box((2 * P + 1.0, 2 * P + 1.0, 0.3), plank, at=(0, 0, PLAT), segments=1)
    for sx in (-1, 1):
        k.box((0.1, 2 * P + 1.0, 0.1), log, at=(sx * (P + 0.45), 0, PLAT + 1.0), segments=1)
        k.box((2 * P + 1.0, 0.1, 0.1), log, at=(0, sx * (P + 0.45), PLAT + 1.0), segments=1)
        for t in (-1.2, 0.0, 1.2):
            k.box((0.08, 0.08, 1.0), log, at=(sx * (P + 0.45), t, PLAT + 0.6), segments=1)
            k.box((0.08, 0.08, 1.0), log, at=(t, sx * (P + 0.45), PLAT + 0.6), segments=1)
    # the roof: four-sided, shingles, a flag
    house.cone_roof(0, 0, (P + 0.4) * math.sqrt(2), PLAT + 2.6, 1.6, sides=4, over=0.2)
    k.cylinder(0.03, 1.2, log, at=(0, 0, PLAT + 4.6), sides=6)
    k.box((0.8, 0.04, 0.45), banner, at=(0.42, 0, PLAT + 5.0))
    # a lantern hanging under the roof, a ladder up the front
    k.sphere(0.15, glow, at=(0, 0, PLAT + 2.0), segments=10, rings=6)
    for x in (-0.3, 0.3):
        k.box((0.08, 0.08, PLAT + 0.3), log, at=(x, -P - 0.6, (PLAT + 0.3) / 2), rot=(0.12, 0, 0), segments=1)
    for i in range(int(PLAT / 0.35)):
        z = 0.35 + i * 0.35
        k.box((0.6, 0.06, 0.06), plank, at=(0, -P - 0.6 + z * 0.12, z), segments=1)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("watchtower", opts, budget=4000, keep_origin=True)


def rocks_round(mat, rng, n, r0, r1, spread):
    for i in range(n):
        a = rng.uniform(0, 2 * math.pi)
        d = rng.uniform(spread * 0.6, spread)
        k.sphere(rng.uniform(r0, r1), mat, at=(math.cos(a) * d, -2.5 + math.sin(a) * d * 0.6, 0.1), segments=7, rings=5, squash=0.6)


def cliff_falls():
    k.empty_scene()
    rng = random.Random(81)
    fall = k.material("waterfall", "#D6F1F7", "glass", rough=0.05, alpha=0.72, two_sided=True, emit="#6BB9CD", emit_strength=0.3, fx={"fx": "stream"})
    foam = k.material("foam", "#FFFFFF", "glass", rough=0.4, alpha=0.7, two_sided=True, emit="#FFFFFF", emit_strength=0.15, fx={"fx": "foam"})
    pool = k.material("falls_pool", "water", "glass", rough=0.06, alpha=0.84, emit="#1D6F86", emit_strength=0.25, fx={"fx": "pool", "ripple_r": 1.5, "ripple_n": 6})
    stone = k.material("falls_stone", "#9A938A", "stone")
    # the falling water: from the cliff's top, curving out a little, wider as it falls
    path = [(0, 0.2, FALL_H), (0, -0.6, FALL_H - 1.2), (0, -1.2, FALL_H * 0.6), (0, -1.6, FALL_H * 0.25), (0, -1.9, 0.3)]
    k.ribbon(path[::-1], [FALL_W + 1.5, FALL_W + 1.0, FALL_W + 0.5, FALL_W, FALL_W - 0.5], fall, side=(1, 0, 0))
    # foam where it lands, a round pool with ripples, stones round it
    k.ribbon([(0, -1.0, 0.35), (0, -5.0, 0.3)], [FALL_W + 2.0, FALL_W + 1.0], foam, side=(1, 0, 0))
    k.lathe([(5.5, 0.15), (0.0, 0.15)], pool, at=(0, -3.0, 0), sides=24, uv="flat")
    rocks_round(stone, rng, 12, 0.5, 1.1, 6.0)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("cliff_falls", opts, budget=3000, keep_origin=True)


def frozen_falls():
    k.empty_scene()
    rng = random.Random(83)
    ice = k.material("ice", "#D8EEF8", "glass", rough=0.15, alpha=0.92, emit="#9CCFE8", emit_strength=0.15)
    ice_deep = k.material("ice_deep", "#A9D6EE", "glass", rough=0.1, alpha=0.95, emit="#6FAFD6", emit_strength=0.2)
    snow = k.material("snow", "#F6F9FC", "stone", rough=0.9)
    # the frozen sheet: columns of ice, side by side, thicker at their feet
    n = 9
    for i in range(n):
        x = -FALL_W / 2 + FALL_W * (i + 0.5) / n
        h = FALL_H - rng.uniform(0, 2.5)
        r = rng.uniform(0.45, 0.62)
        k.cylinder(r, h, ice if i % 2 else ice_deep, at=(x, -0.4 - rng.uniform(0, 0.4), h / 2), sides=7, radius_top=r * 0.55)
    # icicles hanging from the top edge
    for i in range(14):
        x = -FALL_W / 2 - 0.5 + (FALL_W + 1) * (i + 0.5) / 14
        L = rng.uniform(1.5, 4.0)
        k.cylinder(0.25, L, ice, at=(x, -0.9, FALL_H - L / 2), sides=6, radius_top=0.0, rot=(math.pi, 0, 0))
    # the frozen pool, chunks of ice and snow round it
    k.lathe([(5.5, 0.15), (0.0, 0.15)], ice_deep, at=(0, -3.0, 0), sides=24, uv="flat")
    for i in range(10):
        a = rng.uniform(0, 2 * math.pi)
        d = rng.uniform(3.5, 6.0)
        k.box((rng.uniform(0.6, 1.3),) * 3, ice if i % 2 else snow, at=(math.cos(a) * d, -3.0 + math.sin(a) * d * 0.6, 0.3), rot=(rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 3)), segments=1)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("frozen_falls", opts, budget=3000, keep_origin=True)


def ice_crystals():
    k.empty_scene()
    rng = random.Random(85)
    crystal = k.material("crystal", "#BFE6FA", "glass", rough=0.08, alpha=0.9, emit="#7CC7F0", emit_strength=0.6)
    crystal_pink = k.material("crystal_pink", "#E9C9F6", "glass", rough=0.08, alpha=0.9, emit="#C99BEB", emit_strength=0.5)
    for i, (x, y, h, lean) in enumerate(((0, 0, 4.0, 0), (1.3, 0.5, 2.6, 0.3), (-1.1, 0.6, 2.0, -0.35), (0.4, -1.1, 3.0, 0.2), (-0.6, -0.8, 1.5, -0.25), (1.2, -0.7, 1.2, 0.4))):
        r = h * 0.17
        mat = crystal_pink if i == 2 else crystal
        o = k.cylinder(r, h * 0.8, mat, at=(x, y, h * 0.4), sides=6, rot=(lean * 0.6, lean, 0))
        top = Vector((x, y, h * 0.4)) + o.matrix_world.to_3x3() @ Vector((0, 0, h * 0.4 + h * 0.1))
        k.cylinder(r, h * 0.2, mat, at=tuple(top), sides=6, radius_top=0.0, rot=(lean * 0.6, lean, 0))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("ice_crystals", opts, budget=1500, keep_origin=True)


watchtower()
cliff_falls()
frozen_falls()
ice_crystals()

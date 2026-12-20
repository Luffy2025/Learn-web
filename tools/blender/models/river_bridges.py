"""The River & Lake's stone bridges (the Explore world,
docs/design/EXPLORE_WORLD_PRD.md, stage 5), like the picture's white arched
bridges. A Model Script: see docs/BLENDER.md. Makes:

  river_bridge_12, river_bridge_18, river_bridge_24
      a flat stone road bridge 12, 18 or 24 m long and 4 m wide (a 3 m road
      between two walls 0.9 m high, waist height): cobbles on top at the
      road's own level (the land lays the road flat over the river, so you
      walk across on it), its sides pale stone, arches underneath down into
      the water (one every 6 m or so). kit.river_bridge_12 … (js/world/kits.js;
      where you can't walk: its two walls).

Its top is at the model's 0 (it stands on the road's level), the arches go
2.2 m down. Its length is along x. Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 river_bridges
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()
W = 2.0  # (half its width)
WALL_H, WALL_T = 0.9, 0.35
DEEP = 2.4  # (how far below the road its sides go: into the river bed)


def river_bridge(L):
    k.empty_scene()
    rng = random.Random(int(L))
    house = b.Builder(600 + int(L), plaster=(0.93, 0.91, 0.87), tag="bridge")
    stone = house.stone
    pale = house.plaster  # (the picture's bridges are pale, almost white)
    cap = k.material("bridge_cap", "#C9BCA6", "stone")
    c = k.Canvas(256)
    c.fill((0.45, 0.43, 0.41))
    for row in range(10):
        y = row * 25.6 + 12
        x = (row % 2) * 14 - 10
        while x < 270:
            w = rng.uniform(22, 30)
            g = rng.uniform(0.68, 0.82)
            c.oval(x + w / 2, y, w / 2 - 2, 11, (g, g * 0.97, g * 0.92), soft=3)
            x += w
    cobbles = k.picture_material("bridge_cobbles", c.image("bridge_cobbles"), cutout=False, rough=0.95)
    H = L / 2
    n = max(2, round(L / 6))  # (arches)
    span = L / n
    crown = -0.45  # (how high under the road the arches reach)

    def bottom(x):
        """The underside's height at x: arches between piers."""
        i = min(n - 1, int((x + H) / span))
        cx = -H + (i + 0.5) * span
        r = span / 2 - 0.45  # (the pier between two arches: 0.9 m)
        t = abs(x - cx) / r
        return -DEEP if t >= 1 else -DEEP + (crown + DEEP) * math.sqrt(1 - t * t)

    xs = sorted(set([-H + L * i / (n * 16) for i in range(n * 16 + 1)]))
    for x0, x1 in zip(xs, xs[1:]):
        b0, b1 = bottom(x0), bottom(x1)
        for y, flip in ((-W, False), (W, True)):  # (both sides, pale stone)
            pts = [(x0, y, b0), (x1, y, b1), (x1, y, 0), (x0, y, 0)]
            house.face(pts[::-1] if flip else pts, pale, 0.8)
        if b0 > -DEEP + 0.01 or b1 > -DEEP + 0.01:
            house.face([(x1, -W, b1), (x0, -W, b0), (x0, W, b0), (x1, W, b1)], stone, 0.7)  # (under the arches)
    house.face([(-H, -W + WALL_T, 0.02), (H, -W + WALL_T, 0.02), (H, W - WALL_T, 0.02), (-H, W - WALL_T, 0.02)], cobbles, 0.8)
    # the two walls, a cap along each, a post with a ball at each end
    for side in (-1, 1):
        y = side * (W - WALL_T / 2)
        house.walls(-H, H, y - WALL_T / 2, y + WALL_T / 2, 0, WALL_H, mat=pale, tile=0.8)
        k.box((L + 0.1, WALL_T + 0.12, 0.12), cap, at=(0, y, WALL_H + 0.06), segments=1)
        for x in (-H, H):
            k.box((0.5, 0.5, WALL_H + 0.35), cap, at=(x, y, (WALL_H + 0.35) / 2), bevel=0.04, segments=1)
            k.sphere(0.18, cap, at=(x, y, WALL_H + 0.5), segments=10, rings=6)
    # the ends of its sides, down to the river bed
    for x in (-H, H):
        house.face([(x, -W, -DEEP), (x, W, -DEEP), (x, W, 0), (x, -W, 0)][:: (1 if x > 0 else -1)], pale, 0.8)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("river_bridge_%d" % L, opts, budget=6000, keep_origin=True)


for L in (12, 18, 24):
    river_bridge(L)

"""Soft meadow grass (My Land redesign, Part 1 stage 1: docs/design/MY_LAND_PART1_PRD.md).
A Model Script: see docs/BLENDER.md. Makes:

  meadow_tuft       a low, dense clump: eighteen short, thin, arching blades (90 triangles)
  meadow_tuft_wide  a wider, flatter clump of twenty (100)
  meadow_tuft_tall  longer grass for the edges, by rocks, trees and fences, with
                    two seed stalks (about 70)
  meadow_tuft_far   the far-off grass (docs/ASSET_GUIDELINES.md section 9): the low clump's
                    look in five wide blades of three triangles each (15), drawn
                    bigger and fewer beyond about 20 to 30 m, where a blade is a few pixels

In place of the old tufts (grass_tuft, grass_tuft_tall: a few long blades, dark at
the foot, which read as hundreds of dark spikes). Their blades are light at the
foot, with only a gentle gradient to the tip, so the grass blends with the
painted ground. Their material is "leaves": the game gives them the land's
colours and makes them sway. Thousands are drawn: keep them small.

Build them:  tools\\blender\\make-model.ps1 meadow
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
rng = random.Random(23)


def blade_picture():
    """A blade's picture: a soft gradient, a little darker at the foot than the
    tip (not black), slightly darker edges and a faint lighter vein. Painted dark:
    the game brightens leaf pictures and tints them."""
    c = k.Canvas(64)
    size = c.size
    for y in range(size):
        t = y / (size - 1)
        foot, tip = (0.11, 0.17, 0.07), (0.17, 0.27, 0.1)
        row = [foot[i] + (tip[i] - foot[i]) * t ** 0.9 for i in range(3)]
        for x in range(size):
            e = abs(x / (size - 1) - 0.5) * 2  # (0 in the middle, 1 at the edges)
            shade = 1.0 - 0.15 * e * e + (0.06 if e < 0.07 else 0.0)
            c.img[y, x] = (row[0] * shade, row[1] * shade, row[2] * shade, 1.0)
    return c.image("meadow_blade")


def grass_material():
    # (solid, not see-through: there are thousands of tufts)
    return k.picture_material("leaves", blade_picture(), cutout=False)


def blade(leaves, angle, lean, tall, width, at=(0.0, 0.0)):
    """One soft blade: wide at its foot, tapering to a point, arching over as it
    rises (5 triangles)."""
    c, s = math.cos(angle), math.sin(angle)
    out = lean * tall
    ts = (0.0, 0.35, 0.7, 1.0)
    k.ribbon(
        [(at[0] + c * out * t * t, at[1] + s * out * t * t, tall * t * (2 - t)) for t in ts],  # (a smooth arch, no kink)
        [width, width * 0.85, width * 0.5, 0.0],
        leaves,
        side=(-s, c, 0),
    )


def clump(blades, spread, heights, lean, width):
    leaves = grass_material()
    for n in range(blades):
        a = n / blades * 2 * math.pi + rng.uniform(-0.5, 0.5)
        r = spread * math.sqrt(rng.random())
        at = (math.cos(a) * r, math.sin(a) * r)
        blade(leaves, a + rng.uniform(-0.6, 0.6), rng.uniform(*lean), rng.uniform(*heights), width * rng.uniform(0.8, 1.2), at)
    return leaves


# --- a low, dense clump -------------------------------------------------------
k.empty_scene()
clump(18, 0.06, (0.08, 0.15), (0.55, 1.05), 0.013)
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("meadow_tuft", opts, budget=92)

# --- a wider, flatter clump ---------------------------------------------------
k.empty_scene()
clump(20, 0.11, (0.06, 0.11), (0.7, 1.15), 0.012)
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("meadow_tuft_wide", opts, budget=102)

# --- longer grass, for the edges ----------------------------------------------
k.empty_scene()
leaves = clump(13, 0.05, (0.18, 0.32), (0.35, 0.7), 0.014)
# (two thin seed stalks, the same colour)
for a in (0.6, 3.4):
    c, s = math.cos(a), math.sin(a)
    k.ribbon([(0, 0, 0), (c * 0.03, s * 0.03, 0.24), (c * 0.06, s * 0.06, 0.36), (c * 0.075, s * 0.075, 0.42)], [0.007, 0.005, 0.016, 0.0], leaves, side=(-s, c, 0))
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("meadow_tuft_tall", opts, budget=78)

# --- far off: the low clump's look in a few wide blades ------------------------
k.empty_scene()
leaves = grass_material()
for n in range(5):
    a = n / 5 * 2 * math.pi + rng.uniform(-0.4, 0.4)
    c, s = math.cos(a), math.sin(a)
    r = 0.03
    tall = rng.uniform(0.1, 0.14)
    out = rng.uniform(0.5, 0.8) * tall
    pts = [(c * r * 0.3, s * r * 0.3, 0.0), (c * (r * 0.3 + out * 0.35), s * (r * 0.3 + out * 0.35), tall * 0.62), (c * (r * 0.3 + out), s * (r * 0.3 + out), tall)]
    k.ribbon(pts, [0.04, 0.028, 0.0], leaves, side=(-s, c, 0))
k.collide_none()  # (its collision, built in: docs/COLLISION.md)
k.finish("meadow_tuft_far", opts, budget=16)

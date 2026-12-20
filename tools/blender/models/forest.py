"""Things for the forest floor. A Model Script: see docs/BLENDER.md. Makes:

  mushrooms   three toadstools: two red with white spots, one brown
  log         a fallen log: bark, pale cut ends with rings, moss, two little mushrooms
  stump       a tree stump: lumpy roots, rings on top, a patch of moss
  reeds       reeds with cattails, for the edge of a pond or river

Grass-like parts ("leaves": the reeds' blades) take the island's colours; moss
stays mossy green. The game sizes them (js/world/nature.js).

Build them:  tools\\blender\\make-model.ps1 forest
"""

import math
import os
import random
import sys

from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def mushroom(at, tall, cap_r, cap_mat, stem_mat, spot_mat=None, spots=0, lean=0.0, turn=0.0, rng=None):
    """A toadstool standing at `at`: a pale stem and a domed cap (with spots)."""
    x, y, z = at
    sr = cap_r * 0.32
    k.lathe([(0, 0), (sr * 1.15, 0), (sr * 0.95, tall * 0.5), (sr * 0.8, tall), (0, tall)], stem_mat, at=(x, y, z), sides=6)
    # the cap: flat underneath, a soft dome on top
    zc = z + tall * 0.92
    hc = cap_r * 0.7
    k.lathe([(0, zc + 0.004), (cap_r, zc), (cap_r * 0.92, zc + hc * 0.45), (cap_r * 0.55, zc + hc * 0.88), (0, zc + hc)], cap_mat, at=(x, y, 0), sides=9)
    for n in range(spots):
        th = rng.uniform(0.3, 1.1)
        ph = rng.uniform(0, 2 * math.pi)
        nrm = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
        p = Vector((x, y, zc)) + Vector((nrm.x * cap_r * 0.97, nrm.y * cap_r * 0.97, nrm.z * hc * 1.02))
        k.lathe([(cap_r * 0.2, 0.0), (0, 0.006)], spot_mat, at=tuple(p), sides=5, rot=tuple(nrm.to_track_quat("Z", "Y").to_euler()))


# --- mushrooms ------------------------------------------------------------
k.empty_scene()
rng = random.Random(5)
red = k.material("cap_red", "#E2604F", "ceramic", rough=0.5)
brown = k.material("cap_brown", "#A9744C", "ceramic", rough=0.6)
stem = k.material("mushroom_stem", "#F4EAD8", "painted")
spot = k.material("spots", "#FFFDF6", "painted")
mushroom((0, 0, 0), 0.2, 0.13, red, stem, spot, spots=6, rng=rng)
mushroom((0.15, 0.06, 0), 0.12, 0.08, red, stem, spot, spots=4, rng=rng)
mushroom((-0.1, 0.12, 0), 0.09, 0.07, brown, stem, rng=rng)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("mushrooms", opts, budget=350)

# --- a fallen log ---------------------------------------------------------
k.empty_scene()
rng = random.Random(8)
# (painted bark and cut ends, like logs.py's)
bark = k.picture_material("bark", k.paint_bark("log_bark", 256, "#7A5236", "#4A311F", "#A27A54", seed=8, moss=0.3), cutout=False, rough=0.92, two_sided=False)
rings = k.picture_material("rings", k.paint_rings("log_rings", 256, seed=8), cutout=False, two_sided=False)
moss = k.material("moss", "#6E9E4C", "leaves", rough=0.95)
L, R = 1.6, 0.19
lying = (0, math.pi / 2, 0)  # (turned to lie along x)
k.lathe([(R, -L / 2), (R * 1.04, -L / 4), (R * 0.97, 0), (R * 1.03, L / 4), (R, L / 2)], bark, at=(0, 0, R), sides=12, wave=(7, 0.07), rot=lying)
for sx in (-1, 1):
    # the cut ends: rings of pale and darker wood, facing out
    k.cut_end((sx * (L / 2 + 0.002), 0, R), (sx, 0, 0), R * 0.97, rings, sides=12, seed=4 + sx)
# moss on top, a broken-off branch, two little mushrooms
for mx in (-0.4, 0.15, 0.5):
    k.sphere(0.13, moss, at=(mx, rng.uniform(-0.04, 0.04), R * 1.88), segments=7, rings=4, scale=(1.6, 1.0, 0.32))
k.cylinder(0.04, 0.22, bark, at=(-0.2, -0.18, R * 1.35), rot=(0.9, 0, 0.3), sides=6, radius_top=0.025)
mushroom((0.55, -0.17, 0), 0.08, 0.05, k.material("cap_brown", "#A9744C", "ceramic", rough=0.6), k.material("mushroom_stem", "#F4EAD8", "painted"), rng=rng)
mushroom((0.62, -0.13, 0), 0.06, 0.04, k.material("cap_brown", "#A9744C", "ceramic", rough=0.6), k.material("mushroom_stem", "#F4EAD8", "painted"), rng=rng)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("log", opts, budget=700)

# --- a tree stump ---------------------------------------------------------
k.empty_scene()
rng = random.Random(9)
bark = k.picture_material("bark", k.paint_bark("stump_bark", 256, "#7A5236", "#4A311F", "#A27A54", seed=9, moss=0.3), cutout=False, rough=0.92, two_sided=False)
rings = k.picture_material("rings", k.paint_rings("stump_rings", 256, seed=9), cutout=False, two_sided=False)
moss = k.material("moss", "#6E9E4C", "leaves", rough=0.95)
R, H = 0.26, 0.42
# roots spreading at the foot (the lobes), then up to the cut top
k.lathe([(0, 0), (R * 1.55, 0), (R * 1.15, 0.07), (R * 1.0, 0.18), (R * 0.97, H - 0.02), (R * 0.93, H)], bark, sides=15, wave=(5, 0.16))
# the top: a lobed rim of bark, the rings picture inside it
k.lathe([(R * 0.93, H), (R * 0.68, H + 0.004)], bark, sides=15, wave=(5, 0.16))
k.cut_end((0, 0, H + 0.004), (0, 0, 1), R * 0.7, rings, sides=15)
k.sphere(0.11, moss, at=(R * 0.9, -R * 0.7, 0.05), segments=7, rings=4, scale=(1.3, 1.1, 0.45))
k.sphere(0.1, moss, at=(-R * 0.95, R * 0.5, 0.06), segments=7, rings=4, scale=(1.4, 1.2, 0.5))
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("stump", opts, budget=500)

# --- reeds and cattails ---------------------------------------------------
k.empty_scene()
rng = random.Random(12)
leaves = k.material("leaves", "#FFFFFF", "leaves", two_sided=True)  # (white: the game colours it)
cattail = k.material("cattail", "#7B4E2E", "cloth", rough=0.9)
for n in range(10):
    a = n / 10 * 2 * math.pi + rng.uniform(-0.3, 0.3)
    c, s = math.cos(a), math.sin(a)
    tall = rng.uniform(0.6, 0.95)
    out = rng.uniform(0.08, 0.2)
    k.ribbon([(c * 0.03, s * 0.03, 0), (c * (0.03 + out * 0.4), s * (0.03 + out * 0.4), tall * 0.55), (c * (0.03 + out), s * (0.03 + out), tall)],
             [0.035, 0.025, 0.0], leaves, side=(-s, c, 0))
for n, (a, tall) in enumerate([(0.5, 1.05), (2.6, 0.92), (4.4, 0.98)]):
    c, s = math.cos(a) * 0.05, math.sin(a) * 0.05
    top = (c * 2.2, s * 2.2, tall)
    k.ribbon([(c, s, 0), top, (top[0] * 1.03, top[1] * 1.03, tall + 0.16)], [0.012, 0.01, 0.0], leaves, side=(-math.sin(a), math.cos(a), 0))
    # the brown cattail head, a little below the stalk's tip
    k.lathe([(0, 0), (0.022, 0.012), (0.026, 0.05), (0.022, 0.1), (0, 0.112)], cattail, at=(top[0], top[1], tall - 0.13), sides=6)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("reeds", opts, budget=200)

"""The cosy furniture set (Build: Furniture and Outdoors). A Model Script: see
docs/BLENDER.md. Cream, soft gold and pastels, rounded and plump (the art
style guide's cosy decorative furniture). Makes:

  cosy_armchair  a plump armchair: rolled arms, a pink seat cushion, a sage pillow, gold legs
  cosy_sofa      the loveseat to match: two cushions, two pillows
  cafe_table     a round marble-white table with a gold rim on a gold pedestal
  cafe_chair     a café chair: a round pink cushion, a curved gold back with spindles
  cosy_bed       a double bed: an arched cream headboard with gold trim, a lavender
                 checked quilt, pillows
  cosy_dresser   a cream dresser: sage drawers with gold knobs, an oak top, a vase of flowers
  picnic_table   a cream picnic table with gold scroll legs, a gingham cloth, benches

The game sizes them by their width (assets/world/registry.json), so only their
proportions matter. Materials with the same name are shared between these
files in the game (one material for all the cream, all the gold…), so a name
always means the same colour here.

Build them:  tools\\blender\\make-model.ps1 furniture
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()


def mats():
    return {
        "cream": k.material("cream", "#F3E8D6", "painted"),
        "fabric": k.material("cream_fabric", "#EFE3CF", "cloth"),
        "gold": k.material("gold", "gold", "metal"),
        "pink": k.material("cushion_pink", "#F2B6C4", "cloth"),
        "sage": k.material("cushion_sage", "#AFCDA8", "cloth"),
        "lavender": k.material("cushion_lavender", "#C6B8EA", "cloth"),
        "oak": k.material("oak", "oak", "wood"),
        "white": k.material("soft_white", "#FBF8F3", "cloth"),
    }


def check_picture(name, a, b, squares=8):
    """A gingham / checked fabric picture: two colours and where they cross."""
    c = k.Canvas(128)
    n = c.size
    for y in range(n):
        for x in range(n):
            u, v = (x * squares // n) % 2, (y * squares // n) % 2
            t = 0.0 if u == v == 0 else 1.0 if u == v == 1 else 0.5
            c.img[y, x] = (*[a[i] + (b[i] - a[i]) * t for i in range(3)], 1.0)
    return k.picture_material(name, c.image(name), cutout=False, rough=0.9)


def legs(m, w, d, h, inset=0.07, r=0.035, splay=0.0):
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.cylinder(r, h, m, at=(sx * (w / 2 - inset), sy * (d / 2 - inset), h / 2), sides=10, radius_top=r * 1.25,
                       rot=(sy * splay, -sx * splay, 0))


def pillow(m, at, size, tilt=(0.25, 0, 0)):
    k.box((size, size * 0.38, size), m, at=at, rot=tilt, bevel=size * 0.22, segments=3)


# --- the armchair and the loveseat -------------------------------------------------
def seat(name, width, cushions, budget):
    k.empty_scene()
    m = mats()
    D, LEG = 0.82, 0.14
    legs(m["gold"], width - 0.1, D - 0.1, LEG)
    k.box((width, D, 0.36), m["fabric"], at=(0, 0, LEG + 0.18), bevel=0.08, segments=3)            # the base
    k.box((width - 0.08, 0.2, 0.52), m["fabric"], at=(0, D / 2 - 0.12, LEG + 0.6), bevel=0.09, segments=3)  # the back
    for sx in (-1, 1):  # rolled arms
        k.box((0.17, D - 0.04, 0.3), m["fabric"], at=(sx * (width / 2 - 0.085), 0, LEG + 0.45), bevel=0.07, segments=3)
        k.cylinder(0.11, D - 0.02, m["fabric"], at=(sx * (width / 2 - 0.085), -0.0, LEG + 0.6), rot=(math.pi / 2, 0, 0), sides=16, bevel=0.03)
    cw = (width - 0.36) / cushions
    for n in range(cushions):
        x = -((cushions - 1) * cw) / 2 + n * cw
        k.box((cw - 0.02, D - 0.22, 0.15), m["pink"], at=(x, -0.06, LEG + 0.43), bevel=0.065, segments=3)       # seat cushion
        k.box((cw - 0.03, 0.16, 0.42), m["pink"], at=(x, D / 2 - 0.26, LEG + 0.72), rot=(-0.18, 0, 0), bevel=0.07, segments=3)  # back cushion
        for bz in (0.66, 0.8):  # little gold buttons (tufting)
            k.sphere(0.014, m["gold"], at=(x, D / 2 - 0.355, LEG + bz), segments=8, rings=5)
    pillow(m["sage"], (-(width / 2) + 0.36, D / 2 - 0.38, LEG + 0.65), 0.26, tilt=(0.3, 0, 0.25))
    if cushions > 1:
        pillow(m["lavender"], ((width / 2) - 0.36, D / 2 - 0.38, LEG + 0.65), 0.26, tilt=(0.3, 0, -0.25))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=40)


seat("cosy_armchair", 0.98, 1, 3000)
seat("cosy_sofa", 1.7, 2, 4500)

# --- the café table and chair ----------------------------------------------------------
k.empty_scene()
m = mats()
H = 0.74
k.lathe([(0, 0), (0.26, 0), (0.27, 0.02), (0.2, 0.05), (0.06, 0.1), (0.045, 0.3), (0.05, 0.5), (0.04, H - 0.08), (0.1, H - 0.05), (0, H - 0.05)], m["gold"], sides=24)
k.cylinder(0.44, 0.05, m["white"], at=(0, 0, H - 0.025), sides=40, bevel=0.015)
k.torus(0.44, 0.012, m["gold"], at=(0, 0, H - 0.03), sides=40, ring_sides=6)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cafe_table", opts, budget=2000)

SEAT = 0.46
k.empty_scene()
m = mats()
for sx in (-1, 1):
    for sy in (-1, 1):
        k.cylinder(0.016, SEAT, m["gold"], at=(sx * 0.17, sy * 0.17, SEAT / 2), rot=(sy * 0.08, -sx * 0.08, 0), sides=8, radius_top=0.02)
k.cylinder(0.24, 0.04, m["cream"], at=(0, 0, SEAT), sides=28, bevel=0.012)
k.cylinder(0.22, 0.07, m["pink"], at=(0, 0, SEAT + 0.05), sides=28, bevel=0.03)
back = [k.Vector((math.cos(t) * 0.22, 0.02 + math.sin(t) * 0.2, SEAT + 0.44 + math.sin(t) * 0.04)) for t in (math.radians(d) for d in range(20, 161, 20))]
k.tube(back, [0.02] * len(back), m["gold"], sides=8)
k.tube([back[0], back[0] + k.Vector((0, 0, -0.4))], [0.014, 0.014], m["gold"], sides=6)
k.tube([back[-1], back[-1] + k.Vector((0, 0, -0.4))], [0.014, 0.014], m["gold"], sides=6)
for i in (2, 3, 4, 5):
    k.tube([back[i], back[i] + k.Vector((0, 0, -0.4))], [0.009, 0.009], m["gold"], sides=6)
k.box((0.36, 0.05, 0.14), m["pink"], at=(0, 0.2, SEAT + 0.28), rot=(-0.15, 0, 0), bevel=0.024, segments=3)  # a little back cushion
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cafe_chair", opts, budget=2500)

# --- the bed ---------------------------------------------------------------------------
k.empty_scene()
m = mats()
quilt = check_picture("quilt_check", (0.78, 0.72, 0.93), (0.97, 0.95, 0.99), squares=10)
W, L = 1.5, 2.05
k.box((W, L, 0.26), m["oak"], at=(0, 0, 0.2), bevel=0.04, segments=2)                     # the frame
for sx in (-1, 1):
    for sy in (-1, 1):
        k.cylinder(0.04, 0.08, m["gold"], at=(sx * (W / 2 - 0.08), sy * (L / 2 - 0.08), 0.04), sides=10)
k.box((W - 0.1, L - 0.1, 0.2), m["white"], at=(0, 0.0, 0.42), bevel=0.07, segments=3)      # the mattress
k.box((W - 0.04, L * 0.62, 0.07), quilt, at=(0, -L * 0.17, 0.54), bevel=0.03, segments=2)  # the quilt
k.box((W - 0.02, 0.1, 0.09), quilt, at=(0, -L * 0.48, 0.47), bevel=0.04, segments=2)       # its folded edge over the end
for sx in (-1, 1):
    k.box((0.56, 0.34, 0.15), m["white"], at=(sx * 0.33, L / 2 - 0.3, 0.6), rot=(-0.25, 0, 0), bevel=0.07, segments=3)
pillow(m["pink"], (0.0, L / 2 - 0.5, 0.64), 0.3, tilt=(0.4, 0, 0.1))
# an arched headboard with gold trim, a low footboard
k.box((W, 0.08, 0.7), m["cream"], at=(0, L / 2 - 0.02, 0.62), bevel=0.03, segments=2)
top = k.cylinder(W / 2, 0.08, m["cream"], at=(0, L / 2 - 0.02, 0.97), rot=(math.pi / 2, 0, 0), sides=40, bevel=0.03)
top.scale = (1, 0.42, 1)  # (a gentle arch, not a half circle: the cylinder's y is up once it's turned)
arch = [k.Vector((math.cos(t) * (W / 2 - 0.07), L / 2 - 0.07, 0.95 + math.sin(t) * (W / 2) * 0.42 - 0.03)) for t in (math.radians(d) for d in range(0, 181, 12))]
k.tube(arch, [0.016] * len(arch), m["gold"], sides=6)
k.box((W, 0.07, 0.42), m["cream"], at=(0, -L / 2 + 0.02, 0.38), bevel=0.03, segments=2)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cosy_bed", opts, budget=5000)

# --- the dresser -----------------------------------------------------------------------
k.empty_scene()
m = mats()
rng = random.Random(4)
W, D, H = 1.0, 0.45, 0.78
for sx in (-1, 1):
    for sy in (-1, 1):
        k.cylinder(0.03, 0.08, m["gold"], at=(sx * (W / 2 - 0.07), sy * (D / 2 - 0.06), 0.04), sides=10, radius_top=0.022)
k.box((W, D, H - 0.08), m["cream"], at=(0, 0, 0.08 + (H - 0.08) / 2), bevel=0.03, segments=2)
k.box((W + 0.04, D + 0.04, 0.04), m["oak"], at=(0, 0, H + 0.02), bevel=0.012, segments=2)
for row in range(3):
    z = 0.2 + row * 0.2
    k.box((W - 0.1, 0.02, 0.16), m["sage"], at=(0, -D / 2 - 0.005, z), bevel=0.012, segments=2)
    for sx in (-1, 1):
        k.sphere(0.02, m["gold"], at=(sx * 0.2, -D / 2 - 0.03, z), segments=10, rings=6)
# a little vase of flowers on top
vase = k.material("vase_blue", "#A9C6EC", "ceramic")
k.lathe([(0, H + 0.04), (0.05, H + 0.04), (0.07, H + 0.1), (0.05, H + 0.17), (0.035, H + 0.2), (0.04, H + 0.22), (0, H + 0.22)], vase, at=(0.3, 0, 0), sides=16)
for n in range(5):
    a = n / 5 * 2 * math.pi
    top = k.Vector((0.3 + math.cos(a) * 0.05, math.sin(a) * 0.05, H + 0.34 + rng.uniform(0, 0.05)))
    k.tube([k.Vector((0.3, 0, H + 0.2)), top], [0.006, 0.005], k.material("stem", "#4C9A3E", "leaves"), sides=5)
    k.sphere(0.03, m["pink"] if n % 2 else m["lavender"], at=top, segments=8, rings=6, squash=0.8)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("cosy_dresser", opts, budget=3000)

# --- the picnic table (outdoors) -----------------------------------------------------
k.empty_scene()
m = mats()
cloth = check_picture("gingham_red", (0.86, 0.33, 0.36), (1.0, 0.97, 0.96), squares=12)
L, Dt, H = 1.5, 0.8, 0.74
k.box((L, Dt, 0.06), m["cream"], at=(0, 0, H - 0.03), bevel=0.02, segments=2)
k.box((L * 0.92, Dt + 0.06, 0.012), cloth, at=(0, 0, H + 0.006), bevel=0.004, segments=1)
for sy in (-1, 1):  # (the cloth hangs a little over the long edges)
    k.box((L * 0.92, 0.01, 0.09), cloth, at=(0, sy * (Dt / 2 + 0.035), H - 0.04), bevel=0.003, segments=1)
for sx in (-1, 1):
    x = sx * (L / 2 - 0.22)
    # a scroll leg: an S of gold curls, under the table and each bench
    for sy in (-1, 1):
        curl = [k.Vector((x, sy * (0.06 + 0.12 * (1 - math.cos(t)) * 0.5 + 0.1 * t / math.pi), H - 0.08 - 0.6 * t / math.pi + 0.06 * math.sin(t))) for t in (math.radians(d) for d in range(0, 181, 15))]
        k.tube(curl, [0.03] * len(curl), m["gold"], sides=8)
        k.sphere(0.04, m["gold"], at=curl[-1] + k.Vector((0, 0, -0.03)), segments=10, rings=6, squash=0.6)
    k.box((0.06, Dt * 0.7, 0.05), m["cream"], at=(x, 0, 0.04), bevel=0.02, segments=2)
for sy in (-1, 1):  # the benches
    y = sy * (Dt / 2 + 0.32)
    k.box((L, 0.32, 0.06), m["cream"], at=(0, y, 0.46), bevel=0.02, segments=2)
    k.box((L - 0.1, 0.28, 0.05), m["pink"], at=(0, y, 0.51), bevel=0.02, segments=2)
    for sx in (-1, 1):
        x = sx * (L / 2 - 0.22)
        leg = [k.Vector((x, y + 0.08 * math.sin(t), 0.43 - 0.4 * t / math.pi)) for t in (math.radians(d) for d in range(0, 181, 20))]
        k.tube(leg, [0.025] * len(leg), m["gold"], sides=8)
k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
k.finish("picnic_table", opts, budget=5000)

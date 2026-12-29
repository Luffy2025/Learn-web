"""The year's animal lanterns (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7f"): Lunar New Year's twelve
animals as the big paper lanterns put up for the festival, one a year: the centre of that year's banner, and the thing
for Build that the event's step 10 gives (an earned thing: decision 0012's `farm_event`). A Model Script: see
docs/BLENDER.md. One style for all twelve: a stylised figure of red and cream paper on a light gold frame, glowing
softly (its material only: never a light), gold trim, on a low dark wooden base. In proportion to the avatar (about
1.6 m: SIZES.md): about 0.8 to 1.15 m tall, the dragon about 1.6 m long; a prop's budget (ASSET_GUIDELINES.md: at most
3,000 triangles; stage 7h: one material of two tiny pictures, `k.painted_bands`: the four colours as painted bands, the
paper's glow, one draw, so each file stays small); collision built in (COLLISION.md).

References first (festival animal lanterns: paper on a wire frame, lit from inside, bold simple outlines, red with gold
and cream; each animal known by its outline from the side, its head turned a little toward you):

  event_zodiac_rat       Low and round, a pointed snout, big round cream ears, a long thin tail curling up behind.
  event_zodiac_ox        Broad and heavy on four thick legs, a short head, a cream muzzle, gold horns curving out and
                         up, a tufted tail.
  event_zodiac_tiger     Long and low on four legs, a big round head with small ears and a cream muzzle, dark stripes
                         round its body, its tail raised in a curve.
  event_zodiac_rabbit    Sitting up, round, two long upright ears (cream inside), a cream puff tail, cream front paws.
  event_zodiac_dragon    Long and coiling, held up on three gold posts: a wavy body tapering to the tail, a gold spine
                         of little spikes, a long head with gold horns and whiskers, a cream tail fin.
  event_zodiac_snake     Low, coiled in an S on its base, its head raised at the front, gold bands along it.
  event_zodiac_horse     Tall, mid-trot (a front leg lifted), a long neck and head, a cream mane and a flowing tail.
  event_zodiac_goat      Cream, a red and gold saddle cloth, gold horns curling back, a little beard, gold hooves.
  event_zodiac_monkey    Sitting and facing you, a cream face and ears, long arms on its knees, its tail curled up.
  event_zodiac_rooster   Upright on gold legs, a red comb and wattle, a gold beak, a cream wing, a tall fan of tail
                         feathers.
  event_zodiac_dog       Sitting and facing you, a cream snout, floppy ears, a gold collar, its tail curled over.
  event_zodiac_pig       Round and plump on short legs, a big cream snout, pointed ears, a curly tail.

Build them:  tools\\blender\\make-model.ps1 zodiac_lanterns   (ZODIAC_ONLY=pig,rat for a few while working on them)
"""

import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
ONLY = [x for x in os.environ.get("ZODIAC_ONLY", "").split(",") if x]
M = {}


def mats():
    M["red"] = k.material("zodiac_red_paper", "#D8392C", "cloth", rough=0.8, emit="#FF5A3A", emit_strength=0.55)
    M["cream"] = k.material("zodiac_cream_paper", "#F6E8C8", "cloth", rough=0.8, emit="#FFE6B0", emit_strength=0.4)
    M["gold"] = k.material("zodiac_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    M["dark"] = k.material("zodiac_dark_wood", "#3A2418", "painted", rough=0.7)


def ell(r, m, at, sc=(1, 1, 1), seg=11, rings=7, rot=(0, 0, 0)):
    return k.sphere(r, M[m], at=at, segments=seg, rings=rings, scale=sc, rot=rot)


def leg(at, h, r=0.05, m="red", hoof=True):
    """A straight leg from the base's top (z 0.09) up to `h`, a gold hoof ring at its foot."""
    x, y = at
    k.cylinder(r, h - 0.09, M[m], at=(x, y, 0.09 + (h - 0.09) / 2), sides=8)
    if hoof:
        k.cylinder(r * 1.15, 0.04, M["gold"], at=(x, y, 0.11), sides=8)


def base(length, width=0.42):
    """The low dark wooden base with its gold band (its top at 0.09)."""
    k.box((length, width, 0.09), M["dark"], at=(0, 0, 0.045), bevel=0.015, segments=1)
    k.box((length + 0.016, width + 0.016, 0.018), M["gold"], at=(0, 0, 0.05), bevel=0.004, segments=1)


def eyes(hx, hy, hz, dx=0.06, r=0.022, back=0.0):
    """Two dark eyes on the head's front-facing side (toward -y)."""
    for sx in (-1, 1):
        ell(r, "dark", (hx + sx * dx * 0.3 + back, hy - 0.02, hz), seg=8, rings=5)


def side_eyes(hx, hz, ry, r=0.022):
    """Eyes on both sides of a head seen from the side (its head at -x)."""
    for sy in (-1, 1):
        ell(r, "dark", (hx, sy * ry, hz), seg=8, rings=5)


def band(cx, cz, rx, ry, rz, x, m="dark", t=0.025):
    """A ring round an ellipsoid body (radii rx, ry, rz at cx, cz) at `x`: a stripe or a band."""
    f = max(0.0, 1 - ((x - cx) / rx) ** 2) ** 0.5
    ell(1.0, m, (x, 0, cz), sc=(t, ry * f * 1.04, rz * f * 1.04), seg=12, rings=6)


def turn_all(deg):
    """Turned about its up so its head comes a little toward you (-y), as Build shows things."""
    a = math.radians(deg)
    for o in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        x, y = o.location.x, o.location.y
        o.location = (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), o.location.z)
        o.rotation_euler.z += a


def done(name, deg=0):
    if deg:
        turn_all(deg)
    # (stage 7h: the four flat colours as one painted material, shared by all twelve)
    k.painted_bands("zodiac_lantern_paint", ["zodiac_red_paper", "zodiac_cream_paper", "zodiac_gold", "zodiac_dark_wood"])
    k.collide_parts(low=0.1, high=1.5, margin=0.03)
    k.finish("event_zodiac_" + name, opts, budget=3000)


# ----- the twelve -----

def rat():
    base(0.95, 0.4)
    cx, cz = 0.05, 0.36
    ell(0.27, "red", (cx, 0, cz), sc=(1.25, 0.85, 0.85))
    ell(0.2, "cream", (cx - 0.05, 0, cz - 0.08), sc=(1.1, 0.75, 0.55), seg=10, rings=6)  # (its belly)
    for x in (-0.08, 0.16):  # (the lantern's gold ribs)
        band(cx, cz, 0.3375, 0.2295, 0.2295, cx + x, m="gold", t=0.012)
    hx, hz = -0.32, 0.43
    ell(0.15, "red", (hx, 0, hz), sc=(1.2, 0.9, 0.9))
    k.cylinder(0.1, 0.16, M["red"], at=(hx - 0.2, 0, hz - 0.03), rot=(0, -math.pi / 2, 0), sides=10, radius_top=0.025)
    ell(0.025, "dark", (hx - 0.29, 0, hz - 0.03), seg=8, rings=5)  # (its nose)
    for sy in (-1, 1):
        ell(0.1, "cream", (hx + 0.06, sy * 0.1, hz + 0.14), sc=(0.35, 1, 1), seg=10, rings=6)
        ell(0.08, "red", (hx + 0.075, sy * 0.1, hz + 0.14), sc=(0.3, 1.15, 1.15), seg=10, rings=6)
        for x in (-0.18, 0.22):
            ell(0.05, "cream", (cx + x, sy * 0.12, 0.13), sc=(1.4, 0.8, 0.6), seg=8, rings=5)  # (its feet)
    side_eyes(hx - 0.08, hz + 0.04, 0.115)
    k.tube([(0.36, 0, 0.3), (0.52, 0, 0.36), (0.6, 0, 0.55), (0.55, 0, 0.75), (0.44, 0, 0.82)], [0.03, 0.025, 0.02, 0.015, 0.01], M["red"], sides=6)
    done("rat", 22)


def ox():
    base(1.05, 0.46)
    cx, cz = 0.06, 0.58
    ell(0.3, "red", (cx, 0, cz), sc=(1.55, 0.9, 0.85))
    for x in (-0.3, 0.38):
        for sy in (-1, 1):
            leg((cx + x, sy * 0.13), 0.42, r=0.065)
    band(cx, cz, 0.465, 0.27, 0.255, cx - 0.12, m="gold", t=0.03)  # (a gold harness band)
    hx, hz = -0.48, 0.66
    ell(0.17, "red", (hx, 0, hz), sc=(1.0, 0.95, 1.0))
    ell(0.11, "cream", (hx - 0.13, 0, hz - 0.07), sc=(0.9, 1.0, 0.8), seg=10, rings=6)  # (its muzzle)
    for sy in (-1, 1):
        ell(0.012, "dark", (hx - 0.22, sy * 0.04, hz - 0.06), seg=6, rings=4)  # (nostrils)
        k.tube([(hx + 0.02, sy * 0.12, hz + 0.12), (hx + 0.0, sy * 0.26, hz + 0.16), (hx - 0.06, sy * 0.33, hz + 0.27), (hx - 0.12, sy * 0.31, hz + 0.36)], [0.04, 0.032, 0.022, 0.01], M["gold"], sides=7)
        ell(0.06, "red", (hx + 0.06, sy * 0.19, hz + 0.05), sc=(0.5, 1.3, 0.6), seg=8, rings=5)  # (its ears)
    side_eyes(hx - 0.07, hz + 0.06, 0.14)
    k.tube([(cx + 0.46, 0, cz + 0.08), (cx + 0.55, 0, cz - 0.05), (cx + 0.57, 0, cz - 0.25)], [0.02, 0.018, 0.015], M["red"], sides=6)
    ell(0.045, "cream", (cx + 0.57, 0, cz - 0.3), sc=(0.8, 0.8, 1.4), seg=8, rings=5)
    done("ox", 22)


def tiger():
    base(1.1, 0.42)
    cx, cz, rx, ry, rz = 0.08, 0.52, 0.44, 0.22, 0.2
    ell(1.0, "red", (cx, 0, cz), sc=(rx, ry, rz), seg=14, rings=8)
    ell(1.0, "cream", (cx - 0.03, 0, cz - 0.08), sc=(rx * 0.8, ry * 0.8, rz * 0.55), seg=10, rings=6)  # (its belly)
    for x in (-0.16, -0.03, 0.1, 0.23, 0.36):
        band(cx, cz, rx, ry, rz, cx + x, t=0.022)
    for x in (-0.3, 0.32):
        for sy in (-1, 1):
            leg((cx + x, sy * 0.11), 0.42, r=0.055)
    hx, hz = -0.42, 0.66
    ell(0.18, "red", (hx, 0, hz), sc=(1.0, 1.0, 0.95))
    ell(0.1, "cream", (hx - 0.13, 0, hz - 0.06), sc=(0.9, 1.2, 0.75), seg=10, rings=6)  # (its muzzle)
    ell(0.025, "dark", (hx - 0.22, 0, hz - 0.02), seg=8, rings=5)  # (its nose)
    for sy in (-1, 1):
        ell(0.055, "red", (hx + 0.05, sy * 0.13, hz + 0.15), sc=(0.5, 1, 1), seg=8, rings=5)
        ell(0.035, "cream", (hx + 0.03, sy * 0.13, hz + 0.15), sc=(0.5, 1, 1), seg=8, rings=5)
    for z in (0.09, 0.14):
        k.box((0.12, 0.02, 0.018), M["dark"], at=(hx + 0.02, 0, hz + z), segments=1)  # (the stripes on its brow)
    side_eyes(hx - 0.1, hz + 0.06, 0.13)
    k.tube([(cx + 0.42, 0, cz + 0.05), (cx + 0.58, 0, cz + 0.12), (cx + 0.66, 0, cz + 0.3), (cx + 0.6, 0, cz + 0.45)], [0.035, 0.03, 0.025, 0.02], M["red"], sides=7)
    ell(0.03, "dark", (cx + 0.6, 0, cz + 0.46), seg=8, rings=5)
    done("tiger", 22)


def rabbit():
    base(0.75, 0.42)
    cx, cz = 0.08, 0.38
    ell(0.27, "red", (cx, 0, cz), sc=(1.05, 0.95, 1.1))
    ell(0.16, "cream", (cx - 0.14, 0, cz - 0.04), sc=(0.6, 0.95, 1.1), seg=10, rings=6)  # (its chest)
    band(cx, cz, 0.2835, 0.2565, 0.297, cx + 0.06, m="gold", t=0.012)  # (a gold rib)
    ell(0.08, "cream", (cx + 0.3, 0, cz - 0.1), seg=10, rings=6)  # (the puff tail)
    for sy in (-1, 1):
        ell(0.08, "red", (cx + 0.04, sy * 0.16, 0.16), sc=(1.6, 0.7, 0.7), seg=8, rings=5)  # (its back feet)
        ell(0.05, "cream", (cx - 0.24, sy * 0.08, 0.14), sc=(1.2, 0.8, 0.7), seg=8, rings=5)  # (its front paws)
    hx, hz = -0.14, 0.72
    ell(0.17, "red", (hx, 0, hz), sc=(1.05, 0.95, 0.95))
    ell(0.07, "cream", (hx - 0.13, 0, hz - 0.05), sc=(0.8, 1.1, 0.8), seg=8, rings=5)  # (its muzzle)
    ell(0.018, "dark", (hx - 0.19, 0, hz - 0.02), seg=6, rings=4)
    for sy in (-1, 1):
        ex = hx + (0.0 if sy < 0 else 0.1)
        ell(0.065, "red", (ex, sy * 0.08, hz + 0.27), sc=(0.55, 0.7, 2.7), seg=10, rings=6, rot=(-sy * 0.25, 0.3 if sy > 0 else 0.05, 0))
        ell(0.04, "cream", (ex - 0.03, sy * 0.08, hz + 0.27), sc=(0.5, 0.7, 2.7), seg=8, rings=5, rot=(-sy * 0.25, 0.3 if sy > 0 else 0.05, 0))
    side_eyes(hx - 0.08, hz + 0.05, 0.13)
    done("rabbit", 25)


def dragon():
    base(1.7, 0.36)
    pts, radii = [], []
    n = 22
    for i in range(n):
        t = i / (n - 1)
        x = -0.62 + 1.42 * t
        z = 0.72 + 0.15 * math.sin(t * math.pi * 2.2)
        y = 0.06 * math.sin(t * math.pi * 3.0)
        pts.append((x, y, z))
        radii.append(0.13 * (1 - 0.8 * t) + 0.012)
    k.tube(pts, radii, M["red"], sides=8)
    for i in range(2, n - 3, 2):  # (the gold spine's little spikes)
        x, y, z = pts[i]
        k.cylinder(0.035 * (1 - i / n) + 0.012, 0.08, M["gold"], at=(x, y, z + radii[i] + 0.03), sides=5, radius_top=0.002)
    for i in range(1, n - 2, 3):  # (cream belly scales under it)
        x, y, z = pts[i]
        ell(radii[i] * 0.85, "cream", (x, y - 0.01, z - radii[i] * 0.45), sc=(1.0, 0.9, 0.5), seg=8, rings=4)
    for x in (-0.4, 0.15, 0.6):  # (its three gold posts)
        i = min(range(n), key=lambda j: abs(pts[j][0] - x))
        k.cylinder(0.018, pts[i][2] - 0.09, M["gold"], at=(pts[i][0], pts[i][1], 0.09 + (pts[i][2] - 0.09) / 2), sides=6)
    tx, ty, tz = pts[-1]
    ell(0.09, "cream", (tx + 0.06, ty, tz + 0.03), sc=(1.0, 0.25, 0.8), seg=8, rings=5)  # (the tail fin)
    hx, hy, hz = -0.76, 0.0, 0.8
    ell(0.16, "red", (hx, hy, hz), sc=(1.35, 0.9, 0.85))
    ell(0.1, "cream", (hx - 0.17, hy, hz - 0.04), sc=(1.0, 1.0, 0.6), seg=10, rings=6)  # (its snout)
    ell(0.07, "red", (hx - 0.14, hy, hz - 0.13), sc=(1.4, 0.9, 0.5), seg=8, rings=5)  # (its jaw)
    for sy in (-1, 1):
        k.tube([(hx + 0.08, sy * 0.06, hz + 0.1), (hx + 0.17, sy * 0.1, hz + 0.24), (hx + 0.28, sy * 0.12, hz + 0.3)], [0.025, 0.018, 0.008], M["gold"], sides=6)  # (horns)
        k.tube([(hx - 0.24, sy * 0.05, hz - 0.02), (hx - 0.3, sy * 0.16, hz - 0.06), (hx - 0.26, sy * 0.28, hz - 0.14)], [0.01, 0.008, 0.005], M["gold"], sides=4)  # (whiskers)
        ell(0.045, "cream", (hx + 0.1, sy * 0.12, hz + 0.02), sc=(1.2, 0.4, 0.8), seg=8, rings=5)  # (its mane)
    side_eyes(hx - 0.06, hz + 0.07, 0.13, r=0.025)
    for sy in (-1, 1):  # (two little gold-clawed feet under its front)
        k.tube([(-0.5, sy * 0.06, 0.66), (-0.52, sy * 0.12, 0.52), (-0.58, sy * 0.13, 0.46)], [0.03, 0.025, 0.02], M["red"], sides=6)
        ell(0.03, "gold", (-0.6, sy * 0.13, 0.45), seg=6, rings=4)
    done("dragon", 15)


def snake():
    base(0.9, 0.7)
    pts, radii = [], []
    n = 30
    for i in range(n):
        t = i / (n - 1)
        a = -math.pi * 0.2 + t * math.pi * 3.0
        r = 0.3 - 0.2 * t
        x, y = r * math.cos(a), r * math.sin(a)
        z = 0.15 + 0.1 * t + (0.42 * max(0.0, t - 0.78) / 0.22) ** 1.3
        pts.append((x, y, z))
        radii.append(0.006 + 0.06 * min(1.0, t / 0.2) ** 0.7 * (1 - 0.3 * max(0.0, (t - 0.75) / 0.25)))
    pts[0] = (pts[0][0] + 0.06, pts[0][1] - 0.05, pts[0][2] - 0.02)  # (its tail's tip)
    k.tube(pts, radii, M["red"], sides=8)
    for i in range(3, n - 4, 4):  # (gold diamonds along its back)
        x, y, z = pts[i]
        ell(radii[i] * 0.55, "gold", (x, y, z + radii[i] * 0.85), sc=(1.0, 1.0, 0.35), seg=6, rings=4)
    for i in range(2, n - 3, 3):  # (its cream belly along its side)
        x, y, z = pts[i]
        ell(radii[i] * 0.8, "cream", (x, y, z - radii[i] * 0.5), sc=(1.0, 1.0, 0.4), seg=8, rings=4)
    hx, hy, hz = pts[-1]
    hx, hy, hz = hx - 0.04, hy - 0.06, hz + 0.02
    ell(0.1, "red", (hx, hy, hz), sc=(1.0, 1.45, 0.7))
    ell(0.06, "cream", (hx, hy - 0.08, hz - 0.03), sc=(1.1, 1.2, 0.5), seg=8, rings=5)
    k.tube([(hx, hy - 0.14, hz - 0.02), (hx, hy - 0.22, hz - 0.03), (hx + 0.02, hy - 0.26, hz - 0.05)], [0.008, 0.006, 0.004], M["gold"], sides=4)  # (its tongue)
    for sx in (-1, 1):
        ell(0.02, "dark", (hx + sx * 0.07, hy - 0.06, hz + 0.05), seg=6, rings=4)
    done("snake", 0)


def horse():
    base(1.05, 0.42)
    cx, cz = 0.05, 0.66
    ell(0.28, "red", (cx, 0, cz), sc=(1.5, 0.78, 0.78))
    for x in (-0.12, 0.14):  # (the lantern's gold ribs)
        band(cx, cz, 0.42, 0.2184, 0.2184, cx + x, m="gold", t=0.012)
    for x, sy, lift in ((-0.28, -1, True), (-0.28, 1, False), (0.32, -1, False), (0.32, 1, False)):
        if lift:
            k.tube([(cx + x, sy * 0.1, cz - 0.1), (cx + x - 0.12, sy * 0.1, 0.42), (cx + x - 0.06, sy * 0.1, 0.3)], [0.045, 0.04, 0.036], M["red"], sides=8)
            k.cylinder(0.044, 0.04, M["gold"], at=(cx + x - 0.055, sy * 0.1, 0.285), rot=(0, 0.5, 0), sides=8)
        else:
            leg((cx + x, sy * 0.1), cz - 0.1, r=0.045)
    k.tube([(cx - 0.34, 0, cz + 0.08), (cx - 0.46, 0, cz + 0.28), (cx - 0.52, 0, cz + 0.4)], [0.12, 0.1, 0.085], M["red"], sides=8)  # (its neck)
    hx, hz = cx - 0.62, cz + 0.4
    ell(0.1, "red", (hx, 0, hz), sc=(1.9, 0.8, 0.95), rot=(0, 0.45, 0))
    ell(0.06, "cream", (hx - 0.15, 0, hz - 0.07), sc=(1.0, 1.1, 0.8), seg=8, rings=5)  # (its muzzle)
    for sy in (-1, 1):
        k.cylinder(0.035, 0.1, M["red"], at=(hx + 0.08, sy * 0.05, hz + 0.12), sides=6, radius_top=0.005)  # (ears)
    for i in range(6):  # (the cream mane down its neck)
        t = i / 5
        ell(0.05, "cream", (cx - 0.5 + 0.18 * t + 0.03, 0, cz + 0.48 - 0.36 * t), sc=(0.8, 0.5, 1.2), seg=8, rings=4)
    side_eyes(hx - 0.03, hz + 0.04, 0.075)
    k.tube([(cx + 0.4, 0, cz + 0.08), (cx + 0.55, 0, cz + 0.05), (cx + 0.63, 0, cz - 0.12), (cx + 0.62, 0, cz - 0.3)], [0.05, 0.06, 0.05, 0.025], M["cream"], sides=8)  # (the flowing tail)
    done("horse", 22)


def goat():
    base(0.95, 0.42)
    cx, cz = 0.06, 0.56
    ell(0.26, "cream", (cx, 0, cz), sc=(1.5, 0.85, 0.85))
    band(cx, cz, 0.39, 0.221, 0.221, cx - 0.1, m="gold", t=0.013)  # (the lantern's gold ribs)
    band(cx, cz, 0.39, 0.221, 0.221, cx + 0.14, m="gold", t=0.013)
    for x in (-0.24, 0.3):
        for sy in (-1, 1):
            leg((cx + x, sy * 0.1), 0.4, r=0.042, m="cream")
    hx, hz = -0.38, 0.8
    k.tube([(cx - 0.3, 0, cz + 0.06), (hx + 0.06, 0, hz - 0.06)], [0.09, 0.07], M["cream"], sides=8)  # (its neck)
    ell(0.13, "cream", (hx, 0, hz), sc=(1.35, 0.8, 0.85), rot=(0, 0.35, 0))
    k.torus(0.085, 0.03, M["red"], at=(cx - 0.31, 0, cz + 0.1), rot=(0, 1.0, 0), sides=12, ring_sides=5)  # (a red collar)
    ell(0.035, "gold", (cx - 0.38, 0, cz + 0.02), seg=8, rings=5)  # (its gold bell)
    ell(0.025, "dark", (hx - 0.17, 0, hz - 0.06), seg=6, rings=4)
    k.cylinder(0.035, 0.12, M["cream"], at=(hx - 0.1, 0, hz - 0.15), sides=6, radius_top=0.004)  # (its beard)
    for sy in (-1, 1):
        pts = []
        for i in range(8):  # (horns sweeping up and back in an arc)
            a = i / 7 * math.pi * 0.85
            pts.append((hx + 0.04 + 0.2 * (1 - math.cos(a)) * 0.9, sy * (0.05 + 0.05 * i / 7), hz + 0.08 + 0.16 * math.sin(a)))
        k.tube(pts, [0.032 - 0.026 * i / 7 for i in range(8)], M["gold"], sides=6)
        ell(0.05, "cream", (hx + 0.03, sy * 0.12, hz + 0.02), sc=(1.4, 0.8, 0.45), seg=8, rings=4)  # (its ears)
    side_eyes(hx - 0.06, hz + 0.03, 0.095)
    ell(0.05, "cream", (cx + 0.4, 0, cz + 0.12), sc=(0.8, 0.6, 1.2), seg=8, rings=5)  # (a short tail)
    done("goat", 22)


def monkey():
    base(0.7, 0.5)
    cz = 0.4
    ell(0.22, "red", (0.02, 0.04, cz), sc=(0.95, 0.85, 1.15))
    ell(0.14, "cream", (0.02, -0.08, cz - 0.02), sc=(0.85, 0.5, 1.05), seg=10, rings=6)  # (its tummy)
    for sx in (-1, 1):
        k.tube([(sx * 0.1, -0.04, 0.2), (sx * 0.15, -0.2, 0.25), (sx * 0.12, -0.27, 0.13)], [0.06, 0.055, 0.045], M["red"], sides=8)  # (legs, knees up)
        ell(0.05, "cream", (sx * 0.12, -0.29, 0.12), sc=(0.9, 1.3, 0.6), seg=8, rings=5)  # (feet)
        k.tube([(sx * 0.17, 0.02, 0.58), (sx * 0.23, -0.06, 0.44), (sx * 0.17, -0.18, 0.3)], [0.05, 0.045, 0.04], M["red"], sides=8)  # (arms)
        ell(0.045, "cream", (sx * 0.15, -0.21, 0.28), sc=(1.0, 1.0, 0.8), seg=8, rings=5)  # (hands on its knees)
    hz = 0.8
    ell(0.17, "red", (0.0, 0.02, hz), sc=(1.05, 0.95, 0.95))
    ell(0.12, "cream", (0.0, -0.1, hz - 0.02), sc=(1.05, 0.45, 0.9), seg=10, rings=6)  # (its face)
    ell(0.06, "cream", (0.0, -0.15, hz - 0.07), sc=(1.2, 0.8, 0.7), seg=8, rings=5)  # (its muzzle)
    for sx in (-1, 1):
        ell(0.07, "cream", (sx * 0.18, 0.02, hz + 0.02), sc=(0.45, 0.7, 1.0), seg=8, rings=5)  # (ears)
        ell(0.022, "dark", (sx * 0.045, -0.17, hz + 0.03), seg=6, rings=4)
    pts = []
    for i in range(9):  # (its tail curling up behind and round)
        t = i / 8
        a = t * math.pi * 1.6
        pts.append((0.16 + 0.12 * math.sin(a), 0.24 - 0.04 * t, 0.2 + 0.4 * t + 0.08 * math.cos(a)))
    k.tube(pts, [0.035 - 0.02 * i / 8 for i in range(9)], M["red"], sides=6)
    done("monkey", 0)


def rooster():
    base(0.75, 0.42)
    cx, cz = 0.0, 0.62
    leg((-0.04, -0.06), 0.46, r=0.022, m="gold", hoof=False)
    leg((0.04, 0.06), 0.46, r=0.022, m="gold", hoof=False)
    for sy in (-1, 1):
        k.box((0.12, 0.04, 0.02), M["gold"], at=(-0.04 if sy < 0 else 0.04, sy * 0.06, 0.1), segments=1)
    ell(0.22, "red", (cx, 0, cz), sc=(1.2, 0.8, 0.95))
    for sy in (-1, 1):
        ell(0.13, "cream", (cx + 0.04, sy * 0.15, cz + 0.02), sc=(1.4, 0.35, 0.8), seg=10, rings=6, rot=(0, -0.3, 0))  # (wings)
    hx, hz = -0.2, 0.92
    k.tube([(cx - 0.12, 0, cz + 0.12), (hx + 0.02, 0, hz - 0.08)], [0.1, 0.075], M["red"], sides=8)
    ell(0.1, "red", (hx, 0, hz), sc=(1.1, 0.85, 1.0))
    k.cylinder(0.035, 0.09, M["gold"], at=(hx - 0.13, 0, hz - 0.01), rot=(0, -math.pi / 2, 0), sides=6, radius_top=0.003)  # (beak)
    for i in range(4):  # (the comb)
        ell(0.04, "red", (hx - 0.06 + 0.05 * i, 0, hz + 0.1 + 0.02 * math.sin(i * 1.3)), sc=(0.8, 0.5, 1.2), seg=8, rings=4)
    ell(0.035, "red", (hx - 0.09, 0, hz - 0.1), sc=(0.7, 0.5, 1.3), seg=8, rings=4)  # (wattle)
    side_eyes(hx - 0.04, hz + 0.03, 0.08, r=0.018)
    for i, (a, m) in enumerate(((0.15, "gold"), (0.45, "cream"), (0.75, "red"), (1.05, "cream"), (1.35, "gold"))):
        r = 0.42
        tip = (cx + 0.2 + r * math.sin(a) * 0.8, 0.0, cz + 0.05 + r * math.cos(a))
        mid = (cx + 0.2 + r * 0.6 * math.sin(a + 0.25) * 0.8, 0.0, cz + 0.12 + r * 0.6 * math.cos(a + 0.25))
        k.tube([(cx + 0.18, 0, cz + 0.02), mid, tip], [0.05, 0.04, 0.012], M[m], sides=6)  # (the tail's fan)
    done("rooster", 20)


def dog():
    base(0.7, 0.5)
    cz = 0.4
    ell(0.22, "red", (0.0, 0.06, cz), sc=(0.9, 0.95, 1.15))
    ell(0.13, "cream", (0.0, -0.08, cz + 0.02), sc=(0.85, 0.5, 1.1), seg=10, rings=6)  # (its chest)
    for sx in (-1, 1):
        leg((sx * 0.09, -0.1), 0.42, r=0.045)
        ell(0.05, "cream", (sx * 0.09, -0.14, 0.12), sc=(1.0, 1.4, 0.6), seg=8, rings=5)  # (front paws)
        ell(0.1, "red", (sx * 0.15, 0.12, 0.2), sc=(0.8, 1.4, 0.75), seg=10, rings=6)  # (haunches)
    k.torus(0.13, 0.025, M["gold"], at=(0.0, 0.0, 0.62), rot=(0.25, 0, 0), sides=14, ring_sides=5)  # (its collar)
    ell(0.04, "gold", (0.0, -0.13, 0.57), seg=8, rings=5)  # (a gold tag)
    hz = 0.8
    ell(0.16, "red", (0.0, 0.0, hz), sc=(1.0, 0.95, 0.95))
    ell(0.08, "cream", (0.0, -0.15, hz - 0.05), sc=(1.1, 1.2, 0.8), seg=10, rings=6)  # (its snout)
    ell(0.028, "dark", (0.0, -0.24, hz - 0.03), seg=8, rings=5)  # (its nose)
    for sx in (-1, 1):
        ell(0.07, "red", (sx * 0.15, 0.02, hz - 0.02), sc=(0.45, 0.7, 1.5), seg=8, rings=5, rot=(0, sx * 0.3, 0))  # (floppy ears)
        ell(0.022, "dark", (sx * 0.06, -0.13, hz + 0.04), seg=6, rings=4)
    pts = []
    for i in range(7):  # (its tail curled over its back)
        t = i / 6
        a = t * math.pi * 1.3
        pts.append((0.08 * math.sin(a), 0.26 + 0.08 * math.sin(a), 0.3 + 0.22 * t + 0.06 * math.cos(a)))
    k.tube(pts, [0.05 - 0.03 * i / 6 for i in range(7)], M["red"], sides=6)
    done("dog", 0)


def pig():
    base(0.95, 0.46)
    cx, cz = 0.04, 0.42
    ell(0.3, "red", (cx, 0, cz), sc=(1.3, 0.95, 0.95))
    ell(0.22, "cream", (cx - 0.02, 0, cz - 0.11), sc=(1.25, 0.85, 0.45), seg=10, rings=6)  # (its belly)
    for x in (-0.22, 0.26):
        for sy in (-1, 1):
            leg((cx + x, sy * 0.13), 0.2, r=0.06)
    for x in (-0.06, 0.18):  # (the lantern's gold ribs)
        band(cx, cz, 0.39, 0.285, 0.285, cx + x, m="gold", t=0.012)
    hx, hz = -0.36, 0.5
    ell(0.19, "red", (hx, 0, hz), sc=(1.0, 1.0, 0.95))  # (its head)
    k.cylinder(0.09, 0.1, M["cream"], at=(hx - 0.2, 0, hz - 0.03), rot=(0, math.pi / 2, 0), sides=12)  # (its snout)
    for sy in (-1, 1):
        ell(0.018, "dark", (hx - 0.255, sy * 0.035, hz - 0.03), seg=6, rings=4)  # (nostrils)
        k.cylinder(0.06, 0.12, M["red"], at=(hx + 0.04, sy * 0.11, hz + 0.2), rot=(sy * 0.35, -0.3, 0), sides=6, radius_top=0.01)  # (ears)
        ell(0.022, "dark", (hx - 0.13, sy * 0.1, hz + 0.07), seg=6, rings=4)
    pts = []
    for i in range(9):  # (its curly tail)
        a = i / 8 * math.pi * 2.4
        pts.append((cx + 0.39 + 0.025 * i / 8 + 0.04 * math.cos(a) - 0.04, 0.04 * math.sin(a), cz + 0.12 + 0.05 * i / 8))
    k.tube(pts, [0.018] * 9, M["red"], sides=5)
    ell(0.06, "gold", (cx + 0.05, 0, cz + 0.29), sc=(1.0, 1.0, 0.3), seg=10, rings=4)  # (a gold coin on its back)
    done("pig", 22)


ALL = [("rat", rat), ("ox", ox), ("tiger", tiger), ("rabbit", rabbit), ("dragon", dragon), ("snake", snake), ("horse", horse), ("goat", goat), ("monkey", monkey), ("rooster", rooster), ("dog", dog), ("pig", pig)]
for name, make in ALL:
    if ONLY and name not in ONLY:
        continue
    k.empty_scene()
    mats()
    make()

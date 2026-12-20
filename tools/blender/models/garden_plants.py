"""Garden plants for flower beds (My Land redesign, Part 1 stage 5:
docs/design/MY_LAND_PART1_PRD.md). A Model Script: see docs/BLENDER.md. Makes:

  plant_lavender     grey-green leaves with lavender spikes
  plant_rose         a small rose bush with dusty pink roses
  plant_grass        an ornamental grass: arching blades, soft cream plumes
  plant_daisy        a low cushion of leaves with white daisies
  plant_groundcover  a low creeping mat of small leaves and tiny flowers
  plant_foxglove     tall pink flower spires over a rosette of leaves

Each is about 70 to 200 triangles: flower beds are made of many of them. Leaves
use the material "leaves" (the game colours them with the land's greens, and
they sway); flowers keep their own painted colours, from the brief's palette
(lavender #A39AC1, dusty pink #D4A1A5, soft yellow #E3D9AC, cream #EEE4D2).
Flowers and spikes are painted pictures on small crossed cards.

Build them:  tools\\blender\\make-model.ps1 garden_plants
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi


def lin(hex_colour, light=1.0):
    """A palette colour (#RRGGBB) as 0…1 linear values, made lighter or darker."""
    r, g, b = (int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5))
    return tuple(min(1.0, (c ** 2.2) * light) for c in (r, g, b))


# --- pictures ------------------------------------------------------------------------------

def leaves_picture(name, seed, small=False):
    """A cluster of soft rounded leaves (painted dark: the game brightens and colours it)."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    m = c.size / 2
    for _ in range(16 if small else 11):
        a = rng.uniform(0, TAU)
        start = c.size * rng.uniform(0.0, 0.18)
        L = c.size * (rng.uniform(0.18, 0.26) if small else rng.uniform(0.26, 0.36))
        t = rng.uniform(0.85, 1.15)
        c.leaf(m + math.cos(a) * start, m + math.sin(a) * start, a, L, L * 0.55, (0.07 * t, 0.14 * t, 0.06 * t), (0.14 * t, 0.26 * t, 0.1 * t))
    return c.image(name)


def spike_picture(name, colour, seed, bells=False, aspect=1.0):
    """A flower spike: florets packed along a short stalk, smaller at the tip, the
    whole spike a soft tapering cone (not a strip of equal width).
    aspect: the card's width over its height; the florets are painted squashed by it, so
    they come out round on a tall, thin card."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    s = c.size
    c.stroke(s / 2, s * 0.98, s / 2, s * 0.1, 2.0 * c.s, 1.2 * c.s, lin("#6E7F55", 0.9))
    n = 16 if bells else 22
    for i in range(n):
        t = i / (n - 1)
        y = s * (0.9 - t * 0.8)
        r = s * (0.22 if bells else 0.2) * (1.0 - 0.6 * t)
        for side in ((-1, 1) if bells else (-1, 0, 1)):
            x = s / 2 + side * r * rng.uniform(0.35, 0.7)
            shade = rng.uniform(0.95, 1.25) * (1.0 + 0.15 * t)
            if bells:
                # (a bell hanging to one side, with its pale speckled mouth)
                c.oval(x, y, r * 0.7, r * 0.95 * aspect, lin(colour, shade), angle=0.0)
                c.oval(x + side * r * 0.25, y + r * 0.3 * aspect, r * 0.28, r * 0.28 * aspect, lin("#F6ECEC", 1.0))
            else:
                c.oval(x, y, r * 0.6, r * 0.6 * aspect, lin(colour, shade))
    return c.image(name)


def flower_picture(name, petals, centre, n_petals, seed, cupped=False):
    """One flower seen from the front: petals round a centre (a rose: cupped rings)."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    m = c.size / 2
    if cupped:
        for ring, (rad, light) in enumerate(((0.46, 1.05), (0.34, 0.95), (0.22, 0.82), (0.11, 0.7))):
            for q in range(7 - ring):
                a = q / (7 - ring) * TAU + rng.uniform(-0.2, 0.2) + ring * 0.4
                c.oval(m + math.cos(a) * rad * m * 0.35, m + math.sin(a) * rad * m * 0.35, rad * m * 0.75, rad * m * 0.55, lin(petals, light * rng.uniform(0.95, 1.05)), angle=a)
        return c.image(name)
    for q in range(n_petals):
        a = q / n_petals * TAU + rng.uniform(-0.08, 0.08)
        c.leaf(m, m, a, m * 0.9, m * 0.34, lin(petals, 0.88), lin(petals, 1.0), vein=False)
    c.disc(m, m, m * 0.2, lin(centre))
    return c.image(name)


def plume_picture(name, seed):
    """A soft, feathery grass plume."""
    rng = random.Random(seed)
    c = k.Canvas(128)
    s = c.size
    for _ in range(40):
        y0 = rng.uniform(0.1, 0.85) * s
        x0 = s / 2 + rng.uniform(-0.12, 0.12) * s * (1 - y0 / s)
        a = -math.pi / 2 + rng.uniform(-0.6, 0.6)
        L = s * rng.uniform(0.08, 0.16)
        c.stroke(x0, y0, x0 + math.cos(a) * L, y0 + math.sin(a) * L, 3 * c.s, 1 * c.s, lin("#E3D9AC", rng.uniform(0.85, 1.05)))
    return c.image(name)


# --- building ------------------------------------------------------------------------------

def card(at, w, h, mat, turn, tilt=0.0):
    """A standing picture card (its foot at `at`), turned round the upright, leaning by `tilt`."""
    c, s = math.cos(turn), math.sin(turn)
    top = (at[0] + c * tilt * h, at[1] + s * tilt * h, at[2] + h)
    k.ribbon([at, top], [w, w], mat, side=(-s, c, 0))


def crossed(at, w, h, mat, turn, tilt=0.0):
    card(at, w, h, mat, turn, tilt)
    card(at, w, h, mat, turn + math.pi / 2, tilt)


def facing(at, size, mat, turn, up=0.6):
    """A flower card facing out and up (a flower head)."""
    c, s = math.cos(turn), math.sin(turn)
    # (a short card from just below the flower to just above, leaning out)
    base = (at[0] - c * size * 0.5 * up, at[1] - s * size * 0.5 * up, at[2] - size * 0.5)
    tip = (at[0] + c * size * 0.5 * up, at[1] + s * size * 0.5 * up, at[2] + size * 0.5)
    k.ribbon([base, tip], [size, size], mat, side=(-s, c, 0))


def lying(at, size, mat, turn, lift=0.0):
    """A card lying nearly flat (ground cover), tipped up a little at one end."""
    c, s = math.cos(turn), math.sin(turn)
    a = (at[0] - c * size / 2, at[1] - s * size / 2, at[2])
    b = (at[0] + c * size / 2, at[1] + s * size / 2, at[2] + lift)
    k.ribbon([a, b], [size, size], mat, side=(-s, c, 0))


def leafy_mound(rng, leaves, radius, height, count, size):
    """A soft mound of leaf cards: facing out and up over a squashed half-ball."""
    for _ in range(count):
        a = rng.uniform(0, TAU)
        rr = radius * math.sqrt(rng.uniform(0.05, 1.0))
        z = height * (1 - (rr / radius) ** 2) ** 0.5 * rng.uniform(0.6, 1.0)
        facing((math.cos(a) * rr, math.sin(a) * rr, z), size * rng.uniform(0.8, 1.2), leaves, a, up=1.2)


def blade(leaves, angle, lean, tall, width):
    c, s = math.cos(angle), math.sin(angle)
    out = lean * tall
    ts = (0.0, 0.35, 0.7, 1.0)
    k.ribbon([(c * out * t * t, s * out * t * t, tall * t * (2 - t)) for t in ts], [width, width * 0.85, width * 0.5, 0.0], leaves, side=(-s, c, 0))


def leaves_material(seed, small=False):
    return k.picture_material("leaves", leaves_picture("garden_leaves_%d" % seed, seed, small))


# --- the plants ----------------------------------------------------------------------------

def lavender():
    k.empty_scene()
    rng = random.Random(3)
    leaves = leaves_material(3, small=True)
    stalks = k.picture_material("leaves", k.Canvas(8).image("lavender_leaf_plain"), cutout=False)
    spikes = k.picture_material("petals_lavender", spike_picture("lavender_spike", "#A39AC1", 3, aspect=0.3))
    leafy_mound(rng, leaves, 0.2, 0.17, 14, 0.13)  # (a soft grey-green cushion)
    for n in range(20):
        a = n / 20 * TAU + rng.uniform(-0.25, 0.25)
        r = rng.uniform(0.03, 0.15)
        lean = rng.uniform(0.08, 0.3)
        h = rng.uniform(0.32, 0.46)
        foot = h * 0.42
        at = (math.cos(a) * (r + lean * foot), math.sin(a) * (r + lean * foot), foot)
        # (a thin stalk from the cushion up to its spike)
        k.ribbon([(math.cos(a) * r * 0.6, math.sin(a) * r * 0.6, 0.1), at], [0.008, 0.006], stalks, side=(-math.sin(a), math.cos(a), 0))
        card(at, 0.075, h * 0.58, spikes, a + math.pi / 2, tilt=lean)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_lavender", opts, budget=130)


def rose():
    k.empty_scene()
    rng = random.Random(5)
    leaves = leaves_material(5)
    roses = k.picture_material("petals_rose", flower_picture("rose_flower", "#E2B4B6", "#C4949A", 0, 5, cupped=True))
    leafy_mound(rng, leaves, 0.26, 0.48, 36, 0.17)
    for _ in range(20):
        a = rng.uniform(0, TAU)
        rr = rng.uniform(0.06, 0.25)
        z = 0.48 * (1 - (rr / 0.28) ** 2) ** 0.5 + rng.uniform(0.0, 0.05)
        facing((math.cos(a) * rr, math.sin(a) * rr, z), rng.uniform(0.11, 0.14), roses, a, up=1.4)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_rose", opts, budget=120)


def grass():
    k.empty_scene()
    rng = random.Random(7)
    leaves = k.picture_material("leaves", k.Canvas(8).image("grass_leaf_plain"), cutout=False)
    plumes = k.picture_material("petals_plume", plume_picture("grass_plume", 7))
    for n in range(26):
        blade(leaves, n / 26 * TAU + rng.uniform(-0.3, 0.3), rng.uniform(0.55, 1.0), rng.uniform(0.45, 0.7), 0.02)
    for n in range(7):
        a = n / 7 * TAU + rng.uniform(-0.3, 0.3)
        h = rng.uniform(0.55, 0.8)
        crossed((math.cos(a) * 0.08, math.sin(a) * 0.08, h * 0.55), 0.08, h * 0.45, plumes, a, tilt=0.25)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_grass", opts, budget=190)


def daisy():
    k.empty_scene()
    rng = random.Random(11)
    leaves = leaves_material(11, small=True)
    daisies = k.picture_material("petals_daisy", flower_picture("daisy_flower", "#F2EDE2", "#E3C45A", 13, 11))
    leafy_mound(rng, leaves, 0.2, 0.14, 22, 0.12)
    for _ in range(14):
        a = rng.uniform(0, TAU)
        rr = rng.uniform(0.0, 0.18)
        top = (math.cos(a) * rr, math.sin(a) * rr, rng.uniform(0.18, 0.28))
        # (a thin stem, and the flower on it facing up, tipped a little)
        k.ribbon([(top[0] * 0.5, top[1] * 0.5, 0.04), top], [0.005, 0.004], leaves, side=(-math.sin(a), math.cos(a), 0))
        lying(top, rng.uniform(0.06, 0.08), daisies, rng.uniform(0, TAU), lift=0.025)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_daisy", opts, budget=110)


def groundcover():
    k.empty_scene()
    rng = random.Random(13)
    leaves = leaves_material(13, small=True)
    tiny = k.picture_material("petals_tiny", flower_picture("tiny_flower", "#CDBFE0", "#E3D9AC", 5, 13))
    for _ in range(22):
        a = rng.uniform(0, TAU)
        rr = 0.3 * math.sqrt(rng.random())
        lying((math.cos(a) * rr, math.sin(a) * rr, rng.uniform(0.01, 0.04)), rng.uniform(0.1, 0.16), leaves, rng.uniform(0, TAU), lift=0.03)
    for _ in range(16):
        a = rng.uniform(0, TAU)
        rr = 0.28 * math.sqrt(rng.random())
        lying((math.cos(a) * rr, math.sin(a) * rr, 0.05), rng.uniform(0.03, 0.045), tiny, rng.uniform(0, TAU), lift=0.01)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_groundcover", opts, budget=80)


def foxglove():
    k.empty_scene()
    rng = random.Random(17)
    leaves = leaves_material(17)
    bells = k.picture_material("petals_foxglove", spike_picture("foxglove_spire", "#E2B3C2", 17, bells=True, aspect=0.2))
    leafy_mound(rng, leaves, 0.2, 0.16, 14, 0.17)
    for n in range(3):
        a = n / 3 * TAU + rng.uniform(-0.4, 0.4)
        h = rng.uniform(0.6, 0.8)
        at = (math.cos(a) * 0.07, math.sin(a) * 0.07, 0.1)
        # (three cards a spire, a third of a turn apart: round from every side, never a flat plank)
        for q in range(3):
            card(at, 0.15, h - 0.1, bells, a + q * TAU / 3, tilt=0.07)
    k.collide_none()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plant_foxglove", opts, budget=60)


lavender()
rose()
grass()
daisy()
groundcover()
foxglove()

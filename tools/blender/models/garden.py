"""Garden pieces: the rose arch and the flower beds (game ids kit.arch_roses,
kit.bed_tulips, kit.bed_lavender, kit.bed_sunflowers, kit.bed_hydrangea).
A Model Script: see docs/BLENDER.md. Makes several models:

  arch_roses      a white wooden trellis arch you walk through, a climbing
                  rose winding up both sides and over the top: leafy sprays,
                  pink and cream roses, a few petals fallen at its feet
  bed_tulips      a wooden planter box (planks, corner posts with caps, a
                  rim), soft soil, rows of tulips in pink, red, yellow, white
  bed_lavender    the same box with lavender clumps: grey-green leaves and
                  purple spikes
  bed_sunflowers  the same box with four tall sunflowers, big leaves
  bed_hydrangea   a round hydrangea bush, no box: broad leaves and big
                  heads of florets in blue, lilac and pink

Each is the same size as its code piece in js/world/kits.js, standing on
(0, 0, 0) in the middle of its tile (keep_origin), so the code piece's
"where you can't walk" still fits. The arch is built at the code piece's
size, then made 1.2 x bigger (2.6 m tall: docs/SIZES.md, an arch 2.4 to
3.2 m), so its posts are at x = ±0.56 (the code piece's bumps say the same):
the way through stays as wide as a doorway, and nothing hangs into it.

Materials keep their own colours (none is called "leaves" or "blooms":
kit pieces aren't coloured by the island).

Build them:  tools\\blender\\make-model.ps1 garden
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
UP = Vector((0, 0, 1))


def lin(hex_colour):
    """A colour for the Canvas (linear 0 to 1), from #RRGGBB."""
    return tuple(k.colour(hex_colour)[:3])


def facing(normal):
    """The rotation that turns +Z to `normal` (for a flower facing out)."""
    return tuple(Vector(normal).normalized().to_track_quat("Z", "Y").to_euler())


# ---------------------------------------------------------------------------
# Pictures

def paint_rose_leaves(name, size=256, seed=1):
    """A spray of rose leaves: small rounded leaflets in fives, on a few stalks
    from the middle, glossy mid green with lighter tips."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    dark, light = lin("#3C7E30"), lin("#8FCB55")
    stalks = [rng.uniform(0, 2 * math.pi) for _ in range(5)]
    for a in stalks:
        c.stroke(m, m, m + math.cos(a) * size * 0.36, m + math.sin(a) * size * 0.36, 5 * c.s, 2.5 * c.s, lin("#4A6B26"))
    for layer in range(2):
        for a in stalks:
            for t in (0.12, 0.2, 0.28, 0.36):
                for side in (-1, 1):
                    if t == 0.36 and side == 1:
                        side = 0  # (the leaflet at the end points straight on)
                    x = m + math.cos(a) * size * t
                    y = m + math.sin(a) * size * t
                    la = a + side * rng.uniform(0.7, 1.1)
                    L = size * rng.uniform(0.09, 0.12) * (1.15 if side == 0 else 1)
                    mix = rng.uniform(0, 1)
                    base = tuple(d + (l - d) * mix * 0.4 for d, l in zip(dark, light))
                    tip = tuple(d + (l - d) * (0.55 + mix * 0.45) for d, l in zip(dark, light))
                    if layer:
                        base, tip = tuple(v * 1.15 for v in base), tuple(v * 1.12 for v in tip)
                        x += rng.uniform(-6, 6) * c.s
                        y += rng.uniform(-6, 6) * c.s
                    c.leaf(x, y, la, L, L * 0.62, base, tip)
    return c.image(name)


def paint_hydrangea_leaves(name, size=256, seed=2):
    """Broad, toothed hydrangea leaves round the middle."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    dark, light = lin("#2E6A2C"), lin("#6FB04A")
    for layer in range(2):
        for i in range(7):
            a = i / 7 * 2 * math.pi + rng.uniform(-0.3, 0.3) + layer * 0.45
            L = size * rng.uniform(0.3, 0.4) * (0.85 if layer else 1)
            base = tuple(v * (1.1 if layer else 1) for v in dark)
            tip = tuple(v * rng.uniform(0.9, 1.1) for v in light)
            c.leaf(m, m, a, L, L * 0.62, base, tip)
    return c.image(name)


# ---------------------------------------------------------------------------
# Leaf cards (many little squares showing a leaf picture, in one mesh)

class Cards:
    def __init__(self, name, mat):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.name, self.mat = name, mat

    def card(self, p, normal, half, spin=0.0):
        n = Vector(normal).normalized()
        t1 = n.cross(UP if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
        t2 = n.cross(t1)
        t1, t2 = t1 * math.cos(spin) + t2 * math.sin(spin), -t1 * math.sin(spin) + t2 * math.cos(spin)
        p = Vector(p)
        corners = [p - t1 * half - t2 * half, p + t1 * half - t2 * half, p + t1 * half + t2 * half, p - t1 * half + t2 * half]
        f = self.bm.faces.new([self.bm.verts.new(q) for q in corners])
        for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
            loop[self.uv].uv = st

    def done(self):
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)


# ---------------------------------------------------------------------------
# Flowers

def rose(at, normal, size, mat, rng):
    """An open rose: a ring of wavy outer petals round a tighter cup, with a
    swirl of petals in the middle."""
    rot = facing(normal)
    s = size
    k.lathe([(0.12 * s, -0.05 * s), (0.6 * s, 0.05 * s), (1.0 * s, 0.32 * s), (1.05 * s, 0.5 * s)], mat, at=at, sides=8, wave=(4, 0.16), rot=rot)
    k.lathe([(0.1 * s, 0.0), (0.5 * s, 0.25 * s), (0.62 * s, 0.6 * s), (0.5 * s, 0.75 * s)], mat, at=at, sides=6, wave=(3, 0.2), rot=(rot[0], rot[1], rot[2] + rng.uniform(0, 1)))
    k.lathe([(0.0, 0.3 * s), (0.32 * s, 0.5 * s), (0.22 * s, 0.82 * s), (0.0, 0.7 * s)], mat, at=at, sides=4, rot=rot)


def tulip(at, tall, petal, stem, rng):
    """A tulip: a stem, two long leaves from its foot, a cup of six petals."""
    x, y, z = at
    lean = (rng.uniform(-0.012, 0.012), rng.uniform(-0.012, 0.012))
    top = (x + lean[0], y + lean[1], z + tall)
    k.tube([(x, y, z), (x + lean[0] * 0.4, y + lean[1] * 0.4, z + tall * 0.5), top], [0.006, 0.0055, 0.005], stem, sides=4)
    a0 = rng.uniform(0, math.pi)
    for a in (a0, a0 + math.pi + rng.uniform(-0.4, 0.4)):
        d = (math.cos(a), math.sin(a))
        L = tall * rng.uniform(0.6, 0.75)
        k.ribbon([(x, y, z), (x + d[0] * 0.02, y + d[1] * 0.02, z + L * 0.4), (x + d[0] * 0.035, y + d[1] * 0.035, z + L * 0.8), (x + d[0] * 0.06, y + d[1] * 0.06, z + L)],
                 [0.022, 0.03, 0.022, 0.0], stem, side=(-d[1], d[0], 0))
    tx, ty, tz = top
    turn = rng.uniform(0, 1)
    for n in range(6):
        a = n / 6 * 2 * math.pi + turn
        r = 1.0 if n % 2 == 0 else 0.8
        c, s = math.cos(a), math.sin(a)
        k.ribbon([(tx + c * 0.005, ty + s * 0.005, tz - 0.004), (tx + c * 0.026 * r, ty + s * 0.026 * r, tz + 0.016), (tx + c * 0.031 * r, ty + s * 0.031 * r, tz + 0.042), (tx + c * 0.022 * r, ty + s * 0.022 * r, tz + 0.068)],
                 [0.016, 0.036, 0.038, 0.02], petal, side=(-s, c, 0))


# ---------------------------------------------------------------------------
# The planter box (0.92 × 0.46, as in the code piece), returns the soil's height

def planter(tag):
    W, D = 0.92, 0.46
    wood = k.material("planter_wood", "#B4794A", "wood", rough=0.85)
    post = k.material("planter_post", "#8C5634", "wood", rough=0.85)
    soil = k.material("soil_" + tag, "#5E3F2A", "painted", rough=1.0)
    T = 0.03
    # planks: two up each side, a hair apart
    for z0 in (0.012, 0.112):
        h = 0.095
        for side in (-1, 1):
            k.box((W - 0.06, T, h), wood, at=(0, side * (D / 2 - T / 2), z0 + h / 2), bevel=0.008, segments=1)
            k.box((T, D - 0.06, h), wood, at=(side * (W / 2 - T / 2), 0, z0 + h / 2), bevel=0.008, segments=1)
    # corner posts with little caps
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = sx * (W / 2 - 0.025), sy * (D / 2 - 0.025)
            k.box((0.056, 0.056, 0.23), post, at=(px, py, 0.115), bevel=0.008, segments=1)
            k.pyramid(0.07, 0.035, post, at=(px, py, 0.2475))
    # a rim along the long sides, and the short ones
    for side in (-1, 1):
        k.box((W - 0.08, 0.06, 0.022), post, at=(0, side * (D / 2 - 0.02), 0.218), bevel=0.006, segments=1)
        k.box((0.06, D - 0.08, 0.022), post, at=(side * (W / 2 - 0.02), 0, 0.218), bevel=0.006, segments=1)
    # the soil: a soft lumpy top just under the rim
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=10, y_subdivisions=5, size=1)
    g = bpy.context.object
    g.scale = (W - 0.06, D - 0.06, 1)
    bpy.ops.object.transform_apply(scale=True)
    rng = random.Random(len(tag))
    for v in g.data.vertices:
        edge = abs(v.co.x) > (W - 0.07) / 2 or abs(v.co.y) > (D - 0.07) / 2
        v.co.z = 0.0 if edge else rng.uniform(0.004, 0.018)
    g.location = (0, 0, 0.19)
    g.data.materials.append(soil)
    return 0.2


# ---------------------------------------------------------------------------
# The rose arch

def arch_roses():
    k.empty_scene()
    rng = random.Random(11)
    white = k.material("arch_white", "#F6EFE2", "wood", rough=0.8)
    stone = k.material("arch_stone", "#C9C2B5", "stone", rough=0.95)
    vine = k.material("rose_vine", "#5A5A2C", "wood", rough=0.9)
    leaf = k.picture_material("rose_leaf", paint_rose_leaves("rose_leaf", 256, 5), rough=0.7)
    pinks = [k.material("rose_pink", "#F38DB0", "cloth", rough=0.65, two_sided=True), k.material("rose_cream", "#FBEDE2", "cloth", rough=0.65, two_sided=True)]

    R, H, Y = 0.47, 1.5, 0.11  # (posts' x, how high they go before the arch, their y either side)
    P = 0.05
    # four posts on little stone feet, rungs between them up each side
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((P, P, H), white, at=(sx * R, sy * Y, H / 2), bevel=0.008, segments=1)
            k.box((0.1, 0.1, 0.06), stone, at=(sx * R, sy * Y, 0.03), bevel=0.012, segments=1)
        for n in range(6):
            z = 0.25 + n * 0.23
            k.box((0.028, 2 * Y, 0.028), white, at=(sx * R, 0, z), bevel=0.005, segments=1)
        # a cross in the bottom bay
        L = math.hypot(2 * Y, 0.23)
        for d in (-1, 1):
            k.box((0.02, L, 0.02), white, at=(sx * R, 0, 0.25 + 0.115), rot=(d * math.atan2(0.23, 2 * Y), 0, 0))
    # the arch over the top: a flat curved band each side, slats across
    for sy in (-1, 1):
        pts = [(math.cos(a) * R, sy * Y, H + math.sin(a) * R) for a in (math.pi * i / 18 for i in range(19))]
        k.tube(pts, [0.032] * len(pts), white, sides=4, up=(0, 1, 0), name="arch_band")
    for i in range(1, 10):
        a = math.pi * i / 10
        x, z = math.cos(a) * R, H + math.sin(a) * R
        k.box((0.03, 2 * Y + 0.08, 0.022), white, at=(x, 0, z), rot=(0, -(a - math.pi / 2), 0), bevel=0.005, segments=1)
    # a little finial strip across the very top
    k.box((0.05, 2 * Y + 0.12, 0.03), white, at=(0, 0, H + R + 0.03), bevel=0.008, segments=1)

    # the climbing rose: two vines a side, winding up round the posts and over
    cards = Cards("rose_leaves", leaf)
    spots = []  # (place, which way is out) for roses

    def on_arch(t, sx):
        """A point along one side of the arch: t 0 at the ground to 1 at the top."""
        up = H / (H + math.pi * R / 2)  # (the share of the way that's the post)
        if t < up:
            return Vector((sx * R, 0, t / up * H)), Vector((sx, 0, 0))
        a = (1 - (t - up) / (1 - up)) * math.pi / 2
        out = Vector((math.cos(a) * sx, 0, math.sin(a)))
        return Vector((math.cos(a) * R * sx, 0, H + math.sin(a) * R)), out

    for sx in (-1, 1):
        for phase in (0.0, math.pi):
            path, radii = [], []
            steps = 34
            for i in range(steps + 1):
                t = i / steps
                p, out = on_arch(t, sx)
                wind = math.sin(t * 9 + phase) * 0.13
                q = p + Vector((0, wind, 0)) + out * (0.035 + 0.02 * math.cos(t * 9 + phase))
                path.append(tuple(q))
                radii.append(0.014 * (1 - t) + 0.005)
            k.tube(path, radii, vine, sides=5, name="vine")
            # leafy sprays all along it, thicker higher up
            for i in range(2, steps + 1):
                t = i / steps
                p, out = on_arch(t, sx)
                wind = math.sin(t * 9 + phase) * 0.13
                base = p + Vector((0, wind, 0)) + out * 0.05
                per = 1 if t < 0.35 else 2
                for _ in range(per):
                    side = Vector((0, rng.choice((-1, 1)), 0))
                    n = (out * rng.uniform(0.5, 1.0) + side * rng.uniform(0.3, 1.0) + UP * rng.uniform(0.0, 0.5)).normalized()
                    q = base + out * rng.uniform(0.0, 0.06) + Vector((0, rng.uniform(-0.06, 0.06), rng.uniform(-0.04, 0.04)))
                    cards.card(q, n, rng.uniform(0.075, 0.11) * (0.85 + 0.3 * t), rng.uniform(0, 6.3))
                if t > 0.15 and (i % 2 == 0 or t > 0.6):
                    spots.append((base + out * 0.03 + Vector((0, rng.uniform(-0.05, 0.05), 0)), out))
    # leaves over the top and down the sides of the slats (from the outside)
    for i in range(16):
        a = math.pi * (i + 0.5) / 16
        out = Vector((math.cos(a), 0, math.sin(a)))
        for sy in (-1, 1):
            q = Vector((math.cos(a) * (R + 0.06), sy * rng.uniform(0.04, 0.16), H + math.sin(a) * (R + 0.06)))
            n = (out + Vector((0, sy * rng.uniform(0.4, 1.0), 0))).normalized()
            cards.card(q, n, rng.uniform(0.08, 0.11), rng.uniform(0, 6.3))
    cards.done()

    # roses where the vines are, facing out (and a little up, and to the sides)
    rng.shuffle(spots)
    for n, (p, out) in enumerate(spots[:40]):
        face = (out + Vector((0, rng.uniform(-0.9, 0.9), 0)) + UP * 0.35).normalized()
        rose(tuple(p), face, rng.uniform(0.042, 0.056), pinks[0] if n % 3 else pinks[1], rng)
    # a few petals fallen at its feet (outside the way through)
    for n in range(7):
        sx = rng.choice((-1, 1))
        x = sx * rng.uniform(R + 0.04, R + 0.22)
        k.sphere(0.018, pinks[n % 2], at=(x, rng.uniform(-0.2, 0.2), 0.004), segments=6, rings=3, scale=(1, 0.7, 0.12))
    for o in bpy.data.objects:  # (1.2 x bigger, round the origin: see the top)
        o.location = o.location * 1.2
        o.scale = o.scale * 1.2
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("arch_roses", opts, budget=8000, smooth_angle=40, keep_origin=True)


# ---------------------------------------------------------------------------
# The beds

def bed_tulips():
    k.empty_scene()
    rng = random.Random(21)
    top = planter("tulips")
    stem = k.material("tulip_stem", "#4E9A3E", "leaves", rough=0.75, two_sided=True)
    colours = [k.material("tulip_" + n, c, "cloth", rough=0.6, two_sided=True)
               for n, c in (("pink", "#F48AB0"), ("red", "#EE5A5A"), ("yellow", "#F7CF45"), ("white", "#FBF4EC"))]
    for i in range(6):
        for j in range(3):
            x = -0.34 + i * 0.136 + rng.uniform(-0.02, 0.02)
            y = -0.13 + j * 0.13 + rng.uniform(-0.02, 0.02)
            tulip((x, y, top), rng.uniform(0.17, 0.24), colours[(i + j * 2) % 4], stem, rng)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("bed_tulips", opts, budget=2500, smooth_angle=40, keep_origin=True)


def bed_lavender():
    k.empty_scene()
    rng = random.Random(31)
    top = planter("lavender")
    grey = k.material("lavender_leaf", "#7FA478", "leaves", rough=0.8, two_sided=True)
    purples = [k.material("lavender_" + n, c, "cloth", rough=0.75) for n, c in (("deep", "#8E74D0"), ("light", "#B3A0E6"))]
    spike = [(0, -0.004), (0.012, 0.012), (0.009, 0.03), (0.013, 0.05), (0.008, 0.075), (0, 0.1)]
    for i in range(5):
        for j in range(2):
            cx = -0.34 + i * 0.17 + rng.uniform(-0.015, 0.015)
            cy = -0.1 + j * 0.2 + rng.uniform(-0.015, 0.015)
            # a mound of narrow grey-green leaves
            for n in range(13):
                a = n / 13 * 2 * math.pi + rng.uniform(-0.2, 0.2)
                d = (math.cos(a), math.sin(a))
                L = rng.uniform(0.08, 0.12) * (0.7 if n % 2 else 1)
                k.ribbon([(cx, cy, top), (cx + d[0] * L * 0.4, cy + d[1] * L * 0.4, top + L * 0.6), (cx + d[0] * L, cy + d[1] * L, top + L * 0.55)],
                         [0.016, 0.02, 0.0], grey, side=(-d[1], d[0], 0))
            # purple spikes on thin stems, leaning out
            for n in range(7):
                a = n / 7 * 2 * math.pi + rng.uniform(0, 0.8)
                tilt = rng.uniform(0.05, 0.3) if n else 0.02
                tall = rng.uniform(0.15, 0.21)
                tip = (cx + math.sin(tilt) * math.cos(a) * tall, cy + math.sin(tilt) * math.sin(a) * tall, top + math.cos(tilt) * tall)
                k.ribbon([(cx, cy, top), ((cx + tip[0]) / 2, (cy + tip[1]) / 2, (top + tip[2]) / 2), tip], [0.008, 0.007, 0.006], grey, side=(-math.sin(a), math.cos(a), 0))
                k.lathe(spike, purples[n % 2], at=tip, sides=5, rot=facing(Vector(tip) - Vector((cx, cy, top))))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("bed_lavender", opts, budget=4500, smooth_angle=60, keep_origin=True)


def bed_sunflowers():
    k.empty_scene()
    rng = random.Random(41)
    top = planter("sunflowers")
    stem = k.material("sunflower_stem", "#5A9A3A", "leaves", rough=0.8, two_sided=True)
    yellow = k.material("sunflower_petal", "#F9C823", "cloth", rough=0.6, two_sided=True)
    middle = k.material("sunflower_middle", "#6B3F1E", "cloth", rough=0.9)
    for n in range(4):
        x = -0.3 + n * 0.2
        y = 0.04 if n % 2 else -0.04
        tall = rng.uniform(0.62, 0.78)
        bend = rng.uniform(-0.03, 0.03)
        head = Vector((x + bend, y - 0.06, top + tall))
        k.tube([(x, y, top), (x, y - 0.01, top + tall * 0.5), (x + bend * 0.7, y - 0.04, top + tall * 0.92), tuple(head + Vector((0, 0.02, -0.01)))],
               [0.014, 0.012, 0.011, 0.01], stem, sides=6)
        # big heart-shaped leaves, two or three up the stem
        for m in range(4):
            zl = top + 0.02 + tall * (0.06 + 0.2 * m)
            a = rng.uniform(0, 2 * math.pi) if m else n * 1.7
            d = (math.cos(a), math.sin(a))
            L = 0.2 - 0.03 * m
            k.ribbon([(x, y, zl), (x + d[0] * L * 0.08, y + d[1] * L * 0.08, zl + 0.012), (x + d[0] * L * 0.3, y + d[1] * L * 0.3, zl + 0.04), (x + d[0] * L * 0.6, y + d[1] * L * 0.6, zl + 0.045), (x + d[0] * L * 0.85, y + d[1] * L * 0.85, zl + 0.025), (x + d[0] * L, y + d[1] * L, zl + 0.005)],
                     [0.0, 0.09, 0.14, 0.125, 0.07, 0.0], stem, side=(-d[1], d[0], 0))
        # the face: tipped forward (to -y: the front), petals round a brown dome
        normal = Vector((0, -1, 0.75)).normalized()
        rot = facing(normal)
        k.lathe([(0.0, 0.012), (0.035, 0.016), (0.055, 0.008), (0.06, -0.004), (0.0, -0.01)], middle, at=tuple(head), sides=12, rot=rot)
        q = normal.to_track_quat("Z", "Y")
        for layer in range(2):
            for i in range(14):
                a = (i + 0.5 * layer) / 14 * 2 * math.pi
                d = Vector((math.cos(a), math.sin(a), 0))
                pts = [d * 0.05, d * 0.075 + Vector((0, 0, 0.006 - 0.006 * layer)), d * 0.11 + Vector((0, 0, 0.0 - 0.01 * layer))]
                side = Vector((-math.sin(a), math.cos(a), 0))
                k.ribbon([tuple(head + q @ p) for p in pts], [0.022, 0.026, 0.0], yellow, side=tuple(q @ side))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("bed_sunflowers", opts, budget=3000, smooth_angle=40, keep_origin=True)


def bed_hydrangea():
    k.empty_scene()
    rng = random.Random(51)
    leaf = k.picture_material("hydrangea_leaf", paint_hydrangea_leaves("hydrangea_leaf", 256, 3), rough=0.75)
    core = k.material("hydrangea_core", "#3F7A35", "leaves", rough=0.9)
    heads = [k.material("hydrangea_" + n, c, "cloth", rough=0.7, two_sided=True) for n, c in (("blue", "#8FA6F0"), ("lilac", "#C1A6EC"), ("pink", "#F2A2C6"))]
    # a lumpy green middle, so there are no gaps to see through
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.3)
    ball = bpy.context.object
    for v in ball.data.vertices:
        v.co *= 1 + rng.uniform(-0.08, 0.08)
        v.co.z = max(v.co.z * 0.8, -0.02)
    ball.location = (0, 0, 0.2)
    ball.data.materials.append(core)
    # broad leaves all round it, facing out
    cards = Cards("hydrangea_leaves", leaf)
    for n in range(56):
        while True:
            q = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
            if q.z > -0.25:
                break
        p = Vector((0, 0, 0.2)) + Vector((q.x * 0.33, q.y * 0.33, q.z * 0.26))
        p.z = max(p.z, 0.06)
        cards.card(p, (q + UP * 0.4).normalized(), rng.uniform(0.11, 0.15), rng.uniform(0, 6.3))
    cards.done()
    # the flower heads: a ball of little four-petal florets
    places = [(0, 0, 0.47)] + [(math.cos(a) * 0.25, math.sin(a) * 0.25, 0.36 + rng.uniform(-0.03, 0.03)) for a in (i / 7 * 2 * math.pi + 0.3 for i in range(7))]
    for n, c in enumerate(places):
        mat = heads[(n * 2) % 3] if n else heads[0]
        c = Vector(c)
        r = rng.uniform(0.085, 0.1)
        k.sphere(r * 0.68, mat, at=tuple(c), segments=8, rings=5, squash=0.85)
        for i in range(30):
            while True:
                q = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
                if q.z > -0.3:
                    break
            p = c + Vector((q.x * r, q.y * r, q.z * r * 0.85))
            rot = q.to_track_quat("Z", "Y")
            spin = rng.uniform(0, 1.6)
            for j in range(4):
                a = spin + j * math.pi / 2
                d = rot @ Vector((math.cos(a), math.sin(a), 0))
                side = rot @ Vector((-math.sin(a), math.cos(a), 0))
                k.ribbon([tuple(p), tuple(p + d * 0.017 + q * 0.006), tuple(p + d * 0.036 + q * 0.0)], [0.006, 0.03, 0.0], mat, side=tuple(side))
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("bed_hydrangea", opts, budget=4000, smooth_angle=40, keep_origin=True)


arch_roses()
bed_tulips()
bed_lavender()
bed_sunflowers()
bed_hydrangea()

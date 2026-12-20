"""Tree families (game id: nature.tree). A Model Script: see docs/BLENDER.md and
docs/SUNRISE_NATURE_ART.md (section 3). Makes:

  tree_broadleaf     a round, spreading broadleaf tree
  tree_broadleaf_tall a taller, oval broadleaf tree
  tree_oak           a wide oak: a thick trunk, low twisting limbs, lobed leaves
  tree_birch         a slim birch: cream bark with dark marks, small light leaves
  tree_willow        a willow: arching limbs, long strands of leaves hanging down
  tree_blossom       a cherry in blossom: clusters of flowers among its leaves
  tree_apple         a small apple tree with red apples
  tree_maple         a small ornamental maple, red leaves (its own colour)
  tree_ancient       a huge old forest tree: buttress roots, mossy bark
  tree_snag          a dead tree trunk, broken off: bracket fungi, moss
  …_lite             lighter copies for phones (broadleaf, oak, birch, blossom, apple)

Every tree is grown from a seed: a trunk with a root flare, curving limbs,
branches off them; clusters of painted leaf cards at the ends (like the
leafy trees). Bark and leaves are pictures painted here, so the models can
be rebuilt exactly.

Materials: "bark" (painted, as it is), "leaves" (painted dark: the game
makes it grey and bright and gives each tree the island's colours, and it
sways), "blooms" (near-white flowers: the game colours them with the
island's blossom colours), "fruit" (apples), "leaves_own" (the maple: keeps
its own red), "rings" (a cut end), "moss", "fungus".

Build them:  tools\\blender\\make-model.ps1 trees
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
GOLDEN = math.pi * (3 - math.sqrt(5))


# --- the leaf pictures ----------------------------------------------------------
# (painted dark, like the leafy trees' and the bushes': the game brightens them a lot
# and colours them; "own" pictures (the maple) are painted in their real colours)

def _tones(rng, dark, light):
    t = rng.uniform(0.8, 1.2)
    return tuple(c * t for c in dark), tuple(c * t for c in light)


def paint_broadleaf(name, size, seed, leaves=18, length=(0.2, 0.28), width=0.46, dark=(0.05, 0.13, 0.05), light=(0.13, 0.29, 0.09)):
    """A cluster of pointed oval leaves on a few twigs spreading from the middle."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    twigs = [rng.uniform(0, 2 * math.pi) for _ in range(4)]
    for a in twigs:
        c.stroke(m, m, m + math.cos(a) * size * 0.3, m + math.sin(a) * size * 0.3, 5 * c.s, 2 * c.s, (0.12, 0.08, 0.05))
    for layer in range(2):
        for i in range(leaves // 2):
            a = rng.choice(twigs) + rng.uniform(-0.6, 0.6)
            start = size * rng.uniform(0.02, 0.22)
            L = size * rng.uniform(*length)
            base, tip = _tones(rng, dark, light)
            if layer:  # (the top layer: a little lighter)
                base, tip = tuple(x * 1.25 for x in base), tuple(x * 1.2 for x in tip)
            c.leaf(m + math.cos(a) * start, m + math.sin(a) * start, a + rng.uniform(-0.3, 0.3), L, L * width * rng.uniform(0.9, 1.1), base, tip)
    return c.image(name)


def _oak_leaf(c, x, y, a, L, base, tip):
    """A lobed oak leaf: rounded lobes both sides along the middle, a short stalk."""
    ca, sa = math.cos(a), math.sin(a)
    px, py = -sa, ca
    for i in range(4):
        t = 0.28 + 0.19 * i
        off = L * (0.2 - 0.03 * i)
        r = L * (0.15 - 0.022 * i)
        col = tuple(b + (tp - b) * t for b, tp in zip(base, tip))
        for side in (-1, 1):
            st = t + side * 0.04
            c.disc(x + ca * L * st + px * off * side, y + sa * L * st + py * off * side, r, col)
    c.leaf(x, y, a, L, L * 0.34, base, tip)


def paint_oak(name, size, seed):
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    for layer in range(2):
        for i in range(8):
            a = rng.uniform(0, 2 * math.pi)
            start = size * rng.uniform(0.02, 0.16)
            L = size * rng.uniform(0.26, 0.34)
            base, tip = _tones(rng, (0.05, 0.12, 0.04), (0.12, 0.25, 0.07))
            if layer:
                base, tip = tuple(x * 1.25 for x in base), tuple(x * 1.2 for x in tip)
            _oak_leaf(c, m + math.cos(a) * start, m + math.sin(a) * start, a, L, base, tip)
    return c.image(name)


def paint_birch(name, size, seed):
    """Small, light leaves on fine drooping twigs: an airy cluster."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    for t in range(5):
        x0 = size * rng.uniform(0.2, 0.8)
        y0 = size * rng.uniform(0.75, 0.95)
        lean = rng.uniform(-0.5, 0.5)
        pts = [(x0 + math.sin(lean) * size * 0.35 * f + math.sin(f * 3) * size * 0.04, y0 - size * 0.7 * f) for f in [i / 8 for i in range(9)]]
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            c.stroke(xa, ya, xb, yb, 3 * c.s, 2.5 * c.s, (0.1, 0.08, 0.06))
        for i, (x, y) in enumerate(pts[1:]):
            for side in (-1, 1):
                a = -math.pi / 2 + side * rng.uniform(0.5, 1.1)
                L = size * rng.uniform(0.08, 0.12)
                base, tip = _tones(rng, (0.08, 0.17, 0.05), (0.18, 0.33, 0.09))
                c.leaf(x, y, a, L, L * 0.7, base, tip, vein=False)
    return c.image(name)


def paint_willow(name, size, seed):
    """Strands hanging down the picture, thick with narrow leaves pointing down.
    It repeats top to bottom (a long strand card shows it several times)."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    for t in range(3):
        x0 = size * (0.2 + 0.3 * t + rng.uniform(-0.04, 0.04))
        ph = rng.uniform(0, 6)
        xs = lambda y: x0 + size * 0.025 * math.sin(2 * math.pi * y / size + ph)
        for i in range(16):
            y0, y1 = size * i / 16, size * (i + 1) / 16
            c.stroke(xs(y0), y0 - 1, xs(y1), y1 + 1, 2.5 * c.s, 2.5 * c.s, (0.1, 0.09, 0.05))
        for i in range(11):
            y = size * (i + rng.uniform(0, 0.6)) / 11
            for side in (-1, 1):
                a = -math.pi / 2 + side * rng.uniform(0.3, 0.65)
                L = size * rng.uniform(0.13, 0.18)
                base, tip = _tones(rng, (0.07, 0.15, 0.05), (0.16, 0.3, 0.08))
                for dy in (-size, 0, size):  # (so leaves crossing the top or bottom come back at the other end)
                    c.leaf(xs(y), y + dy, a, L, L * 0.26, base, tip, vein=False)
    return c.image(name)


def paint_maple(name, size, seed):
    """Little five-pointed maple leaves in their own warm reds and oranges."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    reds = [(0.6, 0.07, 0.04), (0.72, 0.14, 0.05), (0.8, 0.25, 0.06), (0.5, 0.05, 0.05)]
    for i in range(13):
        r = size * rng.uniform(0.0, 0.3)
        a = rng.uniform(0, 2 * math.pi)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        L = size * rng.uniform(0.13, 0.17)
        col = reds[rng.randrange(len(reds))]
        dark = tuple(v * 0.6 for v in col)
        turn = rng.uniform(0, 2 * math.pi)
        for lobe, f in zip((-1.25, -0.62, 0.0, 0.62, 1.25), (0.62, 0.9, 1.0, 0.9, 0.62)):
            c.leaf(x, y, turn + lobe, L * f, L * f * 0.42, dark, col, vein=False)
    return c.image(name)


def paint_blossom(name, size, seed):
    """Clusters of five-petal flowers, near-white (the game colours them), with darker hearts and buds."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    m = size / 2
    for _ in range(16):
        r = rng.uniform(0, size * 0.34)
        a = rng.uniform(0, 2 * math.pi)
        x, y = m + math.cos(a) * r, m + math.sin(a) * r
        fs = size * rng.uniform(0.055, 0.08)
        light = rng.uniform(0.82, 1.0)
        turn = rng.uniform(0, 2 * math.pi)
        for q in range(5):
            b = turn + q * 2 * math.pi / 5
            c.leaf(x, y, b, fs * 1.4, fs * 1.15, (light * 0.8,) * 3, (light,) * 3, vein=False)
        c.disc(x, y, fs * 0.3, (0.75, 0.55, 0.45))
    for _ in range(8):
        a = rng.uniform(0, 2 * math.pi)
        r = rng.uniform(size * 0.2, size * 0.42)
        c.disc(m + math.cos(a) * r, m + math.sin(a) * r, size * 0.02, (0.85, 0.7, 0.72))
    return c.image(name)


# --- growing a tree ---------------------------------------------------------------------

def perpendicular(d):
    a = d.cross(UP if abs(d.z) < 0.95 else Vector((1, 0, 0))).normalized()
    return a, d.cross(a)


class Tree:
    """One tree being grown. spec: how it grows (see the trees at the bottom)."""

    def __init__(self, spec, seed, lite=False):
        self.s = spec
        self.rng = random.Random(seed)
        self.lite = lite
        self.tips = []  # (where, which way, how big (1: a branch's end)): leaf clusters go here
        self.wood = []  # (path, radii, sides) each branch

    def path(self, start, d, length, segs, bend, pull):
        pts = [Vector(start)]
        d = Vector(d).normalized()
        dirs = [d]
        for i in range(segs):
            wob = Vector((self.rng.gauss(0, 1), self.rng.gauss(0, 1), self.rng.gauss(0, 0.5)))
            d = (d + wob * bend + UP * pull).normalized()
            pts.append(pts[-1] + d * length / segs)
            dirs.append(d)
        return pts, dirs

    def grow(self, start, d, length, r0, depth):
        s, rng = self.s, self.rng
        level = s["levels"][depth]
        segs = level["segs"]
        pts, dirs = self.path(start, d, length, segs, level["bend"], level["pull"])
        r1 = r0 * level.get("taper", 0.35)
        radii = [r0 + (r1 - r0) * (i / segs) ** 0.8 for i in range(segs + 1)]
        if depth == 0 and s.get("flare"):
            radii[0] *= s["flare"]
            radii[1] *= 1 + (s["flare"] - 1) * 0.3
        last = depth == len(s["levels"]) - 1
        if last and level.get("point", True):
            radii[-1] = 0.0
        sides = level["sides"] if not self.lite else max(4, level["sides"] - 2)
        self.wood.append((pts, radii, sides, depth))
        if last:
            self.tips.append((pts[-1], dirs[-1], 1.0))
            # (and a smaller cluster partway along, so the leaves fill the branch, not only its end)
            if level.get("mid", True):
                j = max(1, int(segs * 0.5))
                self.tips.append((pts[j], dirs[j], 0.7))
            return
        n = level["children"]
        if isinstance(n, tuple):
            n = rng.randint(*n)
        t0, t1 = level["from"], level.get("to", 0.96)
        az0 = rng.uniform(0, 2 * math.pi)
        for j in range(n):
            t = t0 + (t1 - t0) * (j + rng.uniform(0.1, 0.9)) / n
            f = t * segs
            i = min(int(f), segs - 1)
            frac = f - i
            p = pts[i].lerp(pts[i + 1], frac)
            dd = dirs[i].lerp(dirs[i + 1], frac).normalized()
            r = radii[i] + (radii[i + 1] - radii[i]) * frac
            a, b = perpendicular(dd)
            az = az0 + j * (2 * math.pi / n if level.get("even") else GOLDEN) + rng.uniform(-0.3, 0.3)
            out = a * math.cos(az) + b * math.sin(az)
            ang = math.radians(level["angle"] + rng.uniform(-12, 12))
            cd = (dd * math.cos(ang) + out * math.sin(ang) + UP * level.get("up", 0.0)).normalized()
            child = s["levels"][depth + 1]
            L = length * child["ratio"] * (1 - level.get("shorter", 0.0) * t) * rng.uniform(0.85, 1.15)
            self.grow(p - dd * r * 0.3, cd, L, max(r * child.get("thick", 0.7), 0.012), depth + 1)
        if level.get("tip_leaves"):
            self.tips.append((pts[-1], dirs[-1], 0.8))

    def roots(self, base_r, n, reach, high=2.2, thick=0.5):
        """Roots round the trunk's foot: each comes out of the trunk high up,
        arches out and down, and sinks into the ground (its end just under it)."""
        rng = self.rng
        for j in range(n):
            a = j / n * 2 * math.pi + rng.uniform(-0.25, 0.25)
            out = Vector((math.cos(a), math.sin(a), 0))
            L = reach * rng.uniform(0.75, 1.2)
            r = base_r * thick * rng.uniform(0.85, 1.15)
            end = r * 0.3
            pts = [out * base_r * 0.3 + UP * base_r * high * rng.uniform(0.8, 1.2), out * base_r * 0.85 + UP * base_r * 0.9, out * (base_r + L * 0.45) + UP * r * 0.75, out * (base_r + L) + UP * end * 0.6]
            radii = [r, r * 0.9, r * 0.6, end]
            self.wood.append((pts, radii, 6 if not self.lite else 5, 1))

    def build(self, bark, tile=1.2):
        for pts, radii, sides, depth in self.wood:
            k.branch(pts, radii, bark, sides=sides, tile=tile, u_wraps=2 if depth == 0 and radii[0] > 0.25 else 1, cap=radii[-1] > 0)


class Cards:
    """Leaf cards for one material, in one mesh."""

    def __init__(self, name, mat):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.name, self.mat = name, mat
        self.count = 0

    def card(self, p, normal, half_w, half_h=None, spin=0.0, down=None, repeat=1.0):
        """A card at p facing `normal` (spun round it); or, with `down`, a card hanging from p."""
        half_h = half_h or half_w
        if down is not None:
            # (hanging: its top edge at p, down along `down`, facing `normal`)
            t2 = -Vector(down).normalized()
            t1 = normal.normalized().cross(t2).normalized()
            centre = p - t2 * half_h
        else:
            n = normal.normalized()
            t1, t2 = perpendicular(n)
            t1, t2 = t1 * math.cos(spin) + t2 * math.sin(spin), -t1 * math.sin(spin) + t2 * math.cos(spin)
            centre = p
        corners = [centre - t1 * half_w - t2 * half_h, centre + t1 * half_w - t2 * half_h, centre + t1 * half_w + t2 * half_h, centre - t1 * half_w + t2 * half_h]
        f = self.bm.faces.new([self.bm.verts.new(c) for c in corners])
        for loop, st in zip(f.loops, ((0, 0), (1, 0), (1, repeat), (0, repeat))):
            loop[self.uv].uv = st
        self.count += 1

    def done(self):
        if not self.count:
            self.bm.free()
            return
        me = bpy.data.meshes.new(self.name)
        self.bm.to_mesh(me)
        self.bm.free()
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)


def crown(tree, sets, radius, per, card=0.6, lift=0.25, squash=0.85, lowest=-0.5, up=0.45, only=None):
    """The leaves: a cluster at each branch end (and smaller ones partway along),
    each like a little bush: cards over a lumpy ball, facing out (and a little
    up, to the sun). The clusters overlap into a crown with an uneven outline.
    sets = [(Cards, share)]: which pictures, picked by share. only: just the
    tips this says yes to (a function of the tip's place)."""
    rng = tree.rng
    if tree.lite:
        per = max(3, round(per * 0.45))
        card *= 1.3
    total = sum(sh for _, sh in sets)
    for p, d, w in tree.tips:
        if only and not only(p):
            continue
        r = radius * w * rng.uniform(0.85, 1.15)
        c = p + d * r * 0.25 + UP * r * lift
        for _ in range(max(2, round(per * w))):
            while True:
                q = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
                if q.z > lowest:
                    break
            at = c + Vector((q.x, q.y, q.z * squash)) * r * rng.uniform(0.7, 1.0)
            n = q + UP * up + Vector((rng.gauss(0, 0.25), rng.gauss(0, 0.25), rng.gauss(0, 0.25)))
            pick = rng.uniform(0, total)
            for cards, share in sets:
                pick -= share
                if pick <= 0:
                    break
            cards.card(at, n, r * card * rng.uniform(0.85, 1.15), spin=rng.uniform(0, 2 * math.pi))


def crown_centre(tree):
    """The middle of all the branch ends."""
    pts = [p for p, _, _ in tree.tips]
    return sum(pts, Vector()) / len(pts)


# --- the trees --------------------------------------------------------------------------
# levels: one for the trunk, then each kind of branch off it.
#   segs, sides: how many pieces along and round; bend: how much it wanders; pull: up (+) or down (-)
#   children, from/to: how many branches, and where along it they start; angle: how far out they lean
#   ratio: a branch's length (times its parent's); thick: its thickness (times the parent's there)

def broadleaf(name, seed, tall, lite, budget, wide=1.0, leaf_seed=1):
    k.empty_scene()
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#7A5A40", "#4A3526", "#A0805E", seed=seed, style="ridged"), cutout=False, rough=0.9, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_broadleaf(name + "_leaves", 256 if lite else 512, leaf_seed)))
    spec = {
        "flare": 1.4,
        "levels": [
            {"segs": 6, "sides": 9, "bend": 0.06, "pull": 0.04, "children": (5, 6), "from": 0.45, "to": 0.98, "angle": 50 * wide, "up": 0.3, "taper": 0.45},
            {"ratio": 0.6, "thick": 0.68, "segs": 4, "sides": 6, "bend": 0.14, "pull": 0.07, "children": (3, 4), "from": 0.35, "angle": 40, "up": 0.3, "shorter": 0.3},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.18, "pull": 0.08},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.04, 0.02, 1)), tall * 0.6, tall * 0.042, 0)
    t.roots(tall * 0.042, 6, tall * 0.07)
    t.build(bark)
    crown(t, [(leaves, 1)], radius=tall * 0.115, per=16)
    leaves.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def oak(name, seed, lite, budget):
    k.empty_scene()
    tall = 6.0
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#6E5844", "#3F3226", "#9A8468", seed=seed, style="ridged", moss=0.35), cutout=False, rough=0.95, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_oak(name + "_leaves", 256 if lite else 512, seed)))
    spec = {
        "flare": 1.5,
        "levels": [
            {"segs": 5, "sides": 10, "bend": 0.08, "pull": 0.0, "children": (5, 6), "from": 0.45, "to": 0.97, "angle": 58, "up": 0.3, "taper": 0.5},
            {"ratio": 0.9, "thick": 0.72, "segs": 5, "sides": 7, "bend": 0.2, "pull": 0.06, "children": (3, 4), "from": 0.3, "angle": 42, "up": 0.25, "shorter": 0.4},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.22, "pull": 0.08},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.05, -0.03, 1)), tall * 0.45, tall * 0.065, 0)
    t.roots(tall * 0.065, 7, tall * 0.1, thick=0.55)
    t.build(bark, tile=1.0)
    crown(t, [(leaves, 1)], radius=tall * 0.125, per=16, squash=0.8)
    leaves.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def birch(name, seed, lite, budget):
    k.empty_scene()
    tall = 7.0
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, seed=seed, style="birch"), cutout=False, rough=0.85, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_birch(name + "_leaves", 256 if lite else 512, seed)))
    spec = {
        "flare": 1.2,
        "levels": [
            {"segs": 7, "sides": 8, "bend": 0.04, "pull": 0.05, "children": (7, 8), "from": 0.38, "to": 0.97, "angle": 36, "up": 0.2, "taper": 0.3, "tip_leaves": True},
            {"ratio": 0.36, "thick": 0.55, "segs": 4, "sides": 5, "bend": 0.12, "pull": -0.02, "children": (2, 3), "from": 0.35, "angle": 35, "up": 0.0, "shorter": 0.3},
            {"ratio": 0.55, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.12, "pull": -0.06},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.03, 0.05, 1)), tall * 0.88, tall * 0.026, 0)
    t.build(bark, tile=0.9)
    # (smaller, airier clusters, a little taller than wide: a narrow, light crown)
    crown(t, [(leaves, 1)], radius=tall * 0.075, per=12, squash=1.2, up=0.3)
    leaves.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def willow(name, seed, lite, budget):
    k.empty_scene()
    tall = 7.0
    rng = random.Random(seed)
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#6A5A46", "#3E3428", "#8F7E66", seed=seed, style="ridged"), cutout=False, rough=0.95, two_sided=False)
    strands = Cards("leaves", k.picture_material("leaves", paint_willow(name + "_leaves", 256 if lite else 512, seed)))
    spec = {
        "flare": 1.45,
        "levels": [
            {"segs": 5, "sides": 9, "bend": 0.07, "pull": 0.0, "children": (6, 7), "from": 0.55, "to": 0.98, "angle": 42, "up": 0.45, "taper": 0.5},
            {"ratio": 0.75, "thick": 0.62, "segs": 5, "sides": 6, "bend": 0.1, "pull": -0.08, "children": (3, 4), "from": 0.4, "angle": 45, "up": 0.0},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.1, "pull": -0.2, "mid": False},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((-0.05, 0.04, 1)), tall * 0.48, tall * 0.05, 0)
    t.roots(tall * 0.05, 6, tall * 0.07)
    t.build(bark)
    # a low dome of leaves over the top
    crown(t, [(strands, 1)], radius=tall * 0.085, per=8, squash=0.55, lowest=-0.2, up=0.8)
    # then the strands: narrow cards hanging from every branch end, in crossed pairs, swaying
    per = 2 if lite else 4
    w = tall * 0.045 * (1.3 if lite else 1.0)
    for p, d, _ in t.tips:
        for _ in range(per):
            q = p + Vector((rng.gauss(0, 0.3), rng.gauss(0, 0.3), rng.uniform(-0.15, 0.2)))
            hang = (q.z - 0.6) * rng.uniform(0.55, 0.85)
            if hang < 0.6:
                continue
            a = rng.uniform(0, math.pi)
            n = Vector((math.cos(a), math.sin(a), 0))
            down = Vector((rng.gauss(0, 0.06), rng.gauss(0, 0.06), -1))
            for nn in (n, Vector((-n.y, n.x, 0))):
                ww = w * rng.uniform(0.85, 1.15)
                strands.card(q, nn, ww, hang / 2, down=down, repeat=hang / (2 * ww))
    strands.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def blossom(name, seed, lite, budget):
    k.empty_scene()
    tall = 4.6
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#5E4038", "#3A2622", "#86645A", seed=seed, style="smooth"), cutout=False, rough=0.85, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_broadleaf(name + "_leaves", 256, seed, leaves=12, length=(0.18, 0.24))))
    flowers = Cards("blooms", k.picture_material("blooms", paint_blossom(name + "_blooms", 256 if lite else 512, seed)))
    spec = {
        "flare": 1.35,
        "levels": [
            {"segs": 5, "sides": 8, "bend": 0.09, "pull": 0.0, "children": (4, 5), "from": 0.5, "to": 0.98, "angle": 55, "up": 0.25, "taper": 0.5},
            {"ratio": 0.85, "thick": 0.66, "segs": 4, "sides": 6, "bend": 0.18, "pull": 0.05, "children": (3, 4), "from": 0.3, "angle": 42, "up": 0.2, "shorter": 0.3},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.2, "pull": 0.04},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((0.08, 0, 1)), tall * 0.45, tall * 0.045, 0)
    t.roots(tall * 0.045, 5, tall * 0.06)
    t.build(bark, tile=1.0)
    crown(t, [(flowers, 0.72), (leaves, 0.28)], radius=tall * 0.12, per=15, squash=0.75)
    leaves.done()
    flowers.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def apple(name, seed, lite, budget):
    k.empty_scene()
    tall = 4.0
    rng = random.Random(seed + 100)
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#6E5640", "#433224", "#957A5E", seed=seed, style="smooth"), cutout=False, rough=0.9, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_broadleaf(name + "_leaves", 256 if lite else 512, seed, leaves=16, length=(0.2, 0.26), width=0.55)))
    red = k.material("fruit", "#C9423A", "ceramic", rough=0.45)
    spec = {
        "flare": 1.3,
        "levels": [
            {"segs": 4, "sides": 8, "bend": 0.07, "pull": 0.0, "children": (4, 5), "from": 0.55, "to": 0.98, "angle": 55, "up": 0.25, "taper": 0.5},
            {"ratio": 0.95, "thick": 0.66, "segs": 4, "sides": 6, "bend": 0.18, "pull": 0.04, "children": (3, 4), "from": 0.3, "angle": 42, "up": 0.2, "shorter": 0.3},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.2, "pull": 0.0},
        ],
    }
    t = Tree(spec, seed, lite)
    t.grow(Vector((0, 0, 0)), Vector((-0.05, 0.05, 1)), tall * 0.4, tall * 0.045, 0)
    t.roots(tall * 0.045, 5, tall * 0.06)
    t.build(bark, tile=1.0)
    centre = crown_centre(t)
    crown(t, [(leaves, 1)], radius=tall * 0.12, per=15, squash=0.8)
    leaves.done()
    # apples peeping out round the outside of the crown (low-poly: little balls, a bit squashed)
    ends = [p for p, d, w in t.tips if w >= 1.0]
    for p in ends[:: 2 if lite else 1]:
        out = p - centre
        out.z = 0
        q = p + out.normalized() * tall * 0.09 + Vector((rng.gauss(0, 0.12), rng.gauss(0, 0.12), -rng.uniform(0.0, 0.25)))
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=tall * 0.022, location=q)
        o = bpy.context.object
        o.scale = (1, 1, 0.88)
        o.data.materials.append(red)
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def maple(name, seed, budget):
    k.empty_scene()
    tall = 3.4
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#5A4A44", "#36302C", "#7C6C62", seed=seed, style="smooth"), cutout=False, rough=0.85, two_sided=False)
    leaves = Cards("leaves_own", k.picture_material("leaves_own", paint_maple(name + "_leaves", 512, seed)))
    spec = {
        "flare": 1.3,
        "levels": [
            {"segs": 5, "sides": 7, "bend": 0.1, "pull": 0.0, "children": (4, 5), "from": 0.35, "to": 0.98, "angle": 60, "up": 0.1, "taper": 0.45},
            {"ratio": 0.95, "thick": 0.62, "segs": 4, "sides": 5, "bend": 0.18, "pull": 0.06, "children": (3, 4), "from": 0.3, "angle": 48, "up": 0.1, "shorter": 0.3},
            {"ratio": 0.5, "thick": 0.6, "segs": 3, "sides": 4, "bend": 0.2, "pull": 0.0},
        ],
    }
    t = Tree(spec, seed)
    t.grow(Vector((0, 0, 0)), Vector((0.12, 0.05, 1)), tall * 0.4, tall * 0.035, 0)
    t.roots(tall * 0.035, 4, tall * 0.05)
    t.build(bark, tile=0.8)
    # (flatter clusters, in layers, like a Japanese maple's)
    crown(t, [(leaves, 1)], radius=tall * 0.12, per=13, squash=0.45, up=1.0)
    leaves.done()
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def ancient(name, seed, budget):
    k.empty_scene()
    tall = 11.0
    rng = random.Random(seed)
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 512, "#5F5040", "#352B22", "#8A7860", seed=seed, style="ridged", moss=0.8), cutout=False, rough=0.95, two_sided=False)
    leaves = Cards("leaves", k.picture_material("leaves", paint_broadleaf(name + "_leaves", 512, seed, leaves=24, length=(0.15, 0.2), dark=(0.04, 0.1, 0.04), light=(0.1, 0.23, 0.07))))
    moss = k.material("moss", "#6E8F45", "leaves", rough=0.95)
    spec = {
        "flare": 1.5,
        "levels": [
            {"segs": 6, "sides": 12, "bend": 0.05, "pull": 0.0, "children": 5, "even": True, "from": 0.72, "to": 0.99, "angle": 50, "up": 0.15, "taper": 0.55},
            {"ratio": 1.25, "thick": 0.7, "segs": 5, "sides": 8, "bend": 0.12, "pull": 0.04, "children": (4, 5), "from": 0.3, "angle": 42, "up": 0.25, "shorter": 0.35},
            {"ratio": 0.45, "thick": 0.6, "segs": 3, "sides": 5, "bend": 0.2, "pull": 0.06},
        ],
    }
    t = Tree(spec, seed)
    R = tall * 0.07
    t.grow(Vector((0, 0, 0)), Vector((0.02, 0.01, 1)), tall * 0.42, R, 0)
    # big buttress roots, arching out over the ground
    t.roots(R, 9, tall * 0.13, high=2.6, thick=0.55)
    t.build(bark, tile=1.6)
    crown(t, [(leaves, 1)], radius=tall * 0.12, per=26, card=0.78, squash=0.75)
    leaves.done()
    # cushions of moss between the roots, at the trunk's foot
    for j in range(7):
        a = (j + 0.5) / 7 * 2 * math.pi + rng.uniform(-0.2, 0.2)
        k.sphere(R * 0.5, moss, at=(math.cos(a) * R * 1.25, math.sin(a) * R * 1.25, R * 0.12), segments=7, rings=4, scale=(1.4, 1.1, 0.35), rot=(0, 0, a))
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=60)


def snag(name, seed, budget):
    """A dead tree trunk, broken off: splintered top, a couple of broken branches,
    bracket fungi, moss."""
    k.empty_scene()
    rng = random.Random(seed)
    tall = 2.6
    R = 0.3
    bark = k.picture_material("bark", k.paint_bark(name + "_bark", 256, "#7A6A58", "#4A3E32", "#A09080", seed=seed, style="ridged", moss=0.4), cutout=False, rough=0.95, two_sided=False)
    rings = k.picture_material("rings", k.paint_rings(name + "_rings", 256, wood="#B89C78", ring="#97795A", bark="#5A4A3C", seed=seed), cutout=False, two_sided=False)
    fungus = k.material("fungus", "#D8B48A", "painted", rough=0.8)
    moss = k.material("moss", "#6E8F45", "leaves", rough=0.95)
    spec = {"flare": 1.5, "levels": [{"segs": 5, "sides": 10, "bend": 0.03, "pull": 0.0, "children": 0, "from": 0.5, "taper": 0.8, "point": False, "mid": False}]}
    t = Tree(spec, seed)
    t.grow(Vector((0, 0, 0)), Vector((0.03, 0, 1)), tall, R, 0)
    t.roots(R, 6, 0.3)
    t.build(bark, tile=1.0)
    top = t.wood[0][0][-1]
    rt = t.wood[0][1][-1]
    # the broken top: the cut face a little down, splinters standing round its edge
    k.cut_end(top - UP * 0.12, UP, rt * 0.97, rings, sides=12, wobble=0.06, seed=seed)
    inner = k.material("wood_inner", "#B59873", "wood", rough=0.9)
    for j in range(7):
        a = j / 7 * 2 * math.pi + rng.uniform(-0.2, 0.2)
        out = Vector((math.cos(a), math.sin(a), 0))
        h = rng.uniform(0.06, 0.3) * (1.7 if j in (2, 3) else 1)
        base = top + out * rt * 0.8 - UP * 0.14
        k.branch([base, base + out * 0.015 + UP * h * 0.5, base + out * 0.03 + UP * h], [rt * 0.24, rt * 0.14, 0.0], inner, sides=4, tile=1.0)
    # two broken-off branches
    for h, a in ((0.55, 0.8), (0.75, 3.6)):
        out = Vector((math.cos(a), math.sin(a), 0.5)).normalized()
        base = Vector((0, 0, tall * h))
        end = base + out * 0.55
        k.branch([base, base + out * 0.3, end], [0.1, 0.08, 0.07], bark, sides=6, tile=1.0)
        k.cut_end(end, out, 0.07, rings, sides=8, seed=seed + 1)
    # bracket fungi: half-round shelves on one side
    for h, a, r in ((0.9, 2.2, 0.13), (1.05, 2.5, 0.1), (0.75, 2.0, 0.09), (1.5, 5.0, 0.1)):
        c = Vector((math.cos(a) * R * 0.95, math.sin(a) * R * 0.95, h))
        k.lathe([(0, 0.025), (r, 0.01), (r * 1.02, -0.005), (r * 0.8, -0.02), (0, -0.015)], fungus, at=tuple(c), sides=10, arc=(math.degrees(a) - 85, math.degrees(a) + 85))
    for j in range(4):
        a = rng.uniform(0, 2 * math.pi)
        k.sphere(0.12, moss, at=(math.cos(a) * R * 1.2, math.sin(a) * R * 1.2, 0.08), segments=7, rings=4, scale=(1.5, 1.2, 0.45), rot=(0, 0, a))
    k.collide_tree()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=budget, smooth_angle=50)


broadleaf("tree_broadleaf", seed=11, tall=7.0, lite=False, budget=3200)
broadleaf("tree_broadleaf_lite", seed=11, tall=7.0, lite=True, budget=1200)
broadleaf("tree_broadleaf_tall", seed=23, tall=8.5, lite=False, budget=3200, wide=0.7, leaf_seed=4)
oak("tree_oak", seed=7, lite=False, budget=3600)
oak("tree_oak_lite", seed=7, lite=True, budget=1400)
birch("tree_birch", seed=5, lite=False, budget=3000)
birch("tree_birch_lite", seed=5, lite=True, budget=1100)
willow("tree_willow", seed=3, lite=False, budget=3200)
blossom("tree_blossom", seed=9, lite=False, budget=3200)
blossom("tree_blossom_lite", seed=9, lite=True, budget=1200)
apple("tree_apple", seed=13, lite=False, budget=3000)
apple("tree_apple_lite", seed=13, lite=True, budget=1450)
maple("tree_maple", seed=17, budget=2400)
ancient("tree_ancient", seed=19, budget=5000)
snag("tree_snag", seed=21, budget=950)

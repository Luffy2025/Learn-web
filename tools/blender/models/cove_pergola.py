"""Lantern Cove's rustic rose pergola (section 05, picture 05C-pergola.png). A Model Script:
see docs/BLENDER.md. Makes:

  garden_pergola_rustic   a chunky timber pergola over a dining spot: four square posts on
                          pale stone blocks, knee braces, heavy beams with rafters across
                          them whose ends stick out (cut at a slant underneath), slim battens
                          on top, and a climbing rose over the top, spilling off the front
                          and climbing down the front-left post, with pink and cream roses.
                          An iron hook under the middle for a lantern; the space under the
                          middle is left clear (the table, chairs and lantern are separate).

About 4.2 x 3.4 m between the posts' middles, beams' top at 2.62 m (the avatar is 1.2-1.6 m).
Materials (each with its final colour: the game keeps them):
  wood_pergola_rustic     painted honey wood grain, two tones (left and right half of the picture)
  stone_pergola_rustic    pale buff stone, painted
  rose_leaves_own         painted rose-leaf sprays (some with painted roses) on cut-out cards,
                          lit as their clumps' rounded surface (soft normals)
  rose_blooms_own         layered petal roses, pink and cream from one small picture
  iron_pergola_rustic     the lantern hook

Build it:  tools\\blender\\make-model.ps1 cove_pergola
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
NAME = "garden_pergola_rustic"
TAU = 2 * math.pi
UP = Vector((0, 0, 1))
ROSES = True  # (False: the timber alone, for checking the blockout)

# The frame (metres). Front is -y (the side the preview looks at), left is -x.
PX, PY = 2.1, 1.7          # posts' middles
POST = 0.2                 # posts' thickness
BASE_H = 0.28              # stone blocks' height
BEAM_TOP = 2.42            # long beams' top (the rafters sit on it)
BEAM_H, BEAM_W = 0.26, 0.18
RAFT_H, RAFT_W = 0.2, 0.16
RAFT_TOP = BEAM_TOP + RAFT_H
BAT = 0.09                 # battens on the rafters
RAFTERS = [-2.4, -1.6, -0.8, 0.0, 0.8, 1.6, 2.4]
BATTENS = []  # (none: the roses lie on the rafters, as in the picture)


def lin(h, f=1.0):
    return np.array([min(1.0, c * f) for c in k.colour(h)[:3]], np.float32)


# ---------------------------------------------------------------------------
# Pictures

def paint_wood(name, size=512, seed=3):
    """Honey timber, grain running up the picture (v). Two tones side by side: u 0-0.5 the
    lighter honey, 0.5-1 a deeper warm brown; each half tiles top to bottom (a piece's faces
    use one half, never crossing into the other)."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    s = c.s
    half = S // 2
    tones = [("#DCB081", "#AC8051", "#F2D5A6"), ("#CFA072", "#9F784C", "#E7C495")]
    for h, (base, dark, light) in enumerate(tones):
        x0 = h * half
        b, d, l = lin(base), lin(dark), lin(light)
        c.img[:, x0:x0 + half, :3] = b
        c.img[:, x0:x0 + half, 3] = 1.0

        def wavy(x, width, col, periods, amp, phase, soft=2.5):
            steps = 32
            for i in range(steps):
                y0, y1 = S * i / steps, S * (i + 1) / steps
                xa = x + amp * math.sin(TAU * periods * i / steps + phase)
                xb = x + amp * math.sin(TAU * periods * (i + 1) / steps + phase)
                w = width * (0.7 + 0.3 * math.sin(TAU * 2 * i / steps + phase * 2))
                c.stroke(xa, y0 - 2, xb, y1 + 2, w, w, tuple(col), soft=soft)

        # broad soft bands of lighter and darker wood
        for _ in range(7):
            x = x0 + rng.uniform(10, half - 10)
            t = rng.uniform(-1, 1)
            col = b + ((l - b) if t > 0 else (b - d) * -1) * abs(t) * 0.35
            wavy(x, rng.uniform(16, 34) * s, col, rng.choice((1, 2)), rng.uniform(3, 9) * s, rng.uniform(0, 6), soft=8.0)
        # fine grain lines
        for _ in range(34):
            x = x0 + rng.uniform(4, half - 4)
            col = b + (d - b) * rng.uniform(0.45, 0.85)
            wavy(x, rng.uniform(1.6, 3.4) * s, col, rng.choice((1, 2, 3)), rng.uniform(2, 7) * s, rng.uniform(0, 6), soft=1.6)
        for _ in range(16):
            x = x0 + rng.uniform(4, half - 4)
            col = b + (l - b) * rng.uniform(0.5, 0.9)
            wavy(x, rng.uniform(2, 4) * s, col, rng.choice((1, 2)), rng.uniform(2, 6) * s, rng.uniform(0, 6), soft=2.0)
        # knots: a dark heart, a ring, the grain swelling round them (kept off the top and bottom edges)
        for _ in range(1):
            x, y = x0 + rng.uniform(30, half - 30), rng.uniform(60, S - 60)
            rx, ry = rng.uniform(4, 6) * s, rng.uniform(6, 9) * s
            c.oval(x, y, rx * 2.2, ry * 2.4, tuple(b + (l - b) * 0.4), soft=6.0)
            c.oval(x, y, rx * 1.5, ry * 1.6, tuple(b + (d - b) * 0.55), soft=2.0)
            c.oval(x, y, rx * 1.15, ry * 1.2, tuple(b + (l - b) * 0.2), soft=1.6)
            c.oval(x, y, rx * 0.7, ry * 0.7, tuple(mix(b, d, 0.8)), soft=2.0)
        # seasoning checks: long thin dark cracks, partway up
        for _ in range(4):
            x, y = x0 + rng.uniform(15, half - 15), rng.uniform(40, S - 200)
            L = rng.uniform(70, 150) * s
            c.stroke(x, y, x + rng.uniform(-4, 4) * s, y + L, 1.0 * s, 3.2 * s, tuple(d * 0.7), soft=1.4)
        # worn, lighter patches
        for _ in range(10):
            x, y = x0 + rng.uniform(20, half - 20), rng.uniform(30, S - 30)
            c.oval(x, y, rng.uniform(10, 22) * s, rng.uniform(30, 60) * s, tuple(b + (l - b) * 0.25), soft=14.0)
    # (keep each half's edges clear of its neighbour's paint)
    return c.image(name)


def paint_stone(name, size=256, seed=5):
    """Pale buff stone that tiles both ways: soft warm and cool patches, a few fine cracks and specks."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S = size
    s = c.s
    base = lin("#E6D6B9")
    c.fill(tuple(base))

    def wrapped(fn):
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                fn(dx, dy)

    for _ in range(26):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = rng.choice((lin("#F2E8D4"), lin("#D9C29C"), lin("#D3CBBA"), lin("#EBDCC0")))
        rx, ry = rng.uniform(30, 90) * s, rng.uniform(20, 60) * s
        wrapped(lambda dx, dy: c.oval(x + dx, y + dy, rx, ry, tuple(col), soft=30.0, angle=rng.uniform(0, 3)))
    for _ in range(50):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        col = lin("#CDBDA0") if rng.random() < 0.6 else lin("#F7F0E2")
        r = rng.uniform(1.5, 4) * s
        wrapped(lambda dx, dy: c.disc(x + dx, y + dy, r, tuple(col), soft=2.0))
    for _ in range(5):
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        pts = [(x, y)]
        a = rng.uniform(0, TAU)
        for _ in range(4):
            a += rng.uniform(-0.6, 0.6)
            L = rng.uniform(15, 35) * s
            pts.append((pts[-1][0] + math.cos(a) * L, pts[-1][1] + math.sin(a) * L))
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            wrapped(lambda dx, dy: c.stroke(xa + dx, ya + dy, xb + dx, yb + dy, 2.4 * s, 1.6 * s, tuple(lin("#A8957A")), soft=1.6))
    return c.image(name)


LEAF_DARK, LEAF_LIGHT = lin("#6A9834"), lin("#D6E67C")
PINK = (lin("#C9607D"), lin("#EE97AE"), lin("#FAD3DD"))
CREAM = (lin("#E3A08A"), lin("#F7DCC8"), lin("#FDF1E6"))


def mix(a, b, t):
    return a + (b - a) * t


def paint_rose_picture(c, x, y, r, tone, rng):
    """A painted open rose seen from the front: outer petals, a lit cup, a dark curled heart."""
    deep, mid, pale = tone
    c.disc(x, y, r, tuple(mix(deep, mid, 0.55)), soft=1.6)
    turn = rng.uniform(0, TAU)
    for i in range(6):
        a = turn + i * TAU / 6
        c.oval(x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, r * 0.5, r * 0.4, tuple(mix(mid, pale, 0.35 + 0.3 * (math.sin(a) > 0))), soft=1.4, angle=a)
    c.disc(x, y, r * 0.66, tuple(mix(deep, mid, 0.75)), soft=1.6)
    for i in range(4):
        a = turn + 0.5 + i * TAU / 4
        c.oval(x + math.cos(a) * r * 0.3, y + math.sin(a) * r * 0.3, r * 0.34, r * 0.24, tuple(mix(mid, pale, 0.5)), soft=1.4, angle=a)
    c.disc(x, y, r * 0.28, tuple(deep), soft=1.6)
    for i in range(3):
        a = turn + i * 2.1
        c.stroke(x + math.cos(a) * r * 0.22, y + math.sin(a) * r * 0.22, x + math.cos(a + 1.3) * r * 0.26, y + math.sin(a + 1.3) * r * 0.26, 2.2 * c.s, 1.0 * c.s, tuple(pale), soft=1.4)
    c.oval(x - r * 0.35, y + r * 0.45, r * 0.3, r * 0.14, tuple(pale), soft=3.0, angle=0.4)


def paint_spray(c, cx, cy, R, rng, light=1.0, roses=0, stalks=6):
    """A round spray of rose leaves (leaflets in fives on stalks from the middle), radius R."""
    s = c.s
    dark, lite = LEAF_DARK * light, LEAF_LIGHT * light
    angles = [rng.uniform(0, TAU) for _ in range(stalks)]
    for a in angles:
        c.stroke(cx, cy, cx + math.cos(a) * R * 0.78, cy + math.sin(a) * R * 0.78, 4 * s, 2 * s, tuple(lin("#5B6A2A") * light))
    for layer in range(2):
        for a in angles:
            for t in (0.3, 0.58, 0.84):
                for side in (-1, 1, 0) if t == 0.84 else (-1, 1):
                    x = cx + math.cos(a) * R * t + rng.uniform(-3, 3) * s * layer
                    y = cy + math.sin(a) * R * t + rng.uniform(-3, 3) * s * layer
                    la = a + side * rng.uniform(0.7, 1.15)
                    L = R * rng.uniform(0.3, 0.38) * (1.15 if side == 0 else 1)
                    m = rng.uniform(0, 1)
                    base = mix(dark, lite, m * 0.35) * (1.12 if layer else 1)
                    tip = mix(dark, lite, 0.55 + m * 0.45) * (1.1 if layer else 1)
                    c.leaf(x, y, la, L, L * 0.6, tuple(base), tuple(tip))
    for i in range(roses):
        a = rng.uniform(0, TAU)
        d = R * rng.uniform(0.15, 0.5)
        paint_rose_picture(c, cx + math.cos(a) * d, cy + math.sin(a) * d, R * rng.uniform(0.25, 0.3), PINK if i % 3 != 1 else CREAM, rng)


def paint_trail(c, cx, cy, W, H, rng):
    """A drape: a few stems falling from the top middle, fanning and curving down at
    different lengths, rose leaves (in fives) along them, a bud at the longest one's end.
    (cx, cy) is the bottom-left of its W x H box."""
    s = c.s
    ox, oy = cx + W / 2, cy + H - 6 * s
    stems = []
    for i in range(4):
        L = H * rng.uniform(0.5, 0.92) if i else H * 0.92
        a = -math.pi / 2 + rng.uniform(-0.55, 0.55)
        bend = rng.uniform(-0.6, 0.6)
        pts = []
        for j in range(8):
            t = j / 7
            aa = a + bend * t
            if j == 0:
                pts.append((ox, oy))
            else:
                px, py = pts[-1]
                pts.append((px + math.cos(aa) * L / 7, py + math.sin(aa) * L / 7))
        pts = [(min(max(px, cx + 18 * s), cx + W - 18 * s), max(py, cy + 14 * s)) for px, py in pts]
        stems.append(pts)
        for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
            c.stroke(xa, ya, xb, yb, 3.6 * s, 3 * s, tuple(lin("#5B6A2A")))
    for layer in range(2):
        for pts in stems:
            for j, (x, y) in enumerate(pts[1:], 1):
                for side in (-1, 1):
                    a = math.atan2(pts[j][1] - pts[j - 1][1], pts[j][0] - pts[j - 1][0]) + side * rng.uniform(0.6, 1.1)
                    L = W * rng.uniform(0.15, 0.21)
                    m = rng.uniform(0, 1)
                    shade = 1.15 if layer else 1.0
                    c.leaf(x + rng.uniform(-3, 3) * s, y + rng.uniform(-3, 3) * s, a, L, L * 0.6, tuple(mix(LEAF_DARK, LEAF_LIGHT, m * 0.35) * shade), tuple(mix(LEAF_DARK, LEAF_LIGHT, 0.6 + m * 0.4) * shade))
    bx, by = stems[0][-1]
    c.oval(bx, by + 4 * s, 9 * s, 13 * s, tuple(PINK[0]), soft=1.6)
    c.oval(bx - 2 * s, by + 7 * s, 4 * s, 6 * s, tuple(PINK[1]), soft=1.6)


def paint_leaves(name):
    """The leaf picture, four parts: 0 a sunlit spray, 1 a shaded spray (for cards low and
    inside a clump), 2 a spray with roses, 3 a hanging trail with a rose and a bud."""
    rng = random.Random(21)
    c = k.Canvas(512)
    paint_spray(c, 128, 128, 112, rng, 1.08, roses=0, stalks=5)
    paint_spray(c, 384, 128, 112, rng, 0.78, roses=0, stalks=5)
    paint_spray(c, 128, 384, 110, rng, 1.0, roses=3, stalks=5)
    paint_trail(c, 268, 262, 232, 244, rng)
    return c.image(name)


def paint_bloom_top(c, x, y, R, tone, rng):
    """A rose seen from above, filling a circle of radius R: rings of cupped petals, each lit
    on its outer rim and shaded in its fold, round a deep curled heart."""
    deep, mid, pale = tone
    s = c.s
    c.disc(x, y, R, tuple(mix(mid, pale, 0.2)), soft=2.0)
    turn = rng.uniform(0, TAU)
    rings = [(7, 0.7, 0.36, 0.3, 0.55), (6, 0.5, 0.3, 0.24, 0.35), (5, 0.32, 0.24, 0.18, 0.15), (4, 0.17, 0.16, 0.12, 0.0)]
    for count, dist, rx, ry, light in rings:
        turn += 0.6
        for i in range(count):
            a = turn + i * TAU / count + rng.uniform(-0.1, 0.1)
            px, py = x + math.cos(a) * R * dist, y + math.sin(a) * R * dist
            # the petal (a broad cup), shaded towards the heart
            c.oval(px - math.cos(a) * R * ry * 0.3, py - math.sin(a) * R * ry * 0.3, R * rx, R * ry, tuple(mix(deep, mid, 0.45 + light * 0.5)), soft=6.0, angle=a + math.pi / 2)
            c.oval(px + math.cos(a) * R * ry * 0.15, py + math.sin(a) * R * ry * 0.15, R * rx * 0.85, R * ry * 0.7, tuple(mix(mid, pale, light * 0.5)), soft=8.0, angle=a + math.pi / 2)
            # its curled rim, lit: an arc along the outer edge
            half = TAU / count * 0.42
            rr = R * (dist + ry * 0.75)
            pts = [(x + math.cos(a + t * half) * rr, y + math.sin(a + t * half) * rr) for t in (-1, -0.5, 0, 0.5, 1)]
            for j, ((xa, ya), (xb, yb)) in enumerate(zip(pts, pts[1:])):
                w0 = (2 + 4 * math.sin(math.pi * j / 4)) * s * 2
                w1 = (2 + 4 * math.sin(math.pi * (j + 1) / 4)) * s * 2
                c.stroke(xa, ya, xb, yb, w0, w1, tuple(mix(mid, pale, 0.75 + 0.25 * light)), soft=2.5)
    c.disc(x, y, R * 0.1, tuple(deep * 0.85), soft=3.0)
    for i in range(3):
        a = turn + i * 2.1
        c.stroke(x + math.cos(a) * R * 0.05, y + math.sin(a) * R * 0.05, x + math.cos(a + 1.6) * R * 0.14, y + math.sin(a + 1.6) * R * 0.14, 5 * s, 2 * s, tuple(mix(mid, pale, 0.3)), soft=2.0)


def paint_blooms(name):
    """The 3D roses' picture: four roses seen from above (pink, pink, cream, cream)."""
    rng = random.Random(9)
    c = k.Canvas(512)
    for i, (x, y) in enumerate(((128, 128), (384, 128), (128, 384), (384, 384))):
        paint_bloom_top(c, x, y, 124, PINK if i < 2 else CREAM, rng)
    return c.image(name)


# ---------------------------------------------------------------------------
# Materials

def make_materials():
    global wood, stone_m, iron, leaves, blooms
    wood = k.picture_material("wood_pergola_rustic", paint_wood("pergola_rustic_wood"), cutout=False, rough=0.85, two_sided=False)
    stone_m = k.picture_material("stone_pergola_rustic", paint_stone("pergola_rustic_stone"), cutout=False, rough=0.92, two_sided=False)
    iron = k.material("iron_pergola_rustic", "#3A3330", "metal", rough=0.6, metal=0.4)
    if ROSES:
        leaves = k.picture_material("rose_leaves_own", paint_leaves("pergola_rustic_rose_leaves"), cutout=True, rough=0.75)
        blooms = k.picture_material("rose_blooms_own", paint_blooms("pergola_rustic_rose_blooms"), cutout=False, rough=0.7, two_sided=True)


# ---------------------------------------------------------------------------
# Timber: prisms (a side profile pushed out to a thickness), bevelled, with grain uv

_rng = random.Random(7)


def mesh_object(bm, mat, name):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def prism(profile, origin, s_axis, t_axis, depth, grain, bevel=0.025, segments=2, tone=None, name="timber"):
    """A timber: `profile` (s, t) points (anticlockwise) in the plane of s_axis and t_axis
    from `origin`, pushed `depth` either way along their cross product. Every edge bevelled.
    The grain runs along `grain` (the picture's v); u goes across the face."""
    S, T = Vector(s_axis).normalized(), Vector(t_axis).normalized()
    E = S.cross(T)
    O = Vector(origin)
    bm = bmesh.new()
    front = [bm.verts.new(O + S * a + T * b - E * depth / 2) for a, b in profile]
    back = [bm.verts.new(O + S * a + T * b + E * depth / 2) for a, b in profile]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    n = len(profile)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.verts) + list(bm.edges), offset=bevel, offset_type="OFFSET", segments=segments, profile=0.5, affect="EDGES", clamp_overlap=True)
    grain_uv(bm, Vector(grain).normalized(), tone)
    return mesh_object(bm, wood, name)


def grain_uv(bm, g, tone=None):
    """uv: v along the grain (2 m a picture), u across the face (2 m a picture, kept within one
    half of the picture: the piece's tone)."""
    a = g.cross(UP if abs(g.z) < 0.9 else Vector((1, 0, 0))).normalized()
    b = g.cross(a)
    uv = bm.loops.layers.uv.new("UVMap")
    tone = _rng.randrange(2) if tone is None else tone
    lo_a = min(v.co.dot(a) for v in bm.verts)
    lo_b = min(v.co.dot(b) for v in bm.verts)
    u0 = tone * 0.5 + _rng.uniform(0.02, 0.32)
    v0 = _rng.uniform(0, 1)
    for f in bm.faces:
        n = f.normal
        end = abs(n.dot(g)) > 0.75
        across = a if abs(n.dot(a)) < abs(n.dot(b)) else b
        lo = lo_a if across is a else lo_b
        for loop in f.loops:
            p = loop.vert.co
            if end:
                loop[uv].uv = (u0 + (p.dot(a) - lo_a) * 0.25, v0 + (p.dot(b) - lo_b) * 0.25)
            else:
                loop[uv].uv = (u0 + (p.dot(across) - lo) / 2.0, v0 + p.dot(g) / 2.0)


def beam_x(y, z0, h, w, x0, x1, cut=0.0, tone=None, bevel=0.025):
    """A timber along x, from x0 to x1, its bottom at z0, h tall, w wide; `cut`: how far the
    underside of each end is cut away at a slant (rafter tails)."""
    if cut:
        prof = [(x0, z0 + h * 0.45), (x0 + cut, z0), (x1 - cut, z0), (x1, z0 + h * 0.45), (x1, z0 + h), (x0, z0 + h)]
    else:
        prof = [(x0, z0), (x1, z0), (x1, z0 + h), (x0, z0 + h)]
    return prism(prof, (0, y, 0), (1, 0, 0), (0, 0, 1), w, (1, 0, 0), bevel=bevel, tone=tone, name="beam")


def beam_y(x, z0, h, w, y0, y1, cut=0.0, tone=None, bevel=0.025):
    if cut:
        prof = [(y0, z0 + h * 0.45), (y0 + cut, z0), (y1 - cut, z0), (y1, z0 + h * 0.45), (y1, z0 + h), (y0, z0 + h)]
    else:
        prof = [(y0, z0), (y1, z0), (y1, z0 + h), (y0, z0 + h)]
    # (s along y, t up: their cross product is -x, so the profile still winds the right way)
    return prism(prof, (x, 0, 0), (0, 1, 0), (0, 0, 1), w, (0, 1, 0), bevel=bevel, tone=tone, name="beam")


def brace(corner, out, d, w=0.12, tone=None):
    """A knee brace in the vertical plane through `corner` (the inside corner where a post's
    face meets a beam's underside), reaching `d` down the post and `d` along the beam the
    way `out` (a level unit vector). Its ends are cut to sit flat on both."""
    r = w * math.sqrt(2)
    e = 0.02  # (pushed a little into the post and the beam)
    prof = [(-e, -d), (d, e), (d - r, e), (-e, -d + r + e)]
    return prism(prof, corner, out, (0, 0, 1), w, Vector(out) + UP, bevel=0.025, segments=1, tone=tone, name="brace")


def stone_block(x, y, rng):
    """A pale stone block a post stands on: a bit wider at the foot, soft chunky edges, not quite square."""
    W, H = 0.36, BASE_H
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= W
        v.co.y *= W
        v.co.z = (v.co.z + 0.5) * H
    bmesh.ops.bevel(bm, geom=list(bm.verts) + list(bm.edges), offset=0.045, offset_type="OFFSET", segments=2, profile=0.55, affect="EDGES", clamp_overlap=True)
    for v in bm.verts:
        t = v.co.z / H
        f = 1.04 - 0.1 * t  # (wider at the foot)
        v.co.x = v.co.x * f + rng.uniform(-0.008, 0.008)
        v.co.y = v.co.y * f + rng.uniform(-0.008, 0.008)
        if v.co.z > 0.02:
            v.co.z += rng.uniform(-0.01, 0.006)
    uv = bm.loops.layers.uv.new("UVMap")
    ox, oy = rng.uniform(0, 1), rng.uniform(0, 1)
    bm.normal_update()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for loop in f.loops:
            p = loop.vert.co
            q = [(p.y, p.z), (p.x, p.z), (p.x, p.y)][ax]
            loop[uv].uv = (q[0] + ox, q[1] + oy)
    o = mesh_object(bm, stone_m, "stone")
    o.location = (x, y, 0)
    o.rotation_euler = (0, 0, rng.uniform(-0.06, 0.06))
    return o


def timber():
    rng = random.Random(11)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * PX, sy * PY
            stone_block(x, y, rng)
            # the post: from just inside the stone up to the beams' top
            h0 = BASE_H - 0.03
            prism([(-POST / 2, h0), (POST / 2, h0), (POST / 2, BEAM_TOP), (-POST / 2, BEAM_TOP)], (x, y, 0), (1, 0, 0), (0, 0, 1), POST, (0, 0, 1), bevel=0.03, segments=2, tone=0, name="post")
    # the long beams (front and back), out past the posts, their ends cut at a slant
    for sy in (-1, 1):
        beam_x(sy * PY, BEAM_TOP - BEAM_H, BEAM_H, BEAM_W, -2.62, 2.62, cut=0.14, tone=0, bevel=0.03)
    # the side beams (left and right), a little lower, between the long beams
    SIDE_H = 0.22
    for sx in (-1, 1):
        beam_y(sx * PX, BEAM_TOP - 0.03 - SIDE_H, SIDE_H, 0.16, -PY, PY, tone=1)
    # knee braces: each post to its long beam and its side beam
    under_long = BEAM_TOP - BEAM_H
    under_side = BEAM_TOP - 0.03 - SIDE_H
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * PX, sy * PY
            brace((x - sx * POST / 2, y, under_long), (-sx, 0, 0), 0.62)
            brace((x, y - sy * POST / 2, under_side), (0, -sy, 0), 0.55)
    # rafters across the long beams, their tails out past them
    for x in RAFTERS:
        beam_y(x + rng.uniform(-0.02, 0.02), BEAM_TOP, RAFT_H, RAFT_W, -PY - 0.42, PY + 0.42, cut=0.2, tone=rng.randrange(2))
    # slim battens on the rafters
    for y in BATTENS:
        beam_x(y, RAFT_TOP, BAT, BAT, -2.58, 2.58, tone=1, bevel=0.018)
    # the lantern hook under the middle rafter
    hz = BEAM_TOP
    k.box((0.07, 0.12, 0.014), iron, at=(0, 0, hz - 0.007), bevel=0.004, segments=1)
    k.cylinder(0.009, 0.1, iron, at=(0, 0, hz - 0.06), sides=6)
    hook = [(0, 0, hz - 0.1), (0, 0, hz - 0.135)] + [(0.028 - math.cos(t) * 0.028, 0, hz - 0.135 - math.sin(t) * 0.028) for t in (i / 8 * math.pi * 1.25 for i in range(1, 9))]
    k.tube(hook, [0.008] * (len(hook) - 1) + [0.006], iron, sides=5, up=(0, 1, 0), name="hook")


# ---------------------------------------------------------------------------
# The climbing rose

class Cards:
    """Leaf cards in one mesh, each showing one part of the leaf picture, and the soft normal
    each corner should have (out from its clump's middle)."""

    QUAD = {0: (0.0, 0.0, 0.5, 0.5), 1: (0.5, 0.0, 1.0, 0.5), 2: (0.0, 0.5, 0.5, 1.0), 3: (0.5, 0.5, 1.0, 1.0)}

    def __init__(self):
        self.bm = bmesh.new()
        self.uv = self.bm.loops.layers.uv.new("UVMap")
        self.normals = {}

    def card(self, p, right, up, w, h, part, soft, flip=False):
        p, r, u = Vector(p), Vector(right).normalized(), Vector(up).normalized()
        if flip:
            r = -r
        corners = [p - r * w - u * h, p + r * w - u * h, p + r * w + u * h, p - r * w + u * h]
        f = self.bm.faces.new([self.bm.verts.new(q) for q in corners])
        u0, v0, u1, v1 = self.QUAD[part]
        e = 0.004
        for loop, st in zip(f.loops, ((u0 + e, v0 + e), (u1 - e, v0 + e), (u1 - e, v1 - e), (u0 + e, v1 - e))):
            loop[self.uv].uv = st
        for q in corners:
            self.normals[key(q)] = soft(q)

    def facing(self, p, n, half, spin, part, soft):
        n = Vector(n).normalized()
        t1 = n.cross(UP if abs(n.z) < 0.95 else Vector((1, 0, 0))).normalized()
        t2 = n.cross(t1)
        r = t1 * math.cos(spin) + t2 * math.sin(spin)
        u = -t1 * math.sin(spin) + t2 * math.cos(spin)
        self.card(p, r, u, half, half, part, soft)

    def done(self):
        return mesh_object(self.bm, leaves, "rose_leaves")


def key(q):
    return (round(q[0], 3), round(q[1], 3), round(q[2], 3))


def dome(c, r, squash):
    """A soft normal: out from the clump's middle, as if the clump were a rounded mass, never pointing down much."""
    c = Vector(c)

    def f(q):
        d = Vector(q) - c
        d.z /= squash
        n = d.normalized() if d.length > 1e-6 else UP.copy()
        n.z = max(n.z, -0.25)
        return (n + UP * 0.35).normalized()
    return f


def rose(at, normal, size, pink, rng):
    """A 3D rose: a rounded, slightly cupped head with a scalloped edge, the painted rose
    (seen from above) projected onto it, so it has both a body and its petals."""
    rot = tuple(Vector(normal).normalized().to_track_quat("Z", "Y").to_euler())
    s = size
    prof = [(0.0, -0.32 * s), (0.62 * s, -0.24 * s), (0.98 * s, 0.02 * s), (0.92 * s, 0.3 * s), (0.5 * s, 0.46 * s), (0.0, 0.4 * s)]
    o = k.lathe(prof, blooms, at=at, sides=8, wave=(4, 0.07), rot=(rot[0], rot[1], rot[2] + rng.uniform(0, TAU)), name="rose")
    slot = (0 if pink else 2) + rng.randrange(2)
    cu, cv = 0.25 + 0.5 * (slot % 2), 0.25 + 0.5 * (slot // 2)
    me = o.data
    uvd = me.uv_layers[0].data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uvd[li].uv = (cu + co.x / (s * 1.08) * 0.245, cv + co.y / (s * 1.08) * 0.245)


class Climber:
    def __init__(self, rng):
        self.rng = rng
        self.cards = Cards()
        self.roses = []  # (place, facing, size, pink)

    def clump(self, c, r, squash=0.6, n=18, half=(0.13, 0.19), roses=2, below=-0.2, lean=None):
        """A rounded clump of leaf cards on the shell of a squashed ball (top and sides; a
        few inside), the shaded picture low down and inside, roses on its upper surface."""
        rng = self.rng
        c = Vector(c)
        soft = dome(c, r, squash)
        for i in range(n):
            # (spread evenly over the shell above `below`, by the golden angle)
            zt = 1 - (i + 0.5) / n * (1 - below)
            ring = math.sqrt(max(0.0, 1 - zt * zt))
            a = i * 2.39996 + rng.uniform(-0.3, 0.3)
            d = Vector((math.cos(a) * ring, math.sin(a) * ring, zt))
            if lean is not None:
                d = (d + Vector(lean) * 0.4).normalized()
            depth = rng.uniform(0.72, 1.0)
            p = c + Vector((d.x * r * depth, d.y * r * depth, d.z * r * squash * depth))
            nrm = (d + UP * 0.5 + Vector((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), 0))).normalized()
            part = 1 if (zt < 0.05 or depth < 0.8) else (2 if rng.random() < 0.45 else 0)
            self.cards.facing(p, nrm, rng.uniform(*half), rng.uniform(0, TAU), part, soft)
        for _ in range(roses):
            zt = rng.uniform(0.25, 0.95)
            ring = math.sqrt(1 - zt * zt)
            a = rng.uniform(0, TAU)
            d = Vector((math.cos(a) * ring, math.sin(a) * ring, zt))
            if lean is not None:
                d = (d + Vector(lean) * 0.4).normalized()
            p = c + Vector((d.x * r * 1.02, d.y * r * 1.02, d.z * r * squash * 1.02))
            big = 1.15 if p.y < -1.3 else 1.0  # (the front edge's roses, the ones you see first, a little bigger)
            self.roses.append((p, (d + UP * 0.3 + Vector((0, -0.35, 0))).normalized(), rng.uniform(0.085, 0.115) * big, rng.random() < 0.62))

    def trail(self, top, out, length, w=0.17):
        """A hanging trail of leaves from `top`, facing `out`, `length` down: square cards (the
        picture is square), a second one below for a long trail."""
        rng = self.rng
        out = Vector(out).normalized()
        right = UP.cross(out).normalized()
        right = (right + out * rng.uniform(-0.3, 0.3)).normalized()
        h = min(length / 2, 0.21)
        soft = dome(Vector(top) - out * 0.3 - UP * 0.3, 0.6, 1.0)
        p = Vector(top) + out * 0.03 - UP * h
        self.cards.card(p, right, UP + out * 0.08, h, h, 3, soft, flip=rng.random() < 0.5)
        if length > 2 * h + 0.1:
            h2 = (length - 2 * h) / 2 + 0.06
            h2 = min(h2, 0.2)
            q = p - UP * (h + h2 - 0.08) + right * rng.uniform(-0.05, 0.05) + out * 0.02
            self.cards.card(q, (right + out * 0.4).normalized(), UP, h2, h2, 3, soft, flip=rng.random() < 0.5)

    def done(self):
        self.cards.done()
        for p, n, s, pink in self.roses:
            rose(tuple(p), n, s, pink, self.rng)


def climbing_rose():
    rng = random.Random(5)
    cl = Climber(rng)
    top = RAFT_TOP  # (the rafters' top)

    # over the top: rounded clumps along the front and down the left (the rose's two sides),
    # thinner over the middle and the back right, gaps where the rafters show
    spots = []
    rows = [(-1.45, 1.0, 0.0, 0.0), (-0.85, 0.95, 0.12, 0.12), (-0.2, 0.9, 0.15, 0.2), (0.5, 0.88, 0.2, 0.35), (1.2, 0.85, 0.25, 0.4)]
    for y0, big, skip_left, skip_right in rows:
        x = -2.4 + rng.uniform(0, 0.15)
        while x < 2.45:
            if rng.random() > (skip_left if x < 0 else skip_right):
                spots.append((x + rng.uniform(-0.08, 0.08), y0 + rng.uniform(-0.14, 0.14), big))
            x += rng.uniform(0.4, 0.5)
    y = -0.4
    while y < 1.65:
        spots.append((-2.3 + rng.uniform(-0.06, 0.06), y, 0.95))
        y += rng.uniform(0.4, 0.5)
    for x, y, big in spots:
        r = rng.uniform(0.34, 0.44) * big
        # (roses mostly along the front edge and the left, where they're seen; few at the back)
        chance = 0.85 if y < -1.1 else (0.5 if (y < -0.5 or x < -1.9) else 0.18)
        cl.clump((x, y, top + 0.04), r, squash=0.58, n=11, half=(0.19, 0.27), roses=(2 if (y < -1.1 and rng.random() < 0.35) else 1) if rng.random() < chance else 0, below=-0.2)

    # spilling over the front beam and down: hanging clumps and trails, most on the left
    for x in (-2.5, -2.1, -1.7, -1.3, -0.85, -0.35, 0.3, 1.0, 1.75):
        left = x < -1.0
        cl.clump((x, -PY - 0.17, BEAM_TOP - (0.12 if left else 0.05)), 0.26 if left else 0.22, squash=0.9, n=7 if left else 5, half=(0.13, 0.17), roses=1 if (left or rng.random() < 0.4) else 0, below=-0.6, lean=(0, -1, -0.3))
        for _ in range(2 if left else (1 if rng.random() < 0.5 else 0)):
            cl.trail((x + rng.uniform(-0.14, 0.14), -PY - 0.15, BEAM_TOP - 0.04), (rng.uniform(-0.2, 0.2), -1, 0), rng.uniform(0.5, 0.85) if left else rng.uniform(0.35, 0.55), w=0.2)
    # and over the left side beam
    for y in (-1.2, -0.45, 0.35, 1.1):
        cl.clump((-PX - 0.18, y, BEAM_TOP - 0.1), 0.25, squash=0.9, n=6, half=(0.13, 0.17), roses=1, below=-0.6, lean=(-1, 0, -0.3))
        cl.trail((-PX - 0.14, y + rng.uniform(-0.15, 0.15), BEAM_TOP - 0.08), (-1, rng.uniform(-0.2, 0.2), 0), rng.uniform(0.4, 0.7), w=0.2)

    # climbing the front-left post from the ground (and, thinner, the back-left one from halfway)
    for (px, py), z0, every, roses in (((-PX, -PY), 0.25, 0.24, 0.8), ((-PX, PY), 1.1, 0.32, 0.5)):
        # the rose's stems, winding up round the post
        for phase in (0.0, 2.6):
            path, radii = [], []
            for i in range(15):
                t = i / 14
                z = (z0 - 0.15) + t * (BEAM_TOP - z0 + 0.15)
                a = phase + t * 6.0
                path.append((px + math.cos(a) * 0.125, py + math.sin(a) * 0.125, z))
                radii.append(0.02 - 0.01 * t)
            k.branch(path, radii, wood, sides=5, tile=0.8, name="stem")
        z = z0
        i = 0
        while z < BEAM_TOP - 0.05:
            a = i * 2.2 + rng.uniform(-0.5, 0.5)
            out = Vector((math.cos(a), math.sin(a), 0))
            # (mostly out the front and the outside, where they're seen)
            if out.dot(Vector((-1 if px < 0 else 1, -1 if py < 0 else 1, 0))) < -0.5:
                out = -out
            c = Vector((px, py, z)) + out * 0.16
            big = 0.2 + 0.07 * (z / BEAM_TOP)
            cl.clump(c, big, squash=1.1, n=7, half=(0.12, 0.16), roses=1 if rng.random() < roses else 0, below=-0.7, lean=tuple(out))
            z += every + rng.uniform(-0.03, 0.05)
            i += 1
    # a little over the front-right post's top
    cl.clump((PX + 0.12, -PY - 0.12, BEAM_TOP - 0.08), 0.24, squash=0.9, n=6, half=(0.12, 0.16), roses=1, below=-0.5, lean=(0.5, -1, 0))
    cl.done()
    return cl.cards.normals


# ---------------------------------------------------------------------------
# Finishing: like k.finish, with weighted normals on the solid parts (flat faces stay flat,
# the bevels round) and the leaves' soft normals

def finish(normals, budget):
    k._apply_all()
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = k._join(NAME)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
    bm.to_mesh(o.data)
    bm.free()
    me = o.data
    for p in me.polygons:
        p.use_smooth = True
    wn = o.modifiers.new("wn", "WEIGHTED_NORMAL")
    wn.mode = "FACE_AREA"
    wn.weight = 80
    wn.keep_sharp = True
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=wn.name)
    me = o.data
    loop_n = [Vector(n.vector) for n in me.corner_normals]
    leaf_idx = {i for i, m in enumerate(me.materials) if m and m.name == "rose_leaves_own"}
    for poly in me.polygons:
        if poly.material_index not in leaf_idx:
            continue
        for li in poly.loop_indices:
            q = me.vertices[me.loops[li].vertex_index].co
            n = normals.get(key(q))
            if n is not None:
                loop_n[li] = n
    me.normals_split_custom_set([tuple(n) for n in loop_n])
    size = k._pivot_bottom_middle(o)
    tris = k.triangles(o)
    per = {}
    for poly in me.polygons:
        nm = me.materials[poly.material_index].name
        per[nm] = per.get(nm, 0) + len(poly.vertices) - 2
    print(f"SUNRISE-MODEL triangles by material: {per}")
    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), NAME + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    k.export_selection(o)
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_materials="EXPORT", export_extras=True, export_normals=True)
    mats = [sl.material.name for sl in o.material_slots if sl.material]
    print(f"SUNRISE-MODEL name={NAME} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        k.preview(o, NAME, os.path.abspath(opts.preview), size)


def collision():
    """What stops you (docs/COLLISION.md): its four posts on their stone blocks, from the ground to the beams (a little
    wider than the blocks); its roof of beams and rafters, above your head (you walk under it)."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.collide_box((0.42, 0.42, BEAM_TOP), at=(sx * PX, sy * PY, 0))
    k.collide_box((2 * PX + 0.6, 2 * PY + 0.9, RAFT_TOP - (BEAM_TOP - BEAM_H) + 0.05), at=(0, 0, BEAM_TOP - BEAM_H))


k.empty_scene()
make_materials()
timber()
collision()
soft = climbing_rose() if ROSES else {}
finish(soft, budget=8000)

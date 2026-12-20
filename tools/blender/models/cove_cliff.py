"""Lantern Cove's Lily Falls V4: the layered rock cliff behind the pond and its narrow white falls
(section 08: docs/design/lantern-cove/section-08/v4/Lantern-Cove-08-v4.md; the art target 08-calm.png,
the water's behaviour reference.webp). A Model Script: see docs/BLENDER.md. Makes:

  cliff_cove          a 20 m long cliff of warm grey-tan limestone strata, 7.4 m tall over most of its length:
                      few long slabs (3-7.5 m) a layer, 0.45-1.45 m thick, slightly tilted and pinching, with
                      jagged chipped ends, cracks from their top edges and wavy faces. The two top slabs overhang
                      about 0.85-1.35 m over a deep near-black cavity set back 1.5-1.8 m; the middle layers step
                      in and out 0.3-0.8 m. East of the falls the strata fold down about 20 degrees into big tilted
                      mossy slabs reaching the grass (about 2.2 m at x = +12); to the west the cliff falls quickly
                      (about 5 m at x = -8), where big angular fallen boulders lie tumbled at its foot. A notch
                      1.3 m wide in the top at x = 0, its rounded lip at z = 7.0, the face below it recessed and
                      dark and wet. Moss and grass on the ledge tops and in soft patches over the faces.
  falls_column_cove   the falling water: a soft white column about 1 m wide slipping over the lip, falling
                      nearly straight down in front of the recessed face, made of overlapping strands with
                      feathered, wispy edges; a low translucent mist against the rock at its foot and a small
                      pale patch where it meets the pond.

Axes (both): +X east, -Y south (towards the pond), +Z up, in metres. Origin (0, 0, 0): the foot of the
falls at the pond's surface (both models placed at the same point).
  The cliff's front face: its base follows y = -0.05 x^2 from x = -8 to x = +12 (each layer set a little
  forward or back of that line: overhangs, recesses); the base goes down to z = -1. The top at H(x): 7.4 for
  -6 <= x <= 2.5; 7.4 - 0.55 (x - 2.5) east of it; 7.4 - 1.2 (-6 - x) west of it, built as ledges: each
  layer stops where its top stands half a layer above H(x), so the tops are within about +-0.5 m of H(x) (the
  tilted top slabs reach up to 7.87). The rock runs back 3.8 m (to y = y_face + 3.8).

Materials:
  cliff_cove_rock      a tiling painted rock grain (bedding lines, pits, soft mottling) times the vertex
                       colour (COLOR_0): baked ambient occlusion in the joints and under the overhangs, a
                       top-lit gradient, the wet dark face behind the falls and at the waterline, moss tint.
  cliff_cove_moss      moss on ledge tops (the solid lower part of its picture) and grass/moss fringe cards
                       on the edges (the cut-out upper part), times the vertex colour (olive greens).
  water_fall_column    the falling water (the game: transparent, opacity 0.85 x the picture's alpha, its
                       picture scrolled down: v runs down the fall, the picture tiles in v).
  water_mist_cove      the mist and the contact patch (the game: transparent, opacity 0.75 x alpha).

Build them:  pwsh -NoProfile -File tools/blender/make-model.ps1 cove_cliff
With previews it also renders a test scene (pond, grass, golden sun) from the opposite bank and a close view
of the falls, each beside its reference: tools/blender/previews/cliff_cove-vs-08calm.png and
falls_column_cove-vs-reference.png.
"""

import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
PREVIEWS = os.path.abspath(opts.preview) if opts.preview else None
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
REF_DIR = os.path.join(ROOT, "docs", "design", "lantern-cove", "section-08", "v4")


# =============================================================================================
# Small helpers

def rgb(h, light=1.0):
    """#RRGGBB -> 0..1 sRGB (pictures and vertex colours are painted as the hex says)."""
    return tuple(min(1.0, int(h[i : i + 2], 16) / 255 * light) for i in (1, 3, 5))


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def rgba(r, g, b, a):
    return np.array((r, g, b, a), np.float32)


def save_png(canvas, name):
    if not PREVIEWS:
        return
    img = bpy.data.images.new(name + "_dbg", canvas.size, canvas.size, alpha=True)
    img.pixels.foreach_set(np.clip(canvas.img, 0, 1).ravel())
    img.filepath_raw = os.path.join(PREVIEWS, name + ".png")
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


# =============================================================================================
# The layout

X_W, X_E = -8.0, 12.0     # the cliff's ends
Z_BASE = -1.0             # its base, under the pond and the ground
TOP = 7.4                 # its top over the middle
LIP_Z = 7.0               # the lip the water goes over
NOTCH = 0.65              # the notch's half width (1.3 m)
RECESS = 1.0              # the recessed, wet face below the lip: |x| < RECESS
D0 = 3.0                  # a block's local depth (the front 1.5 m true to size, the rest stretched to the back)
OV = 0.015                # blocks overlap their neighbours a little (no gaps to see through)

# the strata: the tops of the layers, bottom up (0.55 to 1.35 m thick)
LEVELS = [Z_BASE, 0.45, 1.05, 2.4, 2.85, 3.95, 4.5, 5.6, 6.25, 6.8, TOP]
NL = len(LEVELS) - 1
THICK = [LEVELS[i + 1] - LEVELS[i] for i in range(NL)]
# each layer's face, set back (+) or forward (-) of the base line: a plinth at the water, an uneven blocky
# face, a dark recessed band under the top, then two slabs overhanging (08-calm)
OFFSET = [-0.15, 0.35, -0.3, 0.5, -0.05, 0.55, 1.8, 1.5, -0.85, -1.35]


def softplus(t, k=0.8):
    return k * math.log1p(math.exp(t / k)) if t / k < 30 else t


def bend(x, z):
    """East of the falls the strata fold down at about 20 degrees towards the grass (08-calm's tilted slabs on its
    right); the base stays at z = -1."""
    return -0.36 * softplus(x - 3.0) * smooth(Z_BASE, Z_BASE + 1.6, z)


def face_y(x):
    return -0.05 * x * x


def H(x):
    if x > 2.5:
        return TOP - 0.55 * (x - 2.5)
    if x < -6.0:
        return TOP - 1.2 * (-6.0 - x)
    return TOP


def back_y(x):
    return face_y(x) + 3.8


def arc(x):
    """Length along the face's base line from x = 0 (for the pictures' u)."""
    a = 0.1
    return 0.5 * x * math.sqrt(1 + (a * x) ** 2) + math.asinh(a * x) / (2 * a)


def curve_normal(x):
    """The face's horizontal normal (pointing back, +Y side) at x."""
    n = Vector((0.1 * x, 1.0, 0.0))
    return n.normalized()


def x_end_east(i):
    """Where layer i ends on the east: where its (folded) top stands half its thickness above H."""
    top = LEVELS[i + 1]
    x = 2.5
    while x < 30:
        if top + bend(x, top) - H(x) >= 0.5 * THICK[i]:
            return x
        x += 0.02
    return 30.0


def x_end_west(i):
    return -6.0 - (TOP - (LEVELS[i + 1] - 0.5 * THICK[i])) / 1.2


def span(i):
    # (the lower layers' ends at the cliff's two ends staggered a little: not one flat cut)
    jw = 0.5 * ((i * 0.618 + 0.2) % 1.0)
    je = 0.5 * ((i * 0.382 + 0.5) % 1.0)
    return max(X_W + jw, x_end_west(i)), min(X_E - je, x_end_east(i))


# =============================================================================================
# Pictures

def wrap2(S, fn):
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            fn(dx, dy)


def paint_rock(name, size=1024):
    """Warm limestone grain, tiling both ways, light and near neutral (the colour is in the vertex colours):
    soft mottling, fine horizontal bedding lines (the strata), small pits, a few hairline cracks."""
    rng = random.Random(11)
    c = k.Canvas(size)
    S, s = size, c.s
    base = (0.93, 0.915, 0.89)
    c.fill(base)
    for count, r0, r1 in ((45, 60, 150), (140, 18, 50)):  # (soft mottling)
        for _ in range(count):
            x, y = rng.uniform(0, S), rng.uniform(0, S)
            r = rng.uniform(r0, r1) * s
            v = rng.uniform(0.86, 0.99)
            warm = rng.uniform(-0.02, 0.02)
            col = (v + warm, v, v * 0.97 - warm)
            sq, an = rng.uniform(0.7, 1.0), rng.uniform(0, 3.1)
            wrap2(S, lambda dx, dy: c.oval(x + dx, y + dy, r, r * sq, col, soft=r * 1.4 / s, angle=an))
    for _ in range(9):  # (bedding lines: thin, wavy, horizontal, a light line under each)
        y0 = rng.uniform(0, S)
        dark = rng.uniform(0.8, 0.88)
        w = rng.uniform(2.5, 6) * s
        ph, amp = rng.uniform(0, TAU), rng.uniform(2, 7) * s
        x = 0.0
        while x < S:
            L = rng.uniform(30, 120) * s
            if rng.random() < 0.45:
                ya = y0 + amp * math.sin(x / S * TAU * 2 + ph)
                yb = y0 + amp * math.sin((x + L) / S * TAU * 2 + ph)
                wrap2(S, lambda dx, dy: c.stroke(x + dx, ya + dy - w * 0.9, x + L + dx, yb + dy - w * 0.9, w * 0.8, w * 0.8, (0.97, 0.96, 0.94), soft=2.0))
                wrap2(S, lambda dx, dy: c.stroke(x + dx, ya + dy, x + L + dx, yb + dy, w, w * rng.uniform(0.5, 1.0), (dark, dark * 0.98, dark * 0.95), soft=1.8))
            x += L + rng.uniform(5, 40) * s
    for _ in range(3000):  # (fine grain)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        v = rng.uniform(0.85, 1.0)
        r = rng.uniform(1.2, 3.5) * s
        wrap2(S, lambda dx, dy: c.disc(x + dx, y + dy, r, (v, v * 0.99, v * 0.96), soft=2.5))
    for _ in range(220):  # (pits, a light rim below: lit from above)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(1.0, 3.0) * s
        d = rng.uniform(0.72, 0.82)
        wrap2(S, lambda dx, dy: c.disc(x + dx, y + dy - r * 0.6, r * 1.2, (0.98, 0.97, 0.95), soft=2.0))
        wrap2(S, lambda dx, dy: c.disc(x + dx, y + dy, r, (d, d * 0.97, d * 0.93), soft=1.5))
    for _ in range(40):  # (weathering streaks: soft, darker, running down)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        L = rng.uniform(60, 220) * s
        w = rng.uniform(8, 26) * s
        d = rng.uniform(0.86, 0.92)
        wrap2(S, lambda dx, dy: c.stroke(x + dx, y + dy, x + dx + rng.uniform(-6, 6) * s, y + dy - L, w, w * 0.4, (d, d * 0.985, d * 0.96), soft=w * 0.6 / s))
    for _ in range(40):  # (angular facets: flat, slightly lighter or darker patches)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(25, 70) * s
        v = rng.uniform(0.93, 1.0)
        an = rng.uniform(0, 3.1)
        wrap2(S, lambda dx, dy: c.oval(x + dx, y + dy, r, r * 0.8, (v, v * 0.99, v * 0.96), soft=r * 0.7 / s, angle=an))
    for _ in range(20):  # (cracks and fissures, mostly up and down, dark)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        L = rng.uniform(40, 150) * s
        a = math.pi / 2 + (rng.uniform(-0.25, 0.25) if rng.random() < 0.8 else rng.choice((-1, 1)) * rng.uniform(0.5, 0.9))
        x2, y2 = x + math.cos(a) * L, y + math.sin(a) * L
        d = rng.uniform(0.58, 0.72)
        wd = rng.uniform(1.8, 3.5) * s
        wrap2(S, lambda dx, dy: c.stroke(x + dx, y + dy, x2 + dx, y2 + dy, wd, 0.8 * s, (d, d * 0.96, d * 0.92), soft=1.6))
    for _ in range(40):  # (pale lichen speckles)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(6, 18) * s
        wrap2(S, lambda dx, dy: c.oval(x + dx, y + dy, r, r * 0.7, (0.95, 0.95, 0.93), soft=r * 0.8 / s))
    c.img[..., 3] = 1.0
    save_png(c, "cliff_cove_tex_rock")
    return c.image(name)


def paint_moss(name, size=512):
    """Moss, near neutral and light (the olive is in the vertex colours). v 0..0.68: a solid moss surface,
    tiling in u (ledge tops); v 0.70..1: a cut-out fringe of moss and grass blades along a solid strip at
    v = 0.72, tips up to v = 0.99, tiling in u (lip and drape cards)."""
    rng = random.Random(12)
    c = k.Canvas(size)
    S, s = size, c.s
    top = int(0.69 * S)
    c.img[:] = (0.9, 0.92, 0.86, 0.0)
    c.img[:top] = (0.9, 0.92, 0.86, 1.0)

    def wrapx(fn):
        for dx in (-S, 0, S):
            fn(dx)

    for _ in range(90):  # (cushions)
        x, y = rng.uniform(0, S), rng.uniform(6, top - 30 * s)
        r = rng.uniform(20, 55) * s
        v = rng.uniform(0.84, 1.0)
        wrapx(lambda dx: c.disc(x + dx, y, r, (v, v, v * 0.95), soft=r * 0.9 / s))
    for _ in range(1600):  # (stipple: short soft strokes)
        x, y = rng.uniform(0, S), rng.uniform(4, top - 6 * s)
        a = rng.uniform(0, TAU)
        L = rng.uniform(4, 10) * s
        v = rng.uniform(0.74, 0.85) if rng.random() < 0.5 else rng.uniform(0.95, 1.0)
        wrapx(lambda dx: c.stroke(x + dx, y, x + dx + math.cos(a) * L, y + math.sin(a) * L, 3.5 * s, 1.5 * s, (v, v, v * 0.94), soft=2.0))
    # (the fringe: a soft strip at the root, blades and tufts rising from it)
    y0 = 0.72 * S
    for _ in range(160):
        x = rng.uniform(0, S)
        r = rng.uniform(8, 16) * s
        v = rng.uniform(0.7, 0.85)
        wrapx(lambda dx: c.disc(x + dx, y0 + rng.uniform(-4, 4) * s, r, (v, v, v * 0.94), soft=3.0))
    for _ in range(420):
        x = rng.uniform(0, S)
        L = rng.uniform(0.05, 0.27) * S * (1.0 if rng.random() < 0.7 else 0.5)
        lean = rng.uniform(-0.35, 0.35)
        x2, y2 = x + math.sin(lean) * L, min(0.995 * S, y0 + math.cos(lean) * L)
        v = rng.uniform(0.78, 1.0)
        w = rng.uniform(3.5, 8) * s
        wrapx(lambda dx: c.stroke(x + dx, y0 - 4 * s, x2 + dx, y2, w, 1.0 * s, (v * 0.9, v, v * 0.88), soft=1.4))
    for _ in range(120):  # (small round tufts of moss along the root)
        x = rng.uniform(0, S)
        r = rng.uniform(5, 12) * s
        v = rng.uniform(0.85, 1.0)
        wrapx(lambda dx: c.disc(x + dx, y0 + rng.uniform(2, 14) * s, r, (v, v, v * 0.92), soft=1.8))
    # (straight colour under the cut-out edges, so nothing turns dark when the game shrinks the picture)
    a = c.img[..., 3:4]
    c.img[..., :3] = np.where(a > 0.01, c.img[..., :3], np.array((0.85, 0.88, 0.8), np.float32))
    save_png(c, "cliff_cove_tex_moss")
    return c.image(name)


def paint_column(name, size=512):
    """The falling water, tiling down v, soft and cloudy (no ruled lines). Left half (u 0..0.5): the dense core:
    milky white, alpha 0.9-1 in the middle with gentle cloudy changes in density, a few broad soft streaks, small
    sparkles, its sides feathered and ragged. Right half (u 0.5..1): wisps: the same cloud, thin and broken."""
    rng = random.Random(21)
    c = k.Canvas(size)
    S = size
    half = S // 2
    u = (np.arange(half) + 0.5) / half
    v = (np.arange(S) + 0.5) / S
    cloud = np.zeros((S, half), np.float32)
    streak = np.zeros((S, half), np.float32)
    edge_w = np.zeros(S, np.float32)
    for yi in range(S):
        a = v[yi] * TAU
        cy, sy = math.cos(a), math.sin(a)
        edge_w[yi] = noise.noise(Vector((cy * 1.4, sy * 1.4, 3.3))) + 0.5 * noise.noise(Vector((cy * 3.2, sy * 3.2, 7.7)))
        for xi in range(half):
            # (periodic in v: noise sampled round a circle; slow down the fall, quicker across: soft vertical grain)
            cloud[yi, xi] = noise.noise(Vector((u[xi] * 2.5, cy * 1.1, sy * 1.1))) + 0.5 * noise.noise(Vector((u[xi] * 5.0 + 3, cy * 2.3, sy * 2.3)))
            streak[yi, xi] = noise.noise(Vector((u[xi] * 7.0 + 9, cy * 0.7, sy * 0.7)))
    d = np.abs(u[None, :] * 2 - 1)
    # core: dense, softly varying
    rag = 0.84 + 0.1 * edge_w[:, None]
    side = np.clip((rag - d) / 0.42, 0, 1)
    side = side * side * (3 - 2 * side)
    dens = np.clip(0.94 + 0.16 * cloud - 0.12 * np.clip(-streak, 0, 1), 0, 1)
    c.img[:, :half, 3] = dens * side
    white = np.array((0.97, 0.99, 1.0), np.float32)
    cool = np.array((0.82, 0.9, 0.93), np.float32)
    t = np.clip(0.55 + 0.6 * streak + 0.3 * cloud, 0, 1)[..., None]
    c.img[:, :half, :3] = cool + (white - cool) * (0.55 + 0.45 * t)
    # wisps: thin broken cloud
    rag2 = 0.8 + 0.15 * edge_w[:, None]
    side2 = np.clip((rag2 - d) / 0.55, 0, 1)
    wisp = np.clip(0.35 + 0.5 * cloud + 0.35 * streak, 0, 1)
    c.img[:, half:, 3] = wisp * side2 * 0.85
    c.img[:, half:, :3] = white
    # small sparkles (bright, soft)
    for _ in range(70):
        x = rng.uniform(0.15, 0.85) * half + (half if rng.random() < 0.3 else 0)
        y = rng.uniform(0, S)
        r = rng.uniform(1.2, 2.6) * c.s
        for dy in (-S, 0, S):
            c.disc(x, y + dy, r, rgba(1.0, 1.0, 1.0, 1.0), soft=1.5)
    save_png(c, "falls_column_cove_tex_water")
    return c.image(name)


def paint_mist(name, size=512):
    """Left half: a mist veil (soft billows, densest at the bottom middle, fading up and to the sides).
    Right half: the pale contact patch on the pond (round, soft-edged, a little mottled)."""
    rng = random.Random(22)
    c = k.Canvas(size)
    S, s = size, c.s
    half = S // 2
    c.img[:] = (0.95, 0.97, 0.98, 0.0)
    # the veil: a smooth billowing noise field (no painted edges), densest at the bottom middle, fading to nothing
    # up and to the sides
    u = (np.arange(half) + 0.5) / half
    v = (np.arange(S) + 0.5) / S
    field = np.zeros((S, half), np.float32)
    for yi in range(S):
        for xi in range(0, half):
            q = Vector((u[xi] * 3.0, v[yi] * 2.2, 0.0))
            field[yi, xi] = noise.noise(q) + 0.5 * noise.noise(q * 2.3 + Vector((4, 1, 0)))
    billow = np.clip(0.62 + 0.55 * field, 0, 1.2)
    fade = np.clip(1 - np.abs(u * 2 - 1), 0, 1) ** 1.2
    fade = fade * fade * (3 - 2 * fade)
    up = np.clip(1 - v / 0.95, 0, 1) ** 1.3 * np.clip(v / 0.07, 0, 1)
    c.img[:, :half, 3] = np.clip(0.82 * billow * fade[None, :] * up[:, None], 0, 0.8)
    c.img[:, :half, :3] = (0.96, 0.98, 0.99)
    # the contact patch
    m, r0 = half + half / 2, half * 0.47
    for _ in range(90):
        a, r = rng.uniform(0, TAU), r0 * 0.75 * math.sqrt(rng.random())
        x, y = m + math.cos(a) * r, S / 2 + math.sin(a) * r
        rr = rng.uniform(10, 28) * s
        c.disc(x, y, rr, rgba(0.95, 0.98, 0.98, rng.uniform(0.3, 0.6)), soft=rr * 0.8 / s)
    yy, xx = np.mgrid[0:S, half:S] + 0.5
    dd = np.hypot(xx - m, yy - S / 2) / r0
    c.img[:, half:, 3] = np.clip(c.img[:, half:, 3] * 1.2, 0, 0.8) * np.clip(1 - dd, 0, 1) ** 1.2
    c.img[..., :3] = np.where(c.img[..., 3:4] > 0.01, c.img[..., :3], np.array((0.95, 0.97, 0.98), np.float32))
    save_png(c, "falls_column_cove_tex_mist")
    return c.image(name)


# =============================================================================================
# Materials

def vc_material(name, image, rough, cutout=False, two_sided=False):
    """The picture times the vertex colour "Col" (glTF: baseColorTexture x COLOR_0); cutout: alpha mask."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not two_sided
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = image
    vc = nt.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Col"
    mx = nt.nodes.new("ShaderNodeMix")
    mx.data_type = "RGBA"
    mx.blend_type = "MULTIPLY"
    mx.inputs[0].default_value = 1.0
    nt.links.new(tex.outputs["Color"], mx.inputs[6])
    nt.links.new(vc.outputs["Color"], mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = 0.0
    try:
        b.inputs["Specular IOR Level"].default_value = 0.2
    except KeyError:
        pass
    if cutout:
        rnd = nt.nodes.new("ShaderNodeMath")
        rnd.operation = "ROUND"
        nt.links.new(tex.outputs["Alpha"], rnd.inputs[0])
        nt.links.new(rnd.outputs[0], b.inputs["Alpha"])
        m.surface_render_method = "DITHERED"
    k._materials[name] = m
    return m


def water_material(name, image, rough):
    m = k.picture_material(name, image, cutout=True, rough=rough, two_sided=True)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    try:
        b.inputs["Specular IOR Level"].default_value = 0.3
    except KeyError:
        pass
    return m


# =============================================================================================
# The cliff's blocks

class Block:
    """One long slab of a layer: x from xa to xb, z from zb to zt (its bottom `ext` lower, hidden in the layer below),
    its front `off` back from the base line (plus `slope` per metre across it), tilted (top and bottom separately:
    the layer pinches), folded with the strata (bend), its ends jagged, a fissure or two cut into its face.
    exposed: nothing sits on it."""

    def __init__(self, layer, xa, xb, zb, zt, off, slope, exposed, rng, kind="block"):
        self.layer, self.xa, self.xb, self.zb, self.zt = layer, xa, xb, zb, zt
        self.off, self.slope, self.exposed, self.kind = off, slope, exposed, kind
        self.mid = (xa + xb) / 2
        self.rng = rng
        self.seed = Vector((rng.uniform(0, 90), rng.uniform(0, 90), rng.uniform(0, 90)))
        v = rng.uniform(0.92, 1.08)
        hue = rng.random()
        if hue < 0.3:   # (cooler grey)
            self.tone = (v * 0.96, v * 0.99, v * 1.04)
        elif hue < 0.5:  # (a touch warmer)
            self.tone = (v * 1.02, v * 1.0, v * 0.97)
        else:
            self.tone = (v, v, v)
        self.uv_off = (rng.random(), rng.random())
        self.undercut = 0.0 if kind == "lip" else rng.uniform(0.08, 0.3)
        self.tilt_t = self.tilt_b = 0.0
        self.ext = 0.0 if layer == 0 or kind == "lip" else 0.35
        self.cavity = 0.0
        self.jag_ends = (True, True)

    def front(self, u):
        return face_y(u) + self.off + self.slope * (u - self.mid)

    def top_at(self, u, depth):
        if self.kind == "lip":
            return LIP_Z + 0.03 * smooth(0.3, 2.5, depth)
        return self.zt

    def lo_hi(self):
        lo = self.xa - (OV if self.xa > X_W + 1e-6 else 0.0)
        hi = self.xb + (OV if self.xb < X_E - 1e-6 else 0.0)
        return lo, hi

    def to_world(self, p):
        """Local (x from lo, d back from the front, z up from the bottom; zf 0..1 bottom to top) -> world."""
        lo, hi = self.lo_hi()
        u = lo + p.x
        d = p.y
        h = self.zt - (self.zb - self.ext)
        zf = clamp(p.z / h, -0.2, 1.2)
        wave = 0.0 if self.kind == "lip" or abs(u) < RECESS + 0.1 else 0.14 * noise.noise(Vector((u * 0.55, self.layer * 3.1, 0.5))) * math.sin(math.pi * clamp(zf))
        front = self.front(u) + self.undercut * (1 - zf) + wave
        if d <= 1.5:
            y = front + d
        else:
            y = front + 1.5 + (d - 1.5) / (D0 - 1.5) * max(0.4, back_y(u) - front - 1.5)
        zb = self.zb - self.ext + self.tilt_b * (u - self.mid)
        zt = self.top_at(u, y - front) + self.tilt_t * (u - self.mid)
        z = zb + p.z / h * (zt - zb)
        z += bend(u, z)
        return Vector((u, y, z))

    def build(self, mat):
        rng = self.rng
        lo, hi = self.lo_hi()
        w = hi - lo
        h = self.zt - (self.zb - self.ext)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector(((v.co.x + 0.5) * w, (v.co.y + 0.5) * D0, (v.co.z + 0.5) * h))
        bw = min(0.16 if self.kind == "lip" else rng.uniform(0.04, 0.06), 0.3 * h, 0.3 * w)
        segs = 2 if self.kind == "lip" else 1
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bw, offset_type="OFFSET", segments=segs, profile=0.55, affect="EDGES", clamp_overlap=True)
        # cuts: across (the curve, the colours), fissures, back (overhangs, the top), and one along the middle
        near = self.xb > -3.0 and self.xa < 3.0
        n_u = max(1, math.ceil(w / (0.55 if near else 0.75)))
        cuts = [w * j / n_u for j in range(1, n_u)]
        fissures = []
        if self.kind != "lip" and w > 2.6:
            for _ in range(1 if w < 5.5 else 2):
                c = rng.uniform(0.25, 0.75) * w
                if all(abs(c - f) > 0.8 for f in fissures):
                    fissures.append(c)
        for c in fissures:
            cuts += [c - 0.09, c, c + 0.09]
        chips = []
        if self.kind != "lip":
            for _ in range(rng.choice((2, 3, 3)) if w > 2.0 else 1):
                c = rng.uniform(0.15, 0.85) * w
                if all(abs(c - f) > 0.5 for f in fissures + [ch[0] for ch in chips]):
                    r = rng.uniform(0.18, 0.4)
                    chips.append((c, r, rng.uniform(0.1, 0.22), rng.random() < 0.7))
                    cuts += [c - r, c, c + r]
        for c in sorted(cuts):
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(c, 0, 0), plane_no=(1, 0, 0))
        for dcut in ((0.7, 1.6) if self.exposed else (0.8,)):
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, dcut, 0), plane_no=(0, 1, 0))
        if self.kind != "lip" and (self.zt - self.zb) > 0.5:
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, self.ext + (self.zt - self.zb) * rng.uniform(0.4, 0.6)), plane_no=(0, 0, 1))
        diag = []
        if self.kind != "lip" and w > 3.0 and rng.random() < 0.6:
            # (a diagonal fracture across the face: a groove along a slanted cut)
            a = rng.uniform(0.6, 1.1) * rng.choice((-1, 1))
            nrm = Vector((math.cos(a), 0.0, math.sin(a)))
            co = Vector((rng.uniform(0.3, 0.7) * w, 0.0, self.ext + (self.zt - self.zb) * 0.5))
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=nrm)
            diag = [g for g in res["geom_cut"] if isinstance(g, bmesh.types.BMVert)]
        for v in diag:
            if v.co.y < 0.35:
                v.co.y += rng.uniform(0.08, 0.14) * (1 - v.co.y / 0.35)
        if self.kind != "lip":
            # fissures: a V cut into the face and the top
            for c in fissures:
                depth = rng.uniform(0.18, 0.32)
                reach = rng.uniform(0.3, 0.6)  # (a crack from the top edge part way down, not a joint)
                for v in bm.verts:
                    if abs(v.co.x - c) < 0.01:
                        down = clamp((v.co.z - h * (1 - reach)) / (h * reach))
                        if v.co.y < 0.5:
                            v.co.y += depth * (1 - v.co.y / 0.5) * down
                        if v.co.z > h - 0.2:
                            v.co.z -= depth * 0.5
            # chips: angular notches broken out of the front edges
            for c, r, depth, top in chips:
                for v in bm.verts:
                    dx = abs(v.co.x - c)
                    if dx > r + 1e-4 or v.co.y > 0.2:
                        continue
                    k_ = 1 - dx / r
                    if top and v.co.z > h - 0.2:
                        v.co.y += depth * k_ * (1 - v.co.y / 0.2)
                        v.co.z -= depth * 0.8 * k_
                    elif not top and v.co.z < self.ext + 0.2:
                        v.co.y += depth * k_ * (1 - v.co.y / 0.2)
                        v.co.z += depth * 0.6 * k_
            # jagged, chipped ends: the end faces pushed in and out along their height and depth
            for side, on in ((0, self.jag_ends[0]), (1, self.jag_ends[1])):
                if not on:
                    continue
                x_end = 0.0 if side == 0 else w
                for v in bm.verts:
                    if abs(v.co.x - x_end) < 0.2:
                        j = 0.32 * noise.noise(Vector((v.co.z * 1.6, v.co.y * 0.9, self.seed.x + side * 7)))
                        if v.co.y < 0.4:
                            j += 0.15  # (the front corner chipped back)
                        v.co.x += j if side == 0 else -j
            # worn, chipped corners along the front
            corners = [Vector((cx, 0.0, cz)) for cx in (0, w) for cz in (0, h)]
            for cn in rng.sample(corners, rng.choice((2, 3))):
                depth = rng.uniform(0.1, 0.28)
                reach = min(0.7, 0.6 * min(w, h + 0.3))
                for v in bm.verts:
                    dd = (v.co - cn).length
                    if dd < reach:
                        v.co += (Vector((w / 2, 0.8, h / 2)) - cn).normalized() * depth * (1 - dd / reach)
        amp = 0.012 if self.kind == "lip" else 0.035
        for v in bm.verts:
            q = v.co * 0.9 + self.seed
            v.co += Vector((noise.noise(q), noise.noise(q + Vector((5.1, 0, 0))), noise.noise(q + Vector((0, 7.3, 0))))) * amp
        zf = []
        for v in bm.verts:
            zf.append(clamp((v.co.z - self.ext) / max(0.2, self.zt - self.zb)))
            v.co = self.to_world(v.co)
        bm.normal_update()
        me = bpy.data.meshes.new("block")
        bm.to_mesh(me)
        bm.free()
        at = me.attributes.new("zf", "FLOAT", "POINT")
        for i, f in enumerate(zf):
            at.data[i].value = f
        o = bpy.data.objects.new("block", me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(mat)
        self.obj = o
        return o


def layer_breaks(i, rng):
    lo, hi = span(i)
    forced = []
    for j in range(i + 1, NL):  # (each layer above ends somewhere: a joint there, so a tread is its own slab)
        forced += [x_end_east(j), x_end_west(j)]
    if i >= NL - 2:
        forced += [-NOTCH, NOTCH]
    else:
        forced += [-RECESS, RECESS]
    forced = sorted(x for x in forced if lo + 0.5 < x < hi - 0.5)
    clean = []
    for x in forced:  # (no slivers between forced joints)
        if clean and x - clean[-1] < 0.6:
            continue
        clean.append(x)
    wmin, wmax = (3.5, 7.5) if i >= NL - 2 else (3.0, 6.5)
    out = [lo]
    cur = lo
    for nf in clean + [hi]:
        while nf - cur > wmax:
            w = rng.uniform(wmin, wmax)
            if nf - (cur + w) < 1.5:
                w = (nf - cur) / 2
            cur += w
            out.append(cur)
        cur = nf
        out.append(nf)
    return out


def build_blocks(rock):
    rng = random.Random(8)
    blocks = []
    for i in range(NL):
        xs = layer_breaks(i, rng)
        above = span(i + 1) if i + 1 < NL else None
        for xa, xb in zip(xs[:-1], xs[1:]):
            if xb - xa < 0.05:
                continue
            mid = (xa + xb) / 2
            zb, zt = LEVELS[i], LEVELS[i + 1]
            kind = "block"
            if i == NL - 1 and abs(mid) < NOTCH:
                continue  # (the notch)
            if i == NL - 2 and abs(mid) < NOTCH:
                kind = "lip"
                zt = LIP_Z
            exposed = kind == "lip" or above is None or not (above[0] + 0.01 < mid < above[1] - 0.01)
            off = OFFSET[i]
            cav = 0.0
            if i >= NL - 2:  # (the overhanging top slabs: a little less west of the falls, less near the ends)
                off *= (0.85 if mid < 0 else 1.0) * smooth(-7.5, -4.5, mid)
            if i in (6, 7):  # (the deep cavity under them: deepest from left of the falls to well right of it)
                cav = smooth(-6.5, -3.5, mid) * smooth(8.5, 5.5, mid)
                off = 0.3 + (off - 0.3) * cav
            if i <= 5:  # (east of the falls the lower slabs step forward)
                off -= 0.16 * (6 - i) * smooth(2.0, 6.0, mid)
            off += rng.uniform(-0.15, 0.15)
            slope = rng.uniform(-0.06, 0.06)
            if exposed and kind == "block" and i < NL - 1:
                off -= rng.uniform(0.1, 0.3)  # (the stepped ledges: their slabs a little proud)
            in_recess = abs(mid) < RECESS and i < NL - 2
            if kind == "lip":
                off, slope = 0.05, 0.0
            elif in_recess:
                off, slope = max(0.4 if i > 0 else 0.22, off) + rng.uniform(0.0, 0.05), 0.0
            if exposed and kind == "block":
                zt += rng.uniform(-0.05, 0.07)
            b = Block(i, xa, xb, zb, zt, off, slope, exposed, rng, kind)
            b.cavity = cav if not in_recess else 0.0
            if kind == "block" and not in_recess:
                big = i >= NL - 2 and rng.random() < 0.5
                t = math.tan(math.radians(rng.uniform(3, 6) if big else rng.uniform(0.8, 2.5))) * rng.choice((-1, 1))
                b.tilt_t = t
                b.tilt_b = t + rng.uniform(-0.03, 0.03)
            if in_recess:
                b.undercut = 0.04
            # (no jagged ends into the falls' notch or its recessed face)
            b.jag_ends = (not any(abs(xa - e) < 0.05 for e in (NOTCH, -NOTCH, RECESS, -RECESS)),
                          not any(abs(xb - e) < 0.05 for e in (NOTCH, -NOTCH, RECESS, -RECESS)))
            if kind == "lip" or in_recess:
                b.jag_ends = (False, False)
            b.build(rock)
            blocks.append(b)
    return blocks


# =============================================================================================
# Fallen boulders at the west foot: big angular blocks, corners cut off, tumbled and partly sunk

class Boulder:
    def __init__(self, at, size, rot, rng):
        self.at, self.size, self.rot, self.rng = Vector(at), Vector(size), rot, rng
        self.seed = Vector((rng.uniform(0, 90), rng.uniform(0, 90), rng.uniform(0, 90)))
        f = rng.uniform(0.92, 1.0)
        self.tone = (f, f, f * 1.01)
        self.uv_off = (rng.random(), rng.random())
        self.exposed, self.layer, self.kind = True, -1, "boulder"

    def build(self, mat):
        rng = self.rng
        sx, sy, sz = self.size
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
        # cut two to four corners off: big angular facets
        for _ in range(rng.choice((5, 6, 7))):
            cn = Vector((rng.choice((-1, 1)) * sx / 2, rng.choice((-1, 1)) * sy / 2, rng.choice((-1, 1)) * sz / 2))
            n = Vector((cn.x / sx, cn.y / sy, cn.z / sz)).normalized()
            n = (n + Vector((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)))).normalized()
            dist = cn.dot(n) * rng.uniform(0.5, 0.8)
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=n * dist, plane_no=n, clear_outer=True)
            edges = [e for e in res["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
            if edges:
                bmesh.ops.holes_fill(bm, edges=edges, sides=0)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > 0.35]
        bmesh.ops.bevel(bm, geom=sharp, offset=0.05, offset_type="OFFSET", segments=1, affect="EDGES", clamp_overlap=True)
        # fractures: two or three grooves along slanted cuts through the block
        for _ in range(rng.choice((2, 3))):
            nrm = Vector((rng.uniform(-1, 1), rng.uniform(-0.4, 0.4), rng.uniform(-1, 1))).normalized()
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector((rng.uniform(-0.25, 0.25) * sx, 0, rng.uniform(-0.25, 0.25) * sz)), plane_no=nrm)
            g = rng.uniform(0.06, 0.12)
            for v in res["geom_cut"]:
                if isinstance(v, bmesh.types.BMVert) and v.co.length > 1e-6:
                    v.co -= v.co.normalized() * g
        for v in bm.verts:
            q = v.co * 0.8 + self.seed
            v.co += Vector((noise.noise(q), noise.noise(q + Vector((5.1, 0, 0))), noise.noise(q + Vector((0, 7.3, 0))))) * 0.03
        from mathutils import Euler
        R = Euler(self.rot).to_matrix()
        for v in bm.verts:
            v.co = R @ v.co + self.at
        bm.normal_update()
        me = bpy.data.meshes.new("boulder")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("boulder", me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(mat)
        self.obj = o
        return o


BOULDERS = [  # (centre, size, rotation): leaning on the cliff's west end, tumbled in front, one in the pond
    ((-8.7, -3.5, 1.1), (3.2, 2.7, 2.8), (0.3, -0.42, 0.55)),
    ((-6.7, -4.3, 0.45), (2.5, 2.3, 2.1), (-0.38, 0.22, 0.75)),
    ((-10.1, -5.9, 0.35), (2.4, 2.2, 1.9), (0.2, 0.45, -0.45)),
    ((-4.6, -3.2, 0.15), (2.1, 1.9, 1.7), (0.42, -0.25, 1.05)),
]


# =============================================================================================
# Ambient occlusion, colour and moss (vertex colours), hidden faces, pictures' coordinates

ROCK_TONES = [rgb(h) for h in ("#C8B193", "#BFAD93", "#C6AC8B", "#BAAE9B", "#CAB18F", "#C0A887")]
FACE = rgb("#A99C8A")
TOPC = rgb("#CDBB9F")
SHADE = rgb("#6B5F50")
CAVE = rgb("#3A332B")
MOSS_TUFT = rgb("#5E7336")
WET = rgb("#403C35")
MOSS_DARK = rgb("#7F9446")
MOSS_LIGHT = rgb("#A5B062")


def hemisphere(n, seed=3):
    rng = random.Random(seed)
    out = []
    for i in range(n):
        u, v = (i + rng.random()) / n, rng.random()
        r = math.sqrt(u)
        a = TAU * v
        out.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(max(0.0, 1 - u)))))
    return out


def union_bvh(parts, extra=()):
    verts, polys = [], []
    for p in parts:
        base = len(verts)
        verts.extend(v.co.copy() for v in p.obj.data.vertices)
        polys.extend([base + i for i in poly.vertices] for poly in p.obj.data.polygons)
    for quad in extra:
        base = len(verts)
        verts.extend(Vector(v) for v in quad)
        polys.append([base, base + 1, base + 2, base + 3])
    return BVHTree.FromPolygons(verts, polys)


def wetness(p):
    """The face behind the falls and its lip: dark and wet; the waterline: damp."""
    w = smooth(1.25, 0.7, abs(p.x)) * smooth(LIP_Z + 0.15, LIP_Z - 0.05, p.z) * smooth(1.6, 0.6, p.y - face_y(p.x))
    spray = smooth(3.0, 1.0, abs(p.x)) * smooth(3.6, 0.8, p.z) * smooth(2.0, 0.8, p.y - face_y(p.x)) * 0.95
    return max(w, spray, 0.55 * smooth(0.5, 0.0, p.z))


def moss_weight(p, n, ao, zf=0.5, cavity=0.0):
    """Moss and grass only on ledge tops and the tilted slabs' upper surfaces, in soft patches, and a few streaks
    in the joints; never tinting the faces."""
    f = p * 0.55
    big = noise.noise(f + Vector((3, 1, 7))) + 0.5 * noise.noise(f * 2.4 + Vector((1, 9, 4)))
    patch = smooth(-0.45, 0.1, big)
    up = smooth(0.45, 0.8, n.z)
    m = up * patch
    m = max(m, 0.7 * patch * smooth(0.86, 0.97, zf) * smooth(-0.3, 0.2, n.z))  # (creeping over a mossy ledge's lip)
    streak = smooth(0.62, 0.4, ao) * smooth(0.25, 0.5, big) * smooth(-0.1, 0.3, n.z) * 0.7
    m = max(m, streak)
    m *= 1.0 - 0.8 * wetness(p)
    m *= 1.0 - 0.9 * cavity * (1 - up)
    return clamp(m, 0.0, 0.95)


def colour_rock(parts):
    bvh = union_bvh(parts, extra=[((-30, -30, -0.3), (30, -30, -0.3), (30, 30, -0.3), (-30, 30, -0.3))])
    dirs = hemisphere(18)
    up = Vector((0, 0, 1))
    for part in parts:
        me = part.obj.data
        attr = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
        moss_attr = me.attributes.new("moss", "FLOAT", "POINT")
        zfa = me.attributes.get("zf")
        tone = part.tone
        cav = getattr(part, "cavity", 0.0)
        vcol = []
        for v in me.vertices:
            n = v.normal.normalized()
            q = up.rotation_difference(n)
            hit = 0.0
            for d in dirs:
                loc, _, _, dist = bvh.ray_cast(v.co + n * 0.01, q @ d, 1.8)
                if loc is not None:
                    hit += (1 - dist / 1.8) ** 1.3
            ao = 1 - hit / len(dirs)
            p = v.co
            zf = zfa.data[v.index].value if zfa else 0.5
            f = p * 0.5 + part.seed
            var = 1.0 + 0.07 * noise.noise(f) + 0.04 * noise.noise(f * 3.1)
            base = tuple(b * t * var for b, t in zip(FACE, tone))
            top = tuple(b * t * var for b, t in zip(TOPC, tone))
            upn = smooth(0.25, 0.85, n.z)
            c = mix(base, top, upn)
            c = mix(c, top, 0.35 * smooth(0.6, 1.0, zf) * (1 - upn))  # (a slab's upper face lighter: top-lit)
            g = 0.5 + 0.5 * ao ** 1.6
            c = tuple(x * g for x in c)
            c = mix(c, SHADE, (1 - ao) * 0.6)
            c = mix(c, CAVE, 0.6 * smooth(-0.3, -0.8, n.z))  # (undersides of the overhangs)
            c = mix(c, CAVE, 0.88 * cav * (1 - upn))           # (the deep cavity under the top slabs)
            w = wetness(p)
            c = mix(c, WET, w * 0.92)
            m = moss_weight(p, n, ao, zf, cav)
            if part.kind == "boulder":
                m *= 0.5  # (the fallen boulders: a little moss on their tops only)
            t = 0.5 + 0.6 * noise.noise(p * 1.3 + Vector((5, 5, 5)))
            mc = mix(MOSS_DARK, MOSS_LIGHT, t * (0.6 + 0.4 * upn))
            if noise.noise(p * 3.7 + Vector((2, 8, 1))) > 0.35:
                mc = MOSS_TUFT
            mc = tuple(x * (0.7 + 0.3 * ao) for x in mc)
            c = mix(c, mc, m)
            c = tuple(min(1.0, x / 0.95) for x in c)  # (the picture is about 0.95: divided out)
            vcol.append(c)
            moss_attr.data[v.index].value = m
        for poly in me.polygons:
            for li in poly.loop_indices:
                attr.data[li].color_srgb = (*vcol[me.loops[li].vertex_index], 1.0)
        if zfa:
            me.attributes.remove(zfa)


def inside_any(p, parts, skip):
    for b in parts:
        if b is skip:
            continue
        lo, hi = b.bb
        if not (lo.x <= p.x <= hi.x and lo.y <= p.y <= hi.y and lo.z <= p.z <= hi.z):
            continue
        loc, nrm, _, _ = b.bvh.find_nearest(p)
        if loc is not None and (p - loc).dot(nrm) < 0:
            return True
    return False


def buried(p):
    return p.z < Z_BASE + 0.05 or p.y > back_y(p.x) - 0.01 or (p.z < -0.6)


def cull(parts):
    deps = bpy.context.evaluated_depsgraph_get()
    for b in parts:
        b.bvh = BVHTree.FromObject(b.obj, deps)
        pts = [v.co for v in b.obj.data.vertices]
        b.bb = (Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))), Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))
    gone_total = 0
    for b in parts:
        bm = bmesh.new()
        bm.from_mesh(b.obj.data)
        bm.normal_update()
        gone = []
        for f in bm.faces:
            n = f.normal
            pts = [v.co + n * 0.03 for v in f.verts] + [f.calc_center_median() + n * 0.03]
            if all(buried(p) or inside_any(p, parts, b) for p in pts):
                gone.append(f)
        bmesh.ops.delete(bm, geom=gone, context="FACES")
        gone_total += len(gone)
        bm.to_mesh(b.obj.data)
        bm.free()
    print(f"SUNRISE-MODEL hidden faces taken away: {gone_total}")


TILE = 2.0  # (metres per rock picture: 1024 px -> 512 px/m)


def uv_and_moss(parts, moss_threshold=0.55):
    for b in parts:
        me = b.obj.data
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
        uv = me.uv_layers[0]
        moss = me.attributes["moss"]
        ou, ov = b.uv_off
        for f in me.polygons:
            n = f.normal
            cx = f.center.x
            mavg = sum(moss.data[i].value for i in f.vertices) / len(f.vertices)
            is_moss = n.z > 0.55 and mavg > moss_threshold
            f.material_index = 1 if is_moss else 0
            cn = curve_normal(cx)
            nh = Vector((n.x, n.y, 0))
            for li in f.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co
                depth = p.y - face_y(p.x)
                if is_moss:
                    uv.data[li].uv = (arc(p.x) / 1.6 + ou, 0.02 + 0.15 * clamp(depth + 1.0, 0.0, 4.4))
                elif abs(n.z) > 0.7:
                    uv.data[li].uv = (arc(p.x) / TILE + ou, depth / TILE + ov)
                elif abs(nh.dot(cn)) >= 0.6 * max(nh.length, 1e-6):
                    uv.data[li].uv = (arc(p.x) / TILE + ou, p.z / TILE + ov)
                else:
                    uv.data[li].uv = (depth / TILE + ou, p.z / TILE + ov)
        me.attributes.remove(me.attributes["moss"])


def boulder_uv(parts):
    """Boulders: box-projected (they're turned, so no curve to follow)."""
    for b in parts:
        me = b.obj.data
        uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
        moss = me.attributes["moss"]
        ou, ov = b.uv_off
        for f in me.polygons:
            n = f.normal
            mavg = sum(moss.data[i].value for i in f.vertices) / len(f.vertices)
            is_moss = n.z > 0.6 and mavg > 0.4
            f.material_index = 1 if is_moss else 0
            ax = max(range(3), key=lambda i: abs(n[i]))
            for li in f.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co
                if is_moss:
                    uv.data[li].uv = (p.x / 1.6 + ou, 0.05 + 0.12 * ((p.y + 8) % 4.5))
                    continue
                a, bb = (p.y, p.z) if ax == 0 else ((p.x, p.z) if ax == 1 else (p.x, p.y))
                uv.data[li].uv = (a / TILE + ou, bb / TILE + ov)
        me.attributes.remove(me.attributes["moss"])


# =============================================================================================
# Moss and grass lips: cut-out fringe cards along the top edges, moss hanging over some ledges

class Strips:
    def __init__(self, mat, name):
        self.mat, self.name = mat, name
        self.verts, self.faces, self.uvs, self.cols = [], [], [], []

    def add(self, roots, tips, u0, col_root, col_tip, tile=1.4):
        """A strip card: roots[i] -> tips[i]; u along it in metres / tile, v 0.72 (root) to 0.985 (tip)."""
        run = 0.0
        i0 = len(self.verts)
        for i, (r, t) in enumerate(zip(roots, tips)):
            if i:
                run += (r - roots[i - 1]).length
            self.verts += [tuple(r), tuple(t)]
            self.uvs += [(u0 + run / tile, 0.715), (u0 + run / tile, 0.985)]
            self.cols += [col_root, col_tip]
        for i in range(len(roots) - 1):
            a = i0 + 2 * i
            self.faces.append((a, a + 2, a + 3, a + 1))

    def build(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        uv = me.uv_layers.new(name="UVMap")
        col = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
        for poly in me.polygons:
            poly.use_smooth = True
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                uv.data[li].uv = self.uvs[vi]
                col.data[li].color_srgb = (*self.cols[vi], 1.0)
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(self.mat)
        return o


def lips(blocks, moss_mat):
    """Grass and moss tufts in clumps along the slabs' top edges, moss hanging over ledges below set-back slabs."""
    rng = random.Random(31)
    st = Strips(moss_mat, "lips")
    by_layer = {}
    for b in blocks:
        by_layer.setdefault(b.layer, []).append(b)

    def block_at(layer, x):
        for b in by_layer.get(layer, []):
            if b.xa <= x <= b.xb:
                return b
        return None

    def green(light):
        return mix(MOSS_DARK, MOSS_LIGHT, light)

    for b in blocks:
        if b.kind == "lip":
            continue
        lo, hi = b.lo_hi()
        h = b.zt - (b.zb - b.ext)
        L = b.xb - b.xa
        if b.exposed:
            # clumps of grass along the top's front edge, with gaps (the notch's walls stay clear)
            x = b.xa + rng.uniform(0.1, 0.6)
            while x < b.xb - 0.4:
                ln = rng.uniform(0.5, 1.4)
                e = min(b.xb - 0.15, x + ln)
                if b.layer >= NL - 2 and x < NOTCH + 0.35 and e > -NOTCH - 0.35:
                    x = e + rng.uniform(0.3, 0.8)
                    continue
                n = max(2, math.ceil((e - x) / 0.35))
                roots, tips = [], []
                hgt = rng.uniform(0.25, 0.5)
                d = rng.uniform(0.1, 0.25)
                for j in range(n + 1):
                    u = x + (e - x) * j / n
                    r = b.to_world(Vector((u - lo, d, h))) - Vector((0, 0, 0.06))
                    cn = curve_normal(u)
                    hh = hgt * (0.45 + 0.55 * math.sin(math.pi * j / n)) * (0.8 + 0.4 * rng.random())
                    roots.append(r)
                    tips.append(r + Vector((0, 0, hh)) - cn * hh * 0.35)
                dark = rng.random() < 0.3
                st.add(roots, tips, rng.random(), tuple(v * 0.75 for v in (MOSS_TUFT if dark else green(0.3))), MOSS_TUFT if dark else green(rng.uniform(0.6, 1.0)))
                x = e + rng.uniform(0.15, 0.9)
        # moss hanging over a ledge whose layer above is set back
        if b.layer < NL - 1 and not b.exposed and rng.random() < 0.3 and b.cavity < 0.5:
            up = block_at(b.layer + 1, b.mid)
            if up is None or up.front(b.mid) - b.front(b.mid) < 0.2 or abs(b.mid) < RECESS + 0.4:
                continue
            ln = min(L * 0.7, rng.uniform(1.0, 2.6))
            a = b.mid + rng.uniform(-0.3, 0.3) * (L - ln) - ln / 2
            e = a + ln
            n = max(2, math.ceil(ln / 0.45))
            roots, tips = [], []
            drop = rng.uniform(0.3, 0.6)
            for j in range(n + 1):
                u = a + (e - a) * j / n
                cn = curve_normal(u)
                r = b.to_world(Vector((u - lo, 0.0, h))) - cn * 0.06 + Vector((0, 0, 0.02))
                dd = drop * (0.4 + 0.6 * math.sin(math.pi * j / n)) * (0.7 + 0.5 * abs(noise.noise(Vector((u * 2.3, b.layer * 1.1, 0.7)))))
                roots.append(r)
                tips.append(r + Vector((0, 0, -dd)) - cn * 0.05)
            st.add(roots, tips, rng.random(), green(0.75), tuple(x * 0.85 for x in green(0.35)))
    return st.build() if st.faces else None


# =============================================================================================
# The falls

def strand(path, widths, mat, u0, u1, v0, tile, col_fn, name="strand"):
    """A ribbon of falling water across X (three points across, the middle a little forward: rounded);
    v in metres / tile down its length (negative in Blender: increasing down the fall in the .glb)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    col = bm.loops.layers.color.new("Col")
    rows, vs = [], []
    run = 0.0
    pts = [Vector(p) for p in path]
    for i, p in enumerate(pts):
        if i:
            run += (p - pts[i - 1]).length
        along = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = Vector((1, 0, 0))
        fwd = side.cross(along).normalized()
        if fwd.dot(Vector((0, -0.6, 0.8))) < 0:
            fwd = -fwd
        w = widths[i]
        rows.append([bm.verts.new(p - side * w / 2), bm.verts.new(p + fwd * w * 0.06), bm.verts.new(p + side * w / 2)])
        vs.append(v0 - run / tile)
    us = [u0, (u0 + u1) / 2, u1]
    for i in range(len(rows) - 1):
        for j in range(2):
            f = bm.faces.new([rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]])
            for loop, (uu, vv) in zip(f.loops, [(us[j], vs[i]), (us[j + 1], vs[i]), (us[j + 1], vs[i + 1]), (us[j], vs[i + 1])]):
                loop[uvl].uv = (uu, vv)
                c = col_fn(loop.vert.co)
                loop[col] = (*c, 1.0)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def card(pts_grid, uv_fn, mat, name="mist"):
    """A grid card: pts_grid[i][j] (i across, j up); uv_fn(i/ni, j/nj) -> uv."""
    ni, nj = len(pts_grid) - 1, len(pts_grid[0]) - 1
    verts, faces, uvs = [], [], []
    for i in range(ni + 1):
        for j in range(nj + 1):
            verts.append(tuple(pts_grid[i][j]))
            uvs.append(uv_fn(i / ni, j / nj))
    for i in range(ni):
        for j in range(nj):
            a = i * (nj + 1) + j
            faces.append((a, a + nj + 1, a + nj + 2, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    uv = me.uv_layers.new(name="UVMap")
    col = me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
    for poly in me.polygons:
        poly.use_smooth = True
        for li in poly.loop_indices:
            uv.data[li].uv = uvs[me.loops[li].vertex_index]
            col.data[li].color_srgb = (1.0, 1.0, 1.0, 1.0)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


FALL_Y = -0.3      # where the column hangs, in front of the recessed face
LIP_Y = 0.1        # where it slips over the lip


def falls_path(x, y_fall, top_y=0.75, wob=0.0, seed=0.0):
    """Along the channel floor, over the lip in a small rounded curve, then nearly straight down to just under the
    pond's surface (a slight sway)."""
    pts = [(x, top_y, LIP_Z + 0.025), (x, 0.42, LIP_Z + 0.022), (x, LIP_Y + 0.05, LIP_Z + 0.018)]
    over = [(0.0, 0.0, 0.0), (-0.09, -0.03, 0.06), (-0.18, -0.1, 0.12), (-0.26, -0.24, 0.2), (-0.32, -0.45, 0.3), (-0.36, -0.75, 0.45)]
    for dy, dz, t in over[1:]:
        pts.append((x, LIP_Y + dy * (LIP_Y - y_fall) / 0.4 + 0.02, LIP_Z + dz))
    z = LIP_Z - 0.75
    zs = []
    while z > 0.4:
        z -= 0.85
        zs.append(max(z, -0.06))
    if zs[-1] > -0.06:
        zs.append(-0.06)
    for z in zs:
        t = 1 - z / LIP_Z
        pts.append((x + wob * math.sin(z * 0.9 + seed), y_fall + 0.02 * math.sin(z * 1.3 + seed * 2) - 0.03 * t, z))
    return pts


def build_falls():
    water = water_material("water_fall_column", paint_column("water_fall_column_pic"), 0.3)
    mist = water_material("water_mist_cove", paint_mist("water_mist_cove_pic"), 0.9)

    def tint(p):  # (a faint cool tint, a little glassier over the lip, whiter as it falls)
        return mix((0.86, 0.93, 0.96), (1.0, 1.0, 1.0), smooth(LIP_Z, LIP_Z - 1.4, p.z))

    def spread(p, k=0.5):  # (0 at the lip, 1 at the pond)
        return clamp(1 - p[2] / LIP_Z) ** 0.8 * k

    # the core: three broad overlapping strands, 1.0 m together at the lip, about 1.5 m at the pond
    core = [(-0.25, 0.52, -0.30, 0.0, 2.6), (0.0, 0.56, -0.34, 0.37, 3.0), (0.25, 0.52, -0.29, 0.71, 2.4)]
    for x, w, yf, v0, tile in core:
        path = falls_path(0.0, yf, wob=0.0, seed=x * 7)
        path = [(x * (1 + spread(p)) + 0.015 * math.sin(p[2] * 0.8 + x * 9), p[1], p[2]) for p in path]
        widths = [w * (0.96 if p[2] > LIP_Z - 0.01 else 1.0 + 0.42 * clamp(1 - p[2] / LIP_Z) ** 0.8) for p in path]
        strand(path, widths, water, 0.01, 0.49, v0, tile, tint)
    # wispy feathered edges, either side, thin and broken
    for x, w, yf, v0, tile in ((-0.47, 0.3, -0.27, 0.2, 2.8), (0.47, 0.3, -0.28, 0.6, 2.5)):
        path = falls_path(0.0, yf, top_y=0.3, seed=x * 5 + 1)
        path = [p for p in path if p[2] < LIP_Z - 0.05 or p[1] < LIP_Y + 0.05]
        path = [(x * (1 + spread(p, 0.65)), p[1], p[2]) for p in path]
        widths = [w * (0.8 + 0.6 * clamp(1 - p[2] / LIP_Z)) for p in path]
        strand(path, widths, water, 0.51, 0.99, v0, tile, tint)

    # mist: about 3.5 m wide and 2.5 m tall: a veil in front of the foot, one against the rock, and a plume
    # drifting up and to the right along the rock (08-calm)
    def arc_card(cx, cy, r, a0, a1, h, n=8, grow=0.3):
        grid = []
        for i in range(n + 1):
            a = math.radians(a0 + (a1 - a0) * i / n)
            col = []
            for j in range(4):
                t = j / 3
                rr = r * (1 + grow * t)
                col.append(Vector((cx + math.cos(a) * rr, cy + math.sin(a) * rr, -0.05 + h * t)))
            grid.append(col)
        return card(grid, lambda s, t: (0.01 + 0.48 * s, 0.01 + 0.98 * t), mist)

    arc_card(0.15, FALL_Y + 0.15, 1.35, 200, 340, 1.9)
    arc_card(0.1, FALL_Y + 0.2, 0.7, 195, 345, 1.3, n=6)
    back = []
    for i in range(7):
        x = -1.6 + 3.5 * i / 6
        y = 0.15 - 0.95 * smooth(0.8, 1.7, abs(x))
        back.append([Vector((x, y, -0.05 + 2.5 * j / 3)) for j in range(4)])
    card(back, lambda s, t: (0.01 + 0.48 * s, 0.01 + 0.98 * t), mist)
    plume = []
    for i in range(6):
        s_ = i / 5
        col = []
        for j in range(4):
            t = j / 3
            x = 0.2 + 2.3 * s_ + 1.1 * t
            col.append(Vector((x, face_y(x) - 1.0, -0.05 + 2.6 * t)))
        plume.append(col)
    card(plume, lambda s, t: (0.01 + 0.48 * s, 0.01 + 0.98 * t), mist)
    # the pale contact patch on the pond (flat, soft-edged)
    cx, cy, rx, ry = 0.0, FALL_Y - 0.3, 1.0, 0.65
    grid = []
    for i in range(7):
        col = []
        for j in range(7):
            s, t = i / 6, j / 6
            col.append(Vector((cx + (s * 2 - 1) * rx, cy + (t * 2 - 1) * ry, 0.01)))
        grid.append(col)
    card(grid, lambda s, t: (0.51 + 0.48 * s, 0.01 + 0.98 * t), mist, name="patch")


# =============================================================================================
# Finishing and export

def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    o.data.name = name
    return o


def export(o, name, budget, smooth_angle):
    k._tidy(o, smooth_angle)
    me = o.data
    col = me.color_attributes.get("Col")
    if col:
        me.color_attributes.active_color = col
        try:
            me.color_attributes.render_color_index = me.color_attributes.find("Col")
        except Exception:
            pass
    pts = [v.co for v in me.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = hi - lo
    tris = k.triangles(o)
    out = os.path.join(os.path.dirname(os.path.abspath(opts.out)), name + ".glb")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    k.export_selection(o)
    common = dict(filepath=out, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_materials="EXPORT", export_extras=True, export_normals=True)
    try:
        bpy.ops.export_scene.gltf(**common, export_vertex_color="ACTIVE")
    except TypeError:
        bpy.ops.export_scene.gltf(**common, export_colors=True)
    k.clear_collision()
    mats = [sl.material.name for sl in o.material_slots if sl.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) x=({lo.x:.2f}..{hi.x:.2f}) y=({lo.y:.2f}..{hi.y:.2f}) z=({lo.z:.2f}..{hi.z:.2f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    return o


def build_cliff():
    rock = vc_material("cliff_cove_rock", paint_rock("cliff_cove_rock_pic"), 0.92)
    moss = vc_material("cliff_cove_moss", paint_moss("cliff_cove_moss_pic"), 1.0, cutout=True, two_sided=True)
    blocks = build_blocks(rock)
    rng = random.Random(41)
    boulders = []
    for at, size, rot in BOULDERS:
        bd = Boulder(at, size, rot, rng)
        bd.build(rock)
        boulders.append(bd)
    parts = blocks + boulders
    colour_rock(parts)
    cull(parts)
    for p in parts:
        p.obj.data.materials.append(moss)
    uv_and_moss(blocks)
    boulder_uv(boulders)
    lip_obj = lips(blocks, moss)
    objs = [p.obj for p in parts] + ([lip_obj] if lip_obj else [])
    for o in objs:
        if len(o.data.materials) < 2 and o is not lip_obj:
            o.data.materials.append(moss)
    lip_block = next(b for b in blocks if b.kind == "lip")
    print(f"SUNRISE-MODEL lip block x=({lip_block.xa:.2f}..{lip_block.xb:.2f}) front y={lip_block.front(0):.3f} top z={LIP_Z}")
    print(f"SUNRISE-MODEL blocks={len(blocks)} boulders={len(boulders)}")
    cliff_collision([p.obj for p in blocks], [p.obj for p in boulders])
    o = join(objs, "cliff_cove")
    return export(o, "cliff_cove", 14000, 30)


def cliff_collision(block_objs, boulder_objs):
    """What stops you (docs/COLLISION.md): the cliff a 0.4 m slice at a time: a solid block from its top's front edge back,
    from its base to its top H(x) (the grass behind is level with it); lower rock further out, a box as tall as it is;
    each fallen boulder a box round it."""
    pts = []
    for o in block_objs:
        pts += [o.matrix_world @ v.co for v in o.data.vertices]
    over = 0.0
    x = X_W
    while x < X_E:
        x1 = min(X_E, x + 0.4)
        sl = [p for p in pts if x <= p.x <= x1 and p.z > -0.3]
        if sl:
            top = max(0.3, H((x + x1) / 2))
            front = min(p.y for p in sl)
            front_top = min((p.y for p in sl if p.z >= top - 1.5), default=front)
            back = max(back_y(x), back_y(x1))
            turn = math.atan2(face_y(x1) - face_y(x), x1 - x)
            mid = (x + x1) / 2
            # (the block: from its top's own front edge back, its base to its top)
            k.collide_box((x1 - x + 0.02, back - front_top + 0.05, top - Z_BASE), at=(mid, (front_top - 0.05 + back) / 2, Z_BASE), turn=turn)
            # (lower rock further out (a ledge, a slab's foot): a box only as tall as that rock is)
            if front_top - front > 0.15:
                low = [p for p in sl if p.y <= front_top]
                ledge = max(p.z for p in low)
                over = max(over, front_top - front)
                k.collide_box((x1 - x + 0.02, front_top - front + 0.1, ledge - Z_BASE + 0.05), at=(mid, (front - 0.05 + front_top + 0.05) / 2, Z_BASE), turn=turn)
        x = x1
    for o in boulder_objs:
        b = [o.matrix_world @ v.co for v in o.data.vertices]
        k.collide_box((max(p.x for p in b) - min(p.x for p in b) + 0.1, max(p.y for p in b) - min(p.y for p in b) + 0.1, max(p.z for p in b) - min(p.z for p in b)), at=((max(p.x for p in b) + min(p.x for p in b)) / 2, (max(p.y for p in b) + min(p.y for p in b)) / 2, min(p.z for p in b)))
    print(f"SUNRISE-MODEL cliff collision: lower rock reaches up to {over:.2f} m in front of the top's edge (its own boxes)")


def build_falls_model():
    build_falls()
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name.split(".")[0] in ("strand", "mist", "patch")]
    k.collide_water()  # (its falling water, from the pond to the lip: a wall at any height)
    o = join(objs, "falls_column_cove")
    return export(o, "falls_column_cove", 1500, 60)


# =============================================================================================
# Previews and the test scene (only with --preview)

def look_from(cam, loc, target, lens):
    cam.data.lens = lens
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


def render(path, w, h):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"SUNRISE-MODEL preview {path}")


def side_by_side(left_path, right_path, out_path):
    """Two pictures side by side (the right one scaled to the left one's height)."""
    a = bpy.data.images.load(left_path)
    b = bpy.data.images.load(right_path)
    A = np.array(a.pixels[:], np.float32).reshape(a.size[1], a.size[0], 4)
    B = np.array(b.pixels[:], np.float32).reshape(b.size[1], b.size[0], 4)
    if B.shape[0] != A.shape[0]:
        ys = (np.arange(A.shape[0]) * B.shape[0] / A.shape[0]).astype(int)
        nw = int(round(B.shape[1] * A.shape[0] / B.shape[0]))
        xs = (np.arange(nw) * B.shape[1] / nw).astype(int)
        B = B[ys][:, xs]
    gap = np.ones((A.shape[0], 12, 4), np.float32)
    C = np.concatenate([A, gap, B], axis=1)
    C[..., 3] = 1.0
    img = bpy.data.images.new("sbs", C.shape[1], C.shape[0], alpha=True)
    img.pixels.foreach_set(C.ravel())
    img.filepath_raw = out_path
    img.file_format = "PNG"
    img.save()
    print(f"SUNRISE-MODEL side by side {out_path}")


def game_like_water():
    """As the game draws them: the falling water at 0.85 x its alpha, the mist at 0.75 x."""
    for name, f in (("water_fall_column", 0.85), ("water_mist_cove", 0.75)):
        m = bpy.data.materials.get(name)
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = f
        nt.links.new(tex.outputs["Alpha"], mul.inputs[0])
        nt.links.new(mul.outputs[0], b.inputs["Alpha"])
        b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        b.inputs["Emission Strength"].default_value = 0.0
        m.surface_render_method = "BLENDED"


def test_scene(cliff, falls):
    s = bpy.context.scene
    k._engine()
    try:
        s.eevee.use_raytracing = True
    except AttributeError:
        pass
    vts = [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "Khronos PBR Neutral" if "Khronos PBR Neutral" in vts else "Standard"  # (near the game's)
    game_like_water()
    falls.visible_shadow = False  # (the game draws the water and mist without shadows)
    # the ground: grass at H(x) behind the cliff, banks round the pond, a gentle rise to the east
    pond_cx, pond_cy, prx, pry = 0.5, -6.0, 8.2, 6.6

    def ground(x, y):
        inside = ((x - pond_cx) / prx) ** 2 + ((y - pond_cy) / pry) ** 2
        bank = 0.18 + 0.02 * noise.noise(Vector((x * 0.3, y * 0.3, 0)))
        bank += max(0.0, x - 7.0) * 0.18 * smooth(-12, -4, y)  # (the grassy slope up to the east ledges)
        g = bank if inside > 1.0 else -0.7 + (bank + 0.7) * smooth(0.75, 1.0, inside)
        if y > face_y(x) + 3.4:
            g = max(g, H(min(max(x, -40), 40)) if -8 <= x <= 12 else g)
            if x < -8:
                g = max(g, 5.0 - (-8 - x) * 0.6) if y > face_y(x) + 3.4 else g
            if x > 12:
                g = max(g, 2.2 + (x - 12) * 0.05)
        return g

    n = 160
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = -40 + 80 * i / n, -40 + 80 * j / n
            verts.append((x, y, ground(x, y)))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new("ground")
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    g = bpy.data.objects.new("ground", me)
    s.collection.objects.link(g)
    gm = k.material("_grass", "#8CA445", "leaves", rough=1.0)
    g.data.materials.append(gm)
    # the pond
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, -20, 0.0))
    pond = bpy.context.object
    pm = k.material("_pond", "#1E4744", "glass", rough=0.06)
    pond.data.materials.append(pm)
    # light: a low, warm golden sun from the south-east, a soft blue-gold sky
    sun_d = bpy.data.lights.new("sun", "SUN")
    sun_d.energy = 4.8
    sun_d.color = (1.0, 0.8, 0.52)
    sun_d.angle = math.radians(3)
    sun = bpy.data.objects.new("sun", sun_d)
    s.collection.objects.link(sun)
    sun.rotation_euler = Vector((0.66, -0.64, 0.4)).normalized().to_track_quat("Z", "Y").to_euler()
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = k.colour("#A9C3DB")
    bg.inputs["Strength"].default_value = 0.6
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    s.collection.objects.link(cam)
    s.camera = cam
    # the opposite bank at player height, beside 08-calm
    look_from(cam, (-3, -14, 1.6), (1, 0, 4), 18)
    bank = os.path.join(PREVIEWS, "cliff_cove-bank.png")
    render(bank, 1672, 941)
    side_by_side(os.path.join(REF_DIR, "08-calm.png"), bank, os.path.join(PREVIEWS, "cliff_cove-vs-08calm.png"))
    # closer on the falls, beside reference.webp
    look_from(cam, (-1.5, -12.0, 1.0), (0.0, 0.0, 3.2), 24)
    close = os.path.join(PREVIEWS, "falls_column_cove-close.png")
    render(close, 1040, 589)
    side_by_side(os.path.join(REF_DIR, "reference.webp"), close, os.path.join(PREVIEWS, "falls_column_cove-vs-reference.png"))
    # the lip close up, the cliff from above and from the east (checks)
    look_from(cam, (-2.5, -4.5, 7.6), (0.0, 0.0, 6.4), 30)
    render(os.path.join(PREVIEWS, "falls_column_cove-lip.png"), 1000, 700)
    look_from(cam, (-13.5, -6.5, 5.0), (0.0, -0.6, 4.6), 30)
    render(os.path.join(PREVIEWS, "cliff_cove-profile.png"), 1200, 800)
    look_from(cam, (2, -22, 22), (2, 0, 3), 30)
    render(os.path.join(PREVIEWS, "cliff_cove-above.png"), 1200, 800)
    look_from(cam, (14, -14, 3.0), (2, -1, 3.5), 26)
    render(os.path.join(PREVIEWS, "cliff_cove-east.png"), 1200, 800)


# =============================================================================================

k.empty_scene()
cliff = build_cliff()
falls = build_falls_model()
if PREVIEWS:
    os.makedirs(PREVIEWS, exist_ok=True)
    test_scene(cliff, falls)

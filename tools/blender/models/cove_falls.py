"""Lantern Cove's pond boulders and low rock waterfall (section 08, Lily Falls:
docs/design/lantern-cove/section-08/Lantern-Cove-08.md, its picture 08B-eye-level.png).
A Model Script: see docs/BLENDER.md. Makes:

  rock_cove_big      a soft, rounded, slightly flattened field boulder, about 1.2 m across, 0.8 m tall
  rock_cove_mid      the same kind, about 0.8 m across, 0.5 m tall
  rock_cove_small    the same kind, about 0.4 m across, 0.25 m tall
  pond_waterfall_cove  a short wet lip between rounded boulders, the water falling 1.2 m in
                     soft translucent strands, a compact foam patch where it lands

They replace pond.py's pond_waterfall and rocks.py's stones on Lantern Cove (the product owner:
"too bad": faceted cool-grey stones, harsh green moss, one thin smooth ribbon of water).

What's different (docs/ASSET_GUIDELINES.md): each stone is a subdivided rounded shape (a cube
blown up into a ball, pressed into a pillow: flatter on top and at its foot), smooth-shaded, its
normals softened towards the pillow's (so its light rolls like a painted stone, not lumps); the
colour is in the vertex colours (warm grey, a little pink or grey in patches, darker at the foot
and underneath, lighter on top; a pale olive moss cap on the tops only, fading into the stone over
a hand's width), the pictures only a soft painted mottle (stone) and stipple (moss) multiplied
over it. Materials (each new, own names: the game tints "stone", "moss", "leaves", "green"):
cove_stone, cove_moss, cove_fall_water, cove_fall_foam.

Origins: the boulders' at the middle of where they meet the ground, with 0.1 m more below it
(sunk in: buried bases); the waterfall's at the middle of its bottom, the pond's surface 0.3 m
above it, the lip 1.5 m above it, the water facing -Y (south, the pond, in the game).

Build them:  pwsh -NoProfile -File tools/blender/make-model.ps1 cove_falls
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
TAU = 2 * math.pi
UP = Vector((0, 0, 1))
WATER_Z = 0.3  # (the waterfall: the pond's surface above its origin)
LIP_Z = 1.5  # (the waterfall: its lip above its origin)


def rgb(h, light=1.0):
    """#RRGGBB -> 0..1 sRGB (the pictures and vertex colours are painted as the hex says)."""
    return tuple(min(1.0, int(h[i : i + 2], 16) / 255 * light) for i in (1, 3, 5))


def rgba(r, g, b, a):
    """A colour with its own see-through amount, for painting (the kit's Canvas takes an array as it is)."""
    return __import__("numpy").array((r, g, b, a), "float32")


def mix(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


# --- pictures (soft, light: multiplied over the vertex colours) ----------------------------------

def _wrap(c, fn):
    S = c.size
    for dx in (-S, 0, S):
        for dy in (-S, 0, S):
            fn(dx, dy)


def paint_stone_mottle(name, seed, size=512):
    """Stone, tiling: a light warm neutral with a fine soft painted grain (short soft dabs, a few faint specks), low
    in contrast: the broad mottling is in the vertex colours, so no seam or patch of the picture ever shows."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S, s = size, c.s
    c.fill((0.92, 0.915, 0.91))
    for _ in range(60):  # (soft patches, faint)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(25, 60) * s
        v = rng.uniform(0.89, 0.95)
        _wrap(c, lambda dx, dy: c.disc(x + dx, y + dy, r, (v, v * 0.995, v * 0.99), soft=45.0))
    for _ in range(260):  # (brush dabs)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        a = rng.uniform(-0.5, 0.5)
        rx, ry = rng.uniform(10, 22) * s, rng.uniform(4, 9) * s
        v = rng.uniform(0.93, 0.965) if rng.random() < 0.6 else rng.uniform(0.88, 0.91)
        _wrap(c, lambda dx, dy: c.oval(x + dx, y + dy, rx, ry, (v, v * 0.99, v * 0.98), soft=9.0, angle=a))
    for _ in range(40):  # (faint specks)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        v = rng.uniform(0.8, 0.86)
        r = rng.uniform(1.2, 2.2) * s
        _wrap(c, lambda dx, dy: c.disc(x + dx, y + dy, r, (v, v * 0.98, v * 0.96), soft=2.0))
    return c.image(name)


def paint_moss_stipple(name, seed, size=256):
    """Moss, tiling: soft low cushions and a fine velvety stipple of short strokes, low in contrast (a soft moss,
    not polka dots). Light and near neutral: the moss's own olive is in the vertex colours."""
    rng = random.Random(seed)
    c = k.Canvas(size)
    S, s = size, c.s
    c.fill((0.92, 0.93, 0.9))
    for _ in range(70):  # (low soft cushions)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        r = rng.uniform(30, 60) * s
        v = rng.uniform(0.88, 0.97)
        _wrap(c, lambda dx, dy: c.disc(x + dx, y + dy, r, (v, v, v * 0.97), soft=50.0))
    for _ in range(900):  # (fine stipple: short soft strokes, lighter and darker)
        x, y = rng.uniform(0, S), rng.uniform(0, S)
        a = rng.uniform(0, TAU)
        L = rng.uniform(4, 9) * s
        v = rng.uniform(0.84, 0.9) if rng.random() < 0.5 else rng.uniform(0.96, 1.0)
        _wrap(c, lambda dx, dy: c.stroke(x + dx, y + dy, x + dx + math.cos(a) * L, y + dy + math.sin(a) * L, 3.2 * s, 1.6 * s, (v, v, v * 0.96), soft=2.2))
    return c.image(name)


def paint_strand(name, seed, size=256):
    """Falling water, tiling down its length (v): mostly see-through, a cool clear tint (about #D8ECEA, alpha about
    0.4) with narrow, varied white streaks (alpha about 0.9) running down it and a few bright highlights; its sides
    feathered out, so strands melt into each other."""
    rng = random.Random(seed)
    np = __import__("numpy")
    c = k.Canvas(size)
    S, s = size, c.s
    c.img[:] = (0.847, 0.925, 0.918, 0.38)
    for _ in range(5):  # (a few soft whiter bands, so the threads read as water, not lines)
        x = rng.uniform(0.15, 0.85) * S
        y0 = rng.uniform(0, S)
        w = rng.uniform(40, 70) * s
        _wrap(c, lambda dx, dy: c.stroke(x + dx, y0 + dy, x + dx, y0 + dy + S * 0.9, w * 0.6, w, rgba(0.95, 0.99, 0.99, 0.6), soft=22.0))
    for _ in range(16):  # (white streaks: narrow, varied, long)
        x = rng.uniform(0.08, 0.92) * S
        y0 = rng.uniform(0, S)
        L = rng.uniform(0.35, 1.0) * S
        w = rng.uniform(8, 34) * s * (2.2 if rng.random() < 0.25 else 1.0)
        col = mix((0.9, 0.97, 0.97), (1.0, 1.0, 1.0), rng.random())
        dx_end = rng.uniform(-5, 5) * s
        _wrap(c, lambda dx, dy: c.stroke(x + dx, y0 + dy, x + dx + dx_end, y0 + dy + L, w * 0.35, w, rgba(*col, 0.92), soft=6.0 + w * 0.15))
    for _ in range(10):  # (small bright highlights)
        x = rng.uniform(0.15, 0.85) * S
        y0 = rng.uniform(0, S)
        L = rng.uniform(0.05, 0.16) * S
        _wrap(c, lambda dx, dy: c.stroke(x + dx, y0 + dy, x + dx, y0 + dy + L, 3.0 * s, 6.0 * s, rgba(1.0, 1.0, 1.0, 0.95), soft=2.5))
    u = (np.arange(S) + 0.5) / S
    edge = np.clip(1.0 - (np.abs(u - 0.5) * 2) ** 2, 0, 1)
    c.img[..., 3] *= edge[None, :]
    return c.image(name)


def paint_foam(name, seed, size=256):
    """Foam seen from above: a thin, see-through patch of bubbles, a denser ring of them round the middle, an
    irregular outline that frays into separate bubbles, soft alpha everywhere (never a solid white)."""
    rng = random.Random(seed)
    np = __import__("numpy")
    c = k.Canvas(size)
    S, m, s = size, size / 2, c.s
    waves = [(rng.randint(2, 5), rng.uniform(0, TAU), rng.uniform(0.04, 0.09)) for _ in range(4)]

    def edge(a):
        return 0.74 + sum(amp * math.sin(n * a + ph) for n, ph, amp in waves)

    c.img[:] = (0.95, 0.98, 0.98, 0.0)  # (white where see-through, so its soft edges never turn grey)
    c.disc(m, m, m * 0.55, rgba(0.93, 0.96, 0.96, 0.4), soft=80.0)  # (a thin milky film)
    for _ in range(1500):
        a = rng.uniform(0, TAU)
        r = math.sqrt(rng.random()) * edge(a) * 1.05
        ring = math.exp(-((r - 0.45) / 0.16) ** 2)  # (denser in a ring round where it lands)
        if rng.random() > 0.5 + 0.5 * ring or (r > edge(a) * 0.9 and rng.random() < 0.6):
            continue
        x, y = m + math.cos(a) * r * m, m + math.sin(a) * r * m
        rad = rng.uniform(2.5, 7) * s * 2 * (1.1 - 0.4 * r)
        v = rng.uniform(0.9, 1.0)
        c.disc(x, y, rad, rgba(v * 0.97, v, v, 0.85), soft=3.0)
        c.disc(x - rad * 0.3, y + rad * 0.3, rad * 0.3, rgba(1.0, 1.0, 1.0, 0.95), soft=2.0)
    yy, xx = np.mgrid[0:S, 0:S] + 0.5
    ang = np.arctan2(yy - m, xx - m)
    lim = 0.74 + sum(amp * np.sin(n * ang + ph) for n, ph, amp in waves)
    d = np.hypot(xx - m, yy - m) / m
    c.img[..., 3] *= np.clip((lim - d) / 0.18 + 0.3, 0, 1)
    return c.image(name)


# --- the stone shape --------------------------------------------------------------------------

def quad_ball(n):
    """A cube cut n x n on each face, blown up evenly into a ball (no poles, even quads)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=n - 1, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co
        x2, y2, z2 = x * x, y * y, z * z
        v.co = Vector((
            x * math.sqrt(max(0.0, 1 - y2 / 2 - z2 / 2 + y2 * z2 / 3)),
            y * math.sqrt(max(0.0, 1 - z2 / 2 - x2 / 2 + z2 * x2 / 3)),
            z * math.sqrt(max(0.0, 1 - x2 / 2 - y2 / 2 + x2 * y2 / 3)),
        ))
    return bm


class Stone:
    """A rounded field boulder: a pillow (rounded in plan, flatter on top and at its foot), a little egg-shaped and
    lopsided, with two or three broad soft swellings; it meets the ground (z = at.z) at about 0.85 of its widest,
    `bury` more below."""

    def __init__(self, rng, at, rx, ry, h, n=8, bury=0.1, turn=0.0, waist=0.3, top=2.5, foot=3.2, lump=0.07, egg=0.08, lean=(0.0, 0.0), seed=None, facets=2, flat_top=0.9):
        self.rng = rng
        self.at = Vector(at)
        self.rx, self.ry, self.h = rx, ry, h
        self.n, self.bury, self.turn = n, bury, turn
        self.zc = h * waist  # (the widest, above the ground)
        self.top, self.foot, self.lump, self.egg, self.lean = top, foot, lump, egg, lean
        self.seed = Vector((rng.uniform(0, 80), rng.uniform(0, 80), rng.uniform(0, 80))) if seed is None else seed
        # (weathered planes: one or two broad, softly rounded flat faces on its shoulders, and its top pressed a
        # little flatter, so it reads as a rock, not a pebble or an egg)
        self.planes = []
        a0 = rng.uniform(0, TAU)
        for i in range(facets):
            a = a0 + i * rng.uniform(2.0, 3.6)
            up = math.radians(rng.uniform(25, 50))
            self.planes.append((Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up))), rng.uniform(0.8, 0.88)))
        if flat_top < 1.0:
            t = rng.uniform(0, TAU)
            self.planes.append((Vector((0.12 * math.cos(t), 0.12 * math.sin(t), 1.0)).normalized(), flat_top))

    def shape(self, d):
        """A unit direction -> the point on the stone (in its own frame: x, y across, z up from the ground)."""
        rho = math.hypot(d.x, d.y)
        e = self.top if d.z >= 0 else self.foot
        s = (rho ** e + abs(d.z) ** e) ** (-1.0 / e) if (rho > 1e-9 or abs(d.z) > 1e-9) else 1.0
        px, py, pz = d.x * s, d.y * s, d.z * s
        swell = 1.0 + self.lump * (noise.noise(d * 1.1 + self.seed) + 0.2 * noise.noise(d * 2.0 + self.seed * 1.7))
        egg = 1.0 + self.egg * d.x
        x = px * self.rx * swell * egg
        y = py * self.ry * swell * (1.0 + self.egg * 0.4 * d.y)
        if pz >= 0:
            z = self.zc + pz * (self.h - self.zc) * (1.0 + self.lump * 0.6 * noise.noise(d * 1.4 + self.seed * 0.7))
        else:
            z = self.zc + pz * (self.zc + self.bury)
        lift = max(0.0, z) / self.h
        x += self.lean[0] * lift * lift * self.h
        y += self.lean[1] * lift * lift * self.h
        return Vector((x, y, z))

    def to_world(self, p):
        c, s = math.cos(self.turn), math.sin(self.turn)
        return Vector((p.x * c - p.y * s, p.x * s + p.y * c, p.z)) + self.at

    def soft_normal(self, p_world):
        """The plain pillow's normal at a point: what its light is softened towards."""
        c, s = math.cos(-self.turn), math.sin(-self.turn)
        q = p_world - self.at
        q = Vector((q.x * c - q.y * s, q.x * s + q.y * c, q.z - self.zc))
        hz = (self.h - self.zc) if q.z >= 0 else (self.zc + self.bury)
        n = Vector((q.x / (self.rx * self.rx), q.y / (self.ry * self.ry), q.z / (hz * hz) * (1.4 if q.z >= 0 else 1.0)))
        n = n.normalized() if n.length > 1e-9 else UP.copy()
        c, s = math.cos(self.turn), math.sin(self.turn)
        return Vector((n.x * c - n.y * s, n.x * s + n.y * c, n.z))

    def build(self, mats, paint):
        bm = quad_ball(self.n)
        local = [self.shape(v.co.normalized()) for v in bm.verts]
        mid = Vector((0, 0, self.zc))
        soft = 0.035 * max(self.rx, self.h)
        for n, frac in self.planes:
            cut = max((p - mid).dot(n) for p in local) * frac
            for i, p in enumerate(local):
                over = (p - mid).dot(n) - cut
                # (a soft cut: flat beyond the plane, rounding into the stone over a few centimetres)
                f = 0.5 * (over + math.sqrt(over * over + soft * soft)) - 0.5 * soft
                if f > 0 and p.z > 0.02:
                    local[i] = p - n * f
        for v, p in zip(bm.verts, local):
            v.co = self.to_world(p)
        bm.normal_update()
        me = bpy.data.meshes.new("stone")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("stone", me)
        bpy.context.scene.collection.objects.link(o)
        for m in mats:
            o.data.materials.append(m)
        soft = o.data.attributes.new("soft_n", "FLOAT_VECTOR", "POINT")
        col = o.data.color_attributes.new("Col", "BYTE_COLOR", "POINT")
        weights = []
        for v in o.data.vertices:
            sn = self.soft_normal(v.co)
            soft.data[v.index].vector = sn
            c, moss = paint(self, v.co, v.normal, sn)
            col.data[v.index].color_srgb = (*c, 1.0)
            weights.append(moss)
        # (faces mostly moss: the moss picture; the colour fades across a face either side, so no hard edge)
        for f in o.data.polygons:
            f.material_index = 1 if len(mats) > 1 and sum(weights[i] for i in f.vertices) / len(f.vertices) > 0.45 else 0
        wrap_uv(o, self, 0.8)
        self.obj = o
        return o


def wrap_uv(o, st, tile=0.8):
    """The picture wrapped round the stone (round its upright axis, a whole number of times, so its one seam is
    invisible) on its sides, and laid flat from above on its top: no stretching, no patchwork of box-mapped faces."""
    me = o.data
    uv = me.uv_layers.new(name="UVMap") if not me.uv_layers else me.uv_layers[0]
    girth = math.pi * (st.rx + st.ry)
    reps = max(1, round(girth / tile))
    cx, cy = st.at.x, st.at.y
    for f in me.polygons:
        flat = f.normal.z > 0.7
        us = []
        for li in f.loop_indices:
            p = me.vertices[me.loops[li].vertex_index].co
            if flat:
                uv.data[li].uv = ((p.x - cx) / tile + 0.37, (p.y - cy) / tile + 0.21)
            else:
                us.append((li, math.atan2(p.y - cy, p.x - cx) / TAU * reps, p.z / tile))
        if us:
            first = us[0][1]
            for li, u, v in us:
                while u - first > reps / 2:
                    u -= reps
                while first - u > reps / 2:
                    u += reps
                uv.data[li].uv = (u, v)


def cull_hidden(stones, low=0.04):
    """Take away the faces no one can see: those inside another stone, and the flat bottoms on the ground."""
    deps = bpy.context.evaluated_depsgraph_get()
    trees = [(st, BVHTree.FromObject(st.obj, deps)) for st in stones]
    gone_total = 0
    for st in stones:
        me = st.obj.data
        bm = bmesh.new()
        bm.from_mesh(me)
        gone = []
        for f in bm.faces:
            if f.normal.z < -0.5 and max(v.co.z for v in f.verts) < low:
                gone.append(f)
                continue
            for other, tree in trees:
                if other is st:
                    continue
                inside = True
                for v in f.verts:
                    hit = tree.find_nearest(v.co)
                    if hit[0] is None or (v.co - hit[0]).dot(hit[1]) > -0.012:
                        inside = False
                        break
                if inside:
                    gone.append(f)
                    break
        bmesh.ops.delete(bm, geom=gone, context="FACES")
        gone_total += len(gone)
        bm.to_mesh(me)
        bm.free()
    print(f"SUNRISE-MODEL hidden faces taken away: {gone_total}")


# --- the stone's colour (vertex colours) -------------------------------------------------------

STONE_LIT = rgb("#B0ABA3")
STONE_PINK = rgb("#B0A89C")
STONE_GREY = rgb("#A8A49D")
STONE_DEEP = rgb("#7C766D")
MOSS_LIGHT = rgb("#A3A766")
MOSS_DEEP = rgb("#8C9558")


def stone_paint(moss_amount=1.0, wet=None):
    """Returns paint(stone, p, n, soft_n) -> (sRGB colour, moss 0..1)."""

    def paint(st, p, n, sn):
        q = p - st.at
        f = Vector((p.x, p.y, p.z)) * 1.6 + st.seed
        tone = noise.noise(f)
        base = mix(STONE_LIT, STONE_PINK if tone > 0 else STONE_GREY, abs(tone) * 1.6)
        # (painterly mottling: soft lighter and darker patches a hand or two across)
        mot = noise.noise(f * 2.6 + Vector((11, 4, 7))) + 0.5 * noise.noise(f * 5.5 + Vector((3, 13, 2)))
        base = tuple(x * (1.0 + 0.075 * mot) for x in base)
        # (darker at its foot and underneath, lighter on top: soft, top-lit)
        up = n.z * 0.6 + sn.z * 0.4
        foot = smooth(-0.02, st.h * 0.45, q.z)
        shade = 0.74 + 0.26 * foot
        shade *= 0.86 + 0.14 * smooth(-0.6, 0.3, up)
        shade *= 1.0 + 0.1 * smooth(0.35, 0.95, up)
        c = tuple(min(1.0, x * shade) for x in base)
        c = mix(c, STONE_DEEP, (1.0 - foot) * 0.35)
        # (wet: darker and a little cooler where the water runs)
        if wet:
            w = wet(p)
            c = mix(c, tuple(x * 0.78 for x in rgb("#A39E98")), w * 0.75)
        # (moss: on the tops only, in soft patches with a ragged edge, fading into the stone)
        patch = noise.noise(f * 1.4 + Vector((7, 3, 1))) + 0.5 * noise.noise(f * 3.1 + Vector((2, 9, 4)))
        m = smooth(0.42, 0.82, up) * smooth(-0.15, 0.35, patch) * moss_amount
        m *= smooth(st.h * 0.35, st.h * 0.7, q.z)
        if wet:
            m *= 1.0 - wet(p)
        mc = mix(MOSS_DEEP, MOSS_LIGHT, 0.5 + 0.5 * noise.noise(f * 2.2 + Vector((5, 5, 5))))
        mc = tuple(x * (0.92 + 0.1 * smooth(0.5, 1.0, up)) for x in mc)
        return mix(c, mc, m), m

    return paint


def cove_materials(seed):
    st = k.picture_material("cove_stone", paint_stone_mottle("cove_stone_paint", seed), cutout=False, rough=0.92, two_sided=False)
    mo = k.picture_material("cove_moss", paint_moss_stipple("cove_moss_paint", seed + 1), cutout=False, rough=1.0, two_sided=False)
    return st, mo


# --- finishing ----------------------------------------------------------------------------------

def finish_cove(name, budget, soft=0.15, centre=True):
    """Join, soften the stones' normals towards their pillows' (`soft` of the way), keep the colours, put the pivot at
    the middle of the bottom of the ground line (boulders: z = 0 stays where it was; the waterfall: its bottom),
    export with the vertex colours, print the stats, render the previews."""
    k._apply_all()
    o = k._join(name)
    k._tidy(o, 180)
    me = o.data
    sa = me.attributes.get("soft_n")
    if sa:
        normals = []
        for v in me.vertices:
            sn = Vector(sa.data[v.index].vector)
            normals.append((v.normal * (1 - soft) + sn * soft).normalized() if sn.length > 0.5 else v.normal.copy())
        me.normals_split_custom_set_from_vertices(normals)
        me.attributes.remove(me.attributes["soft_n"])
    col = me.color_attributes.get("Col")
    if col:
        me.color_attributes.active_color = col
        try:
            me.color_attributes.render_color_index = me.color_attributes.active_color_index
        except Exception:
            pass
    pts = [v.co for v in me.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    shift = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, 0.0)) if centre else Vector()
    me.transform(__import__("mathutils").Matrix.Translation(-shift))
    k.shift_collision(shift)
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
    mats = [sl.material.name for sl in o.material_slots if sl.material]
    print(f"SUNRISE-MODEL name={name} tris={tris} size_m=({size.x:.2f}, {size.y:.2f}, {size.z:.2f}) bottom={lo.z:.2f} top={hi.z:.2f} origin_shift=({shift.x:.3f}, {shift.y:.3f}) materials={mats}")
    print(f"SUNRISE-MODEL wrote {out} ({os.path.getsize(out) // 1024} KB)")
    if budget and tris > budget:
        print(f"SUNRISE-MODEL WARNING: {tris} triangles is over the budget of {budget}")
    if opts.preview:
        show_vertex_colours()
        k.preview(o, name, os.path.abspath(opts.preview), size)
    return o, shift


def show_vertex_colours():
    """For the previews only (after the export): multiply the pictures by the vertex colours, as the game does."""
    for m in bpy.data.materials:
        if not m.use_nodes or not m.name.startswith("cove_"):
            continue
        nt = m.node_tree
        b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        tex = next((n for n in nt.nodes if n.type == "TEX_IMAGE"), None)
        if not tex or any(n.type == "VERTEX_COLOR" for n in nt.nodes):
            continue
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Col"
        mul = nt.nodes.new("ShaderNodeMix")
        mul.data_type = "RGBA"
        mul.blend_type = "MULTIPLY"
        mul.inputs[0].default_value = 1.0
        nt.links.new(tex.outputs["Color"], mul.inputs[6])
        nt.links.new(vc.outputs["Color"], mul.inputs[7])
        nt.links.new(mul.outputs[2], b.inputs["Base Color"])


# --- the boulders -------------------------------------------------------------------------------

def boulder(name, seed, rx, ry, h, n, budget, **shape):
    k.empty_scene()
    rng = random.Random(seed)
    mats = cove_materials(seed)
    Stone(rng, (0, 0, 0), rx, ry, h, n=n, **shape).build(mats, stone_paint())
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    finish_cove(name, budget, centre=True)


# --- the waterfall ------------------------------------------------------------------------------

def strand(path, widths, mat, bulge=0.07, tile=0.9, name="strand", glassy=False):
    """A thread of falling water: three vertices across (the middle pushed forward, so it's rounded), its picture
    repeating down its length (v in metres / tile, for the game to slide it down)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    rows, vs = [], []
    run = 0.0
    pts = [Vector(p) for p in path]
    for i, p in enumerate(pts):
        if i:
            run += (p - pts[i - 1]).length
        along = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        side = Vector((1, 0, 0))
        fwd = side.cross(along).normalized()  # (out of the face of the water: up on the top, towards -Y in the fall)
        if fwd.dot(Vector((0, -0.6, 0.8))) < 0:
            fwd = -fwd
        w = widths[i]
        rows.append([bm.verts.new(p - side * w / 2), bm.verts.new(p + fwd * w * bulge), bm.verts.new(p + side * w / 2)])
        vs.append(-run / tile)
    for i in range(len(rows) - 1):
        for j in range(2):
            f = bm.faces.new([rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]])
            for loop, (u, v) in zip(f.loops, [(j / 2, vs[i]), ((j + 1) / 2, vs[i]), ((j + 1) / 2, vs[i + 1]), (j / 2, vs[i + 1])]):
                loop[uvl].uv = (u, v)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    white(o, glassy)
    return o


def white(o, glassy=False):
    """Water and foam keep their pictures' own colour: white vertex colours (the game multiplies by them). glassy:
    the falling water a little deeper in tone in the middle of its drop, bright where it bends over the lip and
    where it breaks up at the foot."""
    col = o.data.color_attributes.new("Col", "BYTE_COLOR", "POINT")
    for v, d in zip(o.data.vertices, col.data):
        c = (1.0, 1.0, 1.0)
        if glassy:  # (glassy and clear over the lip (a cooler, deeper tint), whiter as it falls)
            c = mix((0.8, 0.92, 0.93), (1.0, 1.0, 1.0), smooth(LIP_Z - 0.05, LIP_Z - 0.75, v.co.z))
        d.color_srgb = (*c, 1.0)


def disc(centre, rx, ry, z, mat, rings=3, around=16, dome=0.0, name="foam"):
    """A flat (or gently domed) oval, its picture mapped from above (the whole picture across it)."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    cx, cy = centre
    mid = bm.verts.new((cx, cy, z + dome))
    grid = []
    for r in range(1, rings + 1):
        t = r / rings
        ring = []
        for a in range(around):
            ang = a / around * TAU
            ring.append(bm.verts.new((cx + math.cos(ang) * rx * t, cy + math.sin(ang) * ry * t, z + dome * (1 - t * t))))
        grid.append(ring)

    def uv_of(v):
        return (0.5 + (v.co.x - cx) / (2 * rx), 0.5 + (v.co.y - cy) / (2 * ry))

    def face(vs):
        f = bm.faces.new(vs)
        for loop in f.loops:
            loop[uvl].uv = uv_of(loop.vert)

    for a in range(around):
        face([mid, grid[0][a], grid[0][(a + 1) % around]])
    for r in range(rings - 1):
        for a in range(around):
            a2 = (a + 1) % around
            face([grid[r][a], grid[r + 1][a], grid[r + 1][a2], grid[r][a2]])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    white(o)
    return o


def waterfall():
    k.empty_scene()
    rng = random.Random(83)
    mats = cove_materials(83)

    def wet(p):  # (where the water runs: the stone darker and wet there, no moss)
        return smooth(0.6, 0.36, abs(p.x)) * smooth(1.0, 1.4, p.z) * smooth(0.5, 0.25, p.y)

    paint = stone_paint(moss_amount=1.0, wet=wet)
    dry = stone_paint(moss_amount=1.0)
    stones = [
        # (the lip: a broad rounded stone, its top the lip the water spills over, 1.5 m up; the water falls clear of
        # its face, which closes everything behind the water down to the pond)
        (Stone(rng, (0.0, 0.34, 0.0), 0.6, 0.42, 1.56, n=6, bury=0.0, waist=0.7, top=3.0, foot=3.0, lump=0.04, egg=0.0, facets=1, flat_top=1.0), paint),
        # (either side, low: broad, low boulders a little in front, framing the splash)
        (Stone(rng, (-0.95, -0.12, 0.0), 0.48, 0.46, 0.66, n=6, bury=0.0, waist=0.32, top=2.8, foot=3.5, turn=0.25, egg=0.1, facets=2, flat_top=0.88), dry),
        (Stone(rng, (0.96, -0.08, 0.0), 0.47, 0.48, 0.72, n=6, bury=0.0, waist=0.32, top=2.8, foot=3.5, turn=-0.3, egg=0.1, facets=2, flat_top=0.88), dry),
        # (either side, high: a broad boulder resting on each, further back, beside the lip; the right one higher)
        (Stone(rng, (-0.84, 0.42, 0.55), 0.54, 0.46, 0.95, n=6, bury=0.35, waist=0.35, top=2.3, foot=3.0, turn=-0.4, facets=2, flat_top=0.9), paint),
        (Stone(rng, (0.86, 0.46, 0.62), 0.55, 0.48, 1.05, n=6, bury=0.35, waist=0.35, top=2.3, foot=3.0, turn=0.5, facets=2, flat_top=0.9), paint),
        # (behind and above the lip: closes the back, so nothing shows behind the water)
        (Stone(rng, (0.0, 0.7, 0.85), 0.56, 0.28, 0.88, n=4, bury=0.4, waist=0.4, top=2.6, foot=3.0, facets=1), dry),
        # (small low stones at the water's edge, either side of the splash)
        (Stone(rng, (-0.6, -0.62, 0.0), 0.23, 0.19, 0.4, n=3, bury=0.0, waist=0.5, top=2.8, foot=4.0, facets=1), dry),
        (Stone(rng, (0.62, -0.6, 0.0), 0.2, 0.16, 0.36, n=3, bury=0.0, waist=0.5, top=2.8, foot=4.0, facets=1), dry),
    ]
    for st, pt in stones:
        st.build(mats, pt)
    lip = stones[0][0]

    # (the lip's shape along the middle: where the water runs over it, found by looking down onto the stone)
    deps = bpy.context.evaluated_depsgraph_get()
    bvh = BVHTree.FromObject(lip.obj, deps)

    def top_at(x, y):
        hit = bvh.ray_cast(Vector((x, y, 4.0)), Vector((0, 0, -1)))
        return hit[0].z if hit[0] else None

    def front_at(x, z):
        hit = bvh.ray_cast(Vector((x, -3.0, z)), Vector((0, 1, 0)))
        return hit[0].y if hit[0] else None

    # (the lip edge: the front of the stone's top, where it starts to fall away)
    ly = 0.0
    for i in range(60):
        y = 0.3 - i * 0.01
        z = top_at(0.0, y)
        if z is None or z < LIP_Z - 0.02:
            ly = y + 0.01
            break
    print(f"SUNRISE-MODEL lip edge y={ly:.3f} z={top_at(0.0, ly):.3f}")
    cull_hidden([st for st, _ in stones])

    water = k.picture_material("cove_fall_water", paint_strand("cove_fall_water_paint", 83), cutout=True, rough=0.25, two_sided=True)
    foam = k.picture_material("cove_fall_foam", paint_foam("cove_fall_foam_paint", 83), cutout=True, rough=0.9, two_sided=True)
    # (the strands: out from under the back stone, over the lip, then falling in a gentle curve out from the stone,
    # fanning a little wider; the outer ones a little thinner and shorter-thrown)
    strands = [(-0.35, 0.2, 0.004), (-0.21, 0.23, -0.004), (-0.07, 0.24, 0.006), (0.08, 0.23, -0.002), (0.22, 0.23, 0.005), (0.35, 0.2, -0.003)]
    for j, (x0, w0, dy) in enumerate(strands):
        edge = abs(x0) / 0.4
        throw = 0.38 - 0.08 * edge + 0.03 * math.sin(j * 2.3)
        path, widths = [], []
        for y, wf in ((ly + 0.55, 0.9), (ly + 0.3, 0.9), (ly + 0.12, 0.92)):  # (running over the top, from under the back stone)
            z = top_at(x0, y) or LIP_Z
            path.append((x0, y + dy, z + 0.012))
            widths.append(w0 * wf)
        steps = 6
        z0 = (top_at(x0, ly) or LIP_Z) + 0.012
        for i in range(steps + 1):
            t = i / steps
            fall = (z0 - WATER_Z) * t ** 1.7
            yy = ly - throw * math.sin(t * math.pi / 2) + dy
            zz = z0 - fall
            fy = front_at(x0, zz)  # (never inside the stone below)
            if fy is not None and yy > fy - 0.03:
                yy = fy - 0.03
            path.append((x0 * (1 + 0.1 * t), yy, zz))
            widths.append(w0 * (0.92 + 0.16 * t))
        strand(path, widths, water, glassy=True)
        # (lower down, a second, narrower thread over the inner strands: whiter, broken water where it has fallen)
        if 0 < j < len(strands) - 1:
            low = [(p, w) for p, w in zip(path, widths) if p[2] < 1.2]
            lp = [(p[0] + 0.03 * math.sin(j * 1.9), p[1] - 0.012, p[2]) for p, _ in low]
            lw = [w * 0.55 * smooth(0, 0.6, (1.2 - p[2])) ** 0.7 for p, w in low]
            lp.insert(0, (lp[0][0], lp[0][1] + 0.01, 1.2))
            lw.insert(0, 0.0)
            strand(lp, lw, water, glassy=True, tile=0.7)
    foot_y = ly - 0.36
    print(f"SUNRISE-MODEL water lands at y={foot_y:.3f}")
    # (the foam: a thin, flat patch of bubbles where it lands, reaching about 0.7 m out, a lower ring of it at the
    # foot (at most about 5 cm proud of the pond), and a few loose bubble flecks round it)
    disc((0.0, foot_y - 0.24), 0.64, 0.5, WATER_Z + 0.01, foam, rings=3, around=18)
    disc((0.0, foot_y - 0.02), 0.5, 0.24, WATER_Z + 0.022, foam, rings=2, around=14, dome=0.02)
    for j in range(6):
        a = rng.uniform(0, TAU)
        r = rng.uniform(0.45, 0.75)
        sz = rng.uniform(0.07, 0.13)
        disc((math.cos(a) * r * 0.9, foot_y - 0.2 + math.sin(a) * r * 0.6), sz, sz * 0.8, WATER_Z + rng.uniform(0.012, 0.03), foam, rings=1, around=6)
    k.collide_parts(skip=("water", "fall", "foam", "mist"))  # (its stones (docs/COLLISION.md))
    k.collide_water(part="fall_water")  # (its falling water (not its foam): a wall at any height)
    o, shift = finish_cove("pond_waterfall_cove", 3000, centre=True)
    print(f"SUNRISE-MODEL waterfall: after centring, the water lands at x={-shift.x:.3f} y={foot_y - shift.y:.3f}, lip at z={LIP_Z}, pond surface z={WATER_Z}")


boulder("rock_cove_big", 91, 0.62, 0.52, 0.74, n=8, budget=800, waist=0.28, top=3.0, foot=3.2, lump=0.06, egg=0.08, facets=2, flat_top=0.88)
boulder("rock_cove_mid", 92, 0.42, 0.36, 0.5, n=8, budget=800, waist=0.3, top=2.7, foot=3.2, lump=0.07, egg=0.12, turn=0.4, facets=2, flat_top=0.9)
boulder("rock_cove_small", 93, 0.22, 0.18, 0.26, n=7, budget=800, waist=0.32, top=3.2, foot=3.2, lump=0.08, egg=0.05, facets=1, flat_top=0.85)
waterfall()

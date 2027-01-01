"""The farm's goods remade as storybook things (the farm rework's stage 4c: docs/design/GARDEN_FARM_REWORK_PRD.md R10,
GARDEN_FARM_REWORK_TASKS.md T4c.1). A Model Script: see docs/BLENDER.md. Replaces farm_ranch.py's egg() and
farm_ranch2.py's wool(), milk(), truffle() and fleece(): the same model names, sizes and material names.

The goods are drawn nowhere in 3D: only as their cells on picture sheet 1 (tools/blender/farm_sprites.py, from the
farm's one camera: 45 degrees round from the front, 42 down) and the bubble atlas made from those cells (each about 40
pixels across on the screen). So each is made to read at that size, from that camera, in greyscale too: its own outline
and its own tone, the bright part facing the camera.

Each model's reference first (what makes it read as itself):

  goods_egg       a speckled pale-brown hen's egg, round with a softer point, leaning in a little nest of golden straw
                  (woven strands, a few loose wisps sticking out).
  goods_duck_egg  a pale blue-green duck's egg: longer and smoother (no point, only a few faint flecks), lying further
                  over, in a soft nest of grey-brown down (puffy, a few fluffy tufts on its rim: no straw).
                  (Not the hen's: in greyscale a light long egg in a mid-grey puffy ring, the hen's a mid egg in a
                  golden ring with wisps.)
  goods_wool      a fluffy cream skein of wool: a fat twisted hank, pinched at its waist by a pink band with a bow on top,
                  lying across the camera's view (its two lobes both seen).
  goods_milk      a little glass milk bottle (its words: "1 milk bottle"): chubby, white with milk, a clear glass shoulder,
                  a cream label (red edges, a blue drop) and a crimped red cap.
  goods_truffle   a knobbly dark truffle (warty, lumpy, a smear of soil on it) on two green oak leaves, crumbs of soil by it.
  goods_fleece    the alpaca's fleece: a soft low wide bundle of lumpy tan woolly puffs folded over on itself, a blue
                  ribbon round it front to back, in a bow on its top.
                  (Not the wool: tan not cream, a wide low bundle not two round puffs, a blue ribbon not a pink one.)

Each is one mesh and one material (a painted picture of its own times a soft vertex shade by which way each point
faces, darker where it meets the ground: as the rework's crops and animals), at most 800 triangles, no collision.

Materials: egg_own, duck_egg_own, wool_own, milk_own, truffle_own, fleece_own (today's names).

Origin: the middle of the foot, the ground at z = 0.

Build them:  tools\\blender\\make-model.ps1 farm_goods
"""

import math
import os
import random
import sys

import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import farm_kit as fk  # noqa: E402
from crop_kit import TAU, UP, Sheet, leaf, make_image, noise, paint_leaf, rgb, shaded_material, smooth  # noqa: E402

opts = k.args()

BUDGET = 800
LIGHT = Vector((-0.45, -0.55, 0.0))  # (the painted light: from the front left, as the chicken's)


# ---------------------------------------------------------------------------
# Painting (each good's picture 256 × 256, regions in pixels; y = 0 its bottom row (Blender's v = 0))

class Pic:
    def __init__(self, n=256):
        self.n = n
        self.img = np.zeros((n, n, 4), np.float32)

    def rect(self, x0, y0, w, h):
        """A region's UV rect, a pixel and a half inside it (no bleeding)."""
        n = self.n
        return ((x0 + 1.5) / n, (y0 + 1.5) / n, (x0 + w - 1.5) / n, (y0 + h - 1.5) / n)

    def image(self, name):
        return make_image(name, self.img)


def _put(img, x0, y0, col):
    h, w = col.shape[:2]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def _grid(w, h):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return xx, yy


def paint_shell(img, x0, y0, w, h, lo, hi, speck, seed, n=60, rmin=0.8, rmax=2.4, amount=0.75, faint=0):
    """An egg's shell (u round, v from its foot up to its tip): lo at the foot to hi, softly mottled, speckled all
    round (round the seam too); faint: that many more pale blotches."""
    lo, hi, speck = rgb(lo), rgb(hi), rgb(speck)
    xx, yy = _grid(w, h)
    v = (yy + 0.5) / h
    t = smooth(0.0, 0.85, v)[..., None]
    col = lo[None, None, :] * (1 - t) + hi[None, None, :] * t
    col = col * (0.95 + 0.1 * noise((h, w), seed, w * 0.35)[..., None])
    rng = np.random.default_rng(seed)
    m = np.zeros((h, w), np.float32)
    for i in range(n + faint):
        cx, cy = rng.uniform(0, w), rng.uniform(h * 0.04, h * 0.96)
        r = rng.uniform(rmin, rmax) if i < n else rng.uniform(rmax * 1.5, rmax * 3)
        k_ = rng.uniform(0.5, 1.0) if i < n else rng.uniform(0.15, 0.3)
        for dx in (-w, 0, w):
            d = np.sqrt(((xx - cx - dx) / r) ** 2 + ((yy - cy) / (r * rng.uniform(0.7, 1.2))) ** 2)
            m = np.maximum(m, np.clip(1.2 - d, 0, 1) * k_)
    m = np.clip(m, 0, 1) * amount
    col = col * (1 - m[..., None]) + speck[None, None, :] * m[..., None]
    _put(img, x0, y0, col)


def paint_fluff(img, x0, y0, w, h, base, dark, light, seed, n=120, rmin=5, rmax=11, curl=0.0, wrap=True, shade=0.5, shadow=0.5, edge=0.7):
    """Soft fluffy locks (wool, down, fleece): round puffs lit from the top left, a soft shadow under each, lighter
    tops; curl: a darker curled line inside each (a lock's curl). wrap: round the seam (u wraps). edge: lower is
    softer (down's)."""
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    sh_ = shadow
    rng = np.random.default_rng(seed)
    xx, yy = _grid(w, h)
    col = base[None, None, :] * (0.9 + 0.2 * noise((h, w), seed + 1, w * 0.3)[..., None])
    col = col * (1 - 0.35 * shade) + dark[None, None, :] * (0.35 * shade) * (1 - noise((h, w), seed + 2, w * 0.2)[..., None])
    for _ in range(n):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(rmin, rmax)
        sq = rng.uniform(0.75, 1.0)
        for dx in ((-w, 0, w) if wrap else (0,)):
            X0 = cx + dx
            xa, xb = int(max(0, X0 - r * 1.6)), int(min(w, X0 + r * 1.6))
            ya, yb = int(max(0, cy - r * 1.6)), int(min(h, cy + r * 1.6))
            if xa >= xb or ya >= yb:
                continue
            X, Y = xx[ya:yb, xa:xb] - X0, yy[ya:yb, xa:xb] - cy
            d = np.sqrt((X / r) ** 2 + (Y / (r * sq)) ** 2)
            ds = np.sqrt(((X - 0.3 * r) / r) ** 2 + ((Y + 0.35 * r) / (r * sq)) ** 2)
            sd = np.clip(1.15 - ds, 0, 1) * smooth(0.7, 1.0, d)
            lump = smooth(1.0, edge, d)
            lit = np.clip(0.5 + 0.55 * (-0.55 * X + 0.85 * Y) / r, 0, 1)
            tone = base[None, None, :] * (1 - lit[..., None]) + light[None, None, :] * lit[..., None]
            win = col[ya:yb, xa:xb]
            win[:] = win * (1 - sh_ * sd[..., None]) + dark[None, None, :] * (sh_ * sd[..., None])
            win[:] = win * (1 - lump[..., None]) + tone * lump[..., None]
            if curl:
                ang = np.arctan2(Y, X)
                c = smooth(0.14, 0.0, np.abs(d - 0.55)) * smooth(-0.6, 0.4, np.sin(ang + 2.4)) * curl
                win[:] = win * (1 - c[..., None]) + dark[None, None, :] * c[..., None]
    _put(img, x0, y0, col)


def paint_strands(img, x0, y0, w, h, dark, light, seed, twist=5.0, along=7.0, amount=0.35):
    """Twisted yarn over what's painted (u round, v along the skein): fine strands winding round, darker grooves and
    lighter ridges."""
    dark, light = rgb(dark), rgb(light)
    xx, yy = _grid(w, h)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    wob = 0.08 * noise((h, w), seed, w * 0.25)
    ph = (u * twist + v * along + wob) * TAU
    s = np.sin(ph)
    groove = smooth(-0.55, -1.0, s) * amount
    ridge = smooth(0.6, 1.0, s) * amount * 0.7
    fine = 0.5 + 0.5 * np.sin(ph * 4 + 3 * noise((h, w), seed + 1, w * 0.1))
    col = img[y0:y0 + h, x0:x0 + w, :3]
    col = col * (1 - groove[..., None]) + dark[None, None, :] * groove[..., None]
    col = col * (1 - ridge[..., None]) + light[None, None, :] * ridge[..., None]
    col = col * (0.93 + 0.07 * fine[..., None])
    _put(img, x0, y0, col)


def paint_satin(img, x0, y0, w, h, base, dark, light, seed):
    """A satin ribbon (v across it): darker at its edges, a soft shine along it, a fine stitch line near each edge."""
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    xx, yy = _grid(w, h)
    v = (yy + 0.5) / h
    col = base[None, None, :] * (0.96 + 0.08 * noise((h, w), seed, w * 0.4)[..., None])
    e = smooth(0.25, 0.0, np.minimum(v, 1 - v))[..., None] * 0.55
    col = col * (1 - e) + dark[None, None, :] * e
    s = smooth(0.18, 0.0, np.abs(v - 0.62))[..., None] * 0.6
    col = col * (1 - s) + light[None, None, :] * s
    st = (smooth(0.03, 0.0, np.abs(np.minimum(v, 1 - v) - 0.12)) * (np.sin(xx * 0.9) > 0))[..., None] * 0.35
    col = col * (1 - st) + light[None, None, :] * st
    _put(img, x0, y0, col)


def paint_warts(img, x0, y0, w, h, base, dark, light, soil, seed, cell=8, soil_below=0.35):
    """A truffle's skin (u round, v up): small pyramid warts packed close (one in each `cell` pixels, jittered), each
    facet lit from the top left, dark seams between; soil smeared over its lower part."""
    base, dark, light, soil = rgb(base), rgb(dark), rgb(light), rgb(soil)
    rng = np.random.default_rng(seed)
    xx, yy = _grid(w, h)
    nx, ny = w // cell, h // cell + 1
    jit = rng.uniform(0.15, 0.85, (ny + 2, nx, 2))
    cx, cy = np.floor(xx / cell).astype(int), np.floor(yy / cell).astype(int)
    best = np.full((h, w), 1e9, np.float32)
    second = np.full((h, w), 1e9, np.float32)
    bdx = np.zeros((h, w), np.float32)
    bdy = np.zeros((h, w), np.float32)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            gx, gy = cx + ox, cy + oy
            j = jit[np.clip(gy + 1, 0, ny + 1), gx % nx]
            px_, py_ = (gx + j[..., 0]) * cell, (gy + j[..., 1]) * cell
            dx, dy = xx - px_, yy - py_
            d = np.sqrt(dx ** 2 + dy ** 2)
            closer = d < best
            second = np.where(closer, best, np.minimum(second, d))
            bdx = np.where(closer, dx, bdx)
            bdy = np.where(closer, dy, bdy)
            best = np.where(closer, d, best)
    t = best / np.maximum((best + second) / 2, 1e-3)  # (0 at a wart's tip, 1 at its seam)
    facing = (-0.6 * bdx + 0.8 * bdy) / np.maximum(best, 1e-3)
    lit = np.clip(0.5 + 0.5 * facing * np.clip(t * 2, 0, 1), 0, 1)
    col = base[None, None, :] * (0.7 + 0.3 * (1 - lit[..., None])) + light[None, None, :] * (0.55 * lit[..., None] ** 2)
    seam = smooth(0.75, 1.0, t)
    col = col * (1 - 0.75 * seam[..., None]) + dark[None, None, :] * (0.75 * seam[..., None])
    col = col * (0.88 + 0.24 * noise((h, w), seed + 1, w * 0.3)[..., None])
    v = (yy + 0.5) / h
    sm = smooth(soil_below, soil_below * 0.3, v) * smooth(0.35, 0.65, noise((h, w), seed + 2, w * 0.25))
    sm = sm + fk._speckle(h, w, seed + 3, 14, 1.5, 4.0) * 0.8
    sm = np.clip(sm, 0, 0.9)[..., None]
    col = col * (1 - sm) + soil[None, None, :] * (0.9 + 0.2 * noise((h, w), seed + 4, w * 0.1)[..., None]) * sm
    _put(img, x0, y0, col)


def paint_glass(img, x0, y0, w, h, lo, hi, shine, seed, at=0.7, rim=None, rim_below=0.0, clear_above=None,
                clear=None):
    """Milk in glass (u round, v up): lo to hi, a bright upright streak of shine at u = at (towards the camera and the
    light) and a thinner one beside it; rim: a cool glass edge below rim_below; clear: clear glass above
    clear_above."""
    lo, hi, shine = rgb(lo), rgb(hi), rgb(shine)
    xx, yy = _grid(w, h)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    col = col * (0.97 + 0.05 * noise((h, w), seed, w * 0.3)[..., None])
    if rim is not None:
        t = smooth(rim_below, rim_below * 0.4, v)[..., None]
        col = col * (1 - t) + rgb(rim)[None, None, :] * t
    if clear_above is not None:
        t = smooth(clear_above, clear_above + 0.08, v)[..., None]
        col = col * (1 - t) + rgb(clear)[None, None, :] * t
    s = smooth(0.035, 0.008, np.abs(u - at)) * 0.85 + smooth(0.012, 0.003, np.abs(u - at - 0.06)) * 0.6
    col = col * (1 - s[..., None]) + shine[None, None, :] * s[..., None]
    _put(img, x0, y0, col)


def paint_label(img, x0, y0, w, h, base, edge, mark, seed, at=0.875):
    """The bottle's cream label (u round, v up): red edges, a blue milk drop facing the camera (u = at), the glass's
    shine over it."""
    base, edge, mark = rgb(base), rgb(edge), rgb(mark)
    xx, yy = _grid(w, h)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = base[None, None, :] * (0.95 + 0.08 * noise((h, w), seed, w * 0.3)[..., None])
    e = (smooth(0.17, 0.12, v) + smooth(0.83, 0.88, v))[..., None]
    col = col * (1 - e) + edge[None, None, :] * e
    # (a drop: round below, pointed above; the label's u is stretched round the bottle, so it's drawn narrower)
    du = (u - at) * (w / h) * 0.5 * 2.4
    dv = (v - 0.4) * 2.4
    rnd = np.sqrt(du ** 2 + dv ** 2) - 0.3
    tip = np.where((dv > 0) & (dv < 0.72), np.abs(du) - 0.3 * (1 - dv / 0.72), 9.0)
    m = smooth(0.03, -0.01, np.minimum(rnd, tip))[..., None]
    col = col * (1 - m) + mark[None, None, :] * m
    s = smooth(0.035, 0.008, np.abs(u - 0.7)) * 0.5
    col = col * (1 - s[..., None]) + np.ones(3, np.float32)[None, None, :] * s[..., None]
    _put(img, x0, y0, col)


def paint_cap(img, x0, y0, w, h, lo, hi, shine, seed):
    """A crimped foil cap (u round, v up its skirt and over its top): fine pleats in its skirt, a shine on its top."""
    lo, hi, shine = rgb(lo), rgb(hi), rgb(shine)
    xx, yy = _grid(w, h)
    u = (xx + 0.5) / w
    v = (yy + 0.5) / h
    col = lo[None, None, :] * (1 - v[..., None]) + hi[None, None, :] * v[..., None]
    pleat = (0.5 + 0.5 * np.sin(u * TAU * 18)) * smooth(0.6, 0.2, v)
    col = col * (1 - 0.3 * pleat[..., None])
    s = smooth(0.06, 0.015, np.abs(u - 0.7)) * smooth(0.25, 0.55, v) * 0.6
    col = col * (1 - s[..., None]) + shine[None, None, :] * s[..., None]
    col = col * (0.96 + 0.08 * noise((h, w), seed, w * 0.3)[..., None])
    _put(img, x0, y0, col)


# ---------------------------------------------------------------------------
# Shapes: rows of points round a pole, shaded by which way each point faces (as the chicken's), darker at the ground

def shade_n(n, p, lo=0.62):
    g = lo + (1.0 - lo) * (0.5 + 0.5 * n.z)
    g *= 1.0 + 0.16 * n.dot(LIGHT)
    g *= 0.72 + 0.28 * min(1.0, max(0.0, p.z / 0.022))
    return (min(1.0, g),) * 3


def surface(sh, rows, parts, lo=0.62, closed=False, centre=None):
    """rows: rows of points (each sides + 1 long, its last its first again), up the pole (or round a ring: closed);
    parts: (rect, j0, j1): rows j0..j1 drawn with that rect of the picture (u round, v along). Normals from the
    neighbours (a pole's: straight out from the middle)."""
    nr = len(rows)
    sides = len(rows[0]) - 1
    if centre is None:
        centre = sum((p for row in rows for p in row[:-1]), Vector()) / (nr * sides)
    norms = []
    for j in range(nr):
        rn = []
        for i in range(sides + 1):
            if closed:
                a, b = rows[(j - 1) % (nr - 1)][i], rows[(j + 1) % (nr - 1)][i]
            else:
                a, b = rows[max(j - 1, 0)][i], rows[min(j + 1, nr - 1)][i]
            c, d = rows[j][(i - 1) % sides], rows[j][(i + 1) % sides]
            n = (d - c).cross(b - a)
            if n.length < 1e-9:
                n = rows[j][i] - centre
            rn.append(n.normalized())
        norms.append(rn)
    for rect, j0, j1 in parts:
        u0, v0, u1, v1 = rect
        pts, uvs, shades = [], [], []
        for j in range(j0, j1 + 1):
            pts.append(rows[j])
            uvs.append([(u0 + (u1 - u0) * i / sides, v0 + (v1 - v0) * (j - j0) / max(1, j1 - j0)) for i in range(sides + 1)])
            shades.append([shade_n(norms[j][i], rows[j][i], lo) for i in range(sides + 1)])
        sh.grid(pts, uvs, shades)


def frame(axis, at):
    """A turn taking the pole (local z) to `axis`, local x level (on the ground), and the move to `at`."""
    A = Vector(axis).normalized()
    B = UP.cross(A)
    B = B.normalized() if B.length > 1e-6 else Vector((1, 0, 0))
    C = A.cross(B)
    m = Matrix((B, C, A)).transposed()
    return lambda p: Vector(at) + m @ Vector(p)


def lathe(sh, parts, sides, at=(0, 0, 0), axis=(0, 0, 1), radius=None, sx=1.0, sy=1.0, lo=0.62):
    """Spin profiles round a pole: parts are (rect, [(r, z), ...]) in order up it, each starting where the last ended.
    radius(th, r, z) -> r: a bumpy outline; sx, sy: an oval cross-section (local x level, y up when lying)."""
    put = frame(axis, at)
    rows, spans = [], []
    for rect, prof in parts:
        start = len(rows) - 1 if rows else 0
        for q, (r, z) in enumerate(prof):
            if rows and q == 0:
                continue
            row = []
            for i in range(sides + 1):
                th = TAU * (i % sides) / sides
                rr = radius(th, r, z) if radius else r
                row.append(put((rr * sx * math.cos(th), rr * sy * math.sin(th), z)))
            rows.append(row)
        spans.append((rect, start, len(rows) - 1))
    surface(sh, rows, spans, lo, centre=put((0, 0, sum(z for _, p in parts for _, z in p) / sum(len(p) for _, p in parts))))


def egg_prof(rows, a, b, point):
    """An egg's outline (r, z) from its foot to its tip: half-length a, radius b, the top end narrower by `point`."""
    out = []
    for j in range(rows + 1):
        t = math.pi * j / rows
        z = -math.cos(t)
        r = math.sin(t) * (1 - point * (z + 0.35) / 1.35 * (z > -0.35))
        out.append((b * r, a * z))
    return out


def ball_prof(rows, a=1.0, b=1.0):
    return [(b * math.sin(math.pi * j / rows), -a * math.cos(math.pi * j / rows)) for j in range(rows + 1)]


def ring(sh, rect, at, R0, rt, sides, segs, squash=1.0, bump=None, lo=0.62):
    """A soft ring lying flat (a nest's rim): round its middle (u) and round its tube (v, from its outside up over its
    top and in and under). bump(th, ph) -> how much fatter there."""
    rows = []
    for j in range(segs + 1):
        ph = TAU * (j % segs) / segs
        row = []
        for i in range(sides + 1):
            th = TAU * (i % sides) / sides
            f = 1.0 + (bump(th, ph) if bump else 0.0)
            rr = R0 + rt * f * math.cos(ph)
            row.append(Vector(at) + Vector((rr * math.cos(th), rr * math.sin(th), rt * f * squash * math.sin(ph))))
        rows.append(row)
    surface(sh, rows, [(rect, 0, segs)], lo, closed=True, centre=Vector(at))


def disc(sh, rect, at, axis, R, sides, rings=2, dome=0.0, lo=0.62):
    """A flat round (a nest's floor, a roll's end) facing `axis`, its picture laid flat over it; dome: its middle
    raised."""
    put = frame(axis, at)
    rows = []
    for j in range(rings + 1):
        f = 0.12 + 0.88 * j / rings
        rows.append([put((R * f * math.cos(TAU * (i % sides) / sides), R * f * math.sin(TAU * (i % sides) / sides),
                          dome * (1 - f * f))) for i in range(sides + 1)])
    n = Vector(axis).normalized()
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j in range(rings, -1, -1):  # (outside in: the grid faces along the axis)
        f = 0.12 + 0.88 * j / rings
        pts.append(rows[j])
        uvs.append([(u0 + (u1 - u0) * (0.5 + 0.5 * f * math.cos(TAU * i / sides)),
                     v0 + (v1 - v0) * (0.5 + 0.5 * f * math.sin(TAU * i / sides))) for i in range(sides + 1)])
        shades.append([shade_n(n, p, lo) for p in rows[j]])
    sh.grid(pts, uvs, shades)
    # (the middle: a small fan's n-gon over the innermost ring)
    sh.bm.verts.ensure_lookup_table()
    ring_v = [v for v in sh.bm.verts[len(sh.bm.verts) - (sides + 1):len(sh.bm.verts) - 1]]
    f0 = 0.12
    sh.cap(ring_v, [(u0 + (u1 - u0) * (0.5 + 0.5 * f0 * math.cos(TAU * i / sides)),
                     v0 + (v1 - v0) * (0.5 + 0.5 * f0 * math.sin(TAU * i / sides))) for i in range(sides)],
           [shade_n(n, rows[0][i], lo) for i in range(sides)])


def petal(sh, rect, at, along, across, out, length, width, bulge=0.004, rows=4, shade=0.9):
    """A flat teardrop of ribbon from `at` along `along`, its width along `across`, bulging a little towards `out`
    (a bow's loop or tail, its face towards the camera), widest near its end."""
    at, along, across, out = Vector(at), Vector(along).normalized(), Vector(across).normalized(), Vector(out).normalized()
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j in range(rows + 1):
        q = j / rows
        wq = width * math.sin(math.pi * min(1.0, 0.08 + q * 0.92)) ** 0.6 * (0.45 + 0.55 * q)
        row, ru, rs = [], [], []
        for i in range(3):
            t = i - 1
            row.append(at + along * (length * q) + across * (wq / 2 * t) + out * (bulge * math.sin(math.pi * q) * (1 - 0.5 * abs(t))))
            ru.append((u0 + (u1 - u0) * i / 2, v0 + (v1 - v0) * q))
            g = shade * (0.85 + 0.15 * (1 - abs(t))) * (0.9 + 0.1 * math.sin(math.pi * q))
            rs.append((g, g, g))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)


def bow(sh, rect, at, side, up, out, loop, tail):
    """A storybook bow at `at` facing `out`: two loops out to either side (along `side`, tipped up), two tails hanging
    down and out, a round knot."""
    side, up, out = Vector(side).normalized(), Vector(up).normalized(), Vector(out).normalized()
    for s in (-1, 1):
        d = side * s * 0.94 + up * 0.34
        petal(sh, rect, at, d, up * 0.94 - side * s * 0.34, out, loop, loop * 0.95, shade=0.95)
        d = side * s * 0.45 - up * 0.9
        petal(sh, rect, Vector(at) + out * 0.002, d, side * 0.9 + up * s * 0.45, out, tail, tail * 0.45, rows=3, shade=0.82)
    lathe(sh, [(rect, ball_prof(4, loop * 0.24, loop * 0.28))], 8, at=Vector(at) + out * 0.003)


def finish(name, sh, mat):
    sh.done(mat)
    k.collide_none()
    k.finish(name, opts, budget=BUDGET, smooth_angle=70, keep_origin=True)


# ---------------------------------------------------------------------------
# The eggs

def egg(duck=False):
    k.empty_scene()
    rng = random.Random(96 if duck else 95)
    pic = Pic()
    if duck:
        paint_shell(pic.img, 0, 128, 256, 128, "#9CC8B8", "#E2F4EC", "#86AE9E", 961, n=10, rmin=0.8, rmax=1.6,
                    amount=0.5, faint=8)
        paint_fluff(pic.img, 0, 0, 256, 96, "#A49482", "#706252", "#E6DCCC", 962, n=900, rmin=3.5, rmax=7, shade=0.3,
                    shadow=0.2, edge=0.25)
        paint_fluff(pic.img, 0, 96, 256, 32, "#E8E0D4", "#B0A494", "#FFFCF6", 963, n=60, rmin=2.5, rmax=5, shade=0.1,
                    shadow=0.15)
    else:
        paint_shell(pic.img, 0, 128, 256, 128, "#B87E4C", "#EEC898", "#6A3C1E", 951, n=90, rmin=0.8, rmax=2.2)
        fk.paint_straw(pic.img, 0, 0, 256, 128, "#C49A40", "#7A5A1E", "#F4DC8A", 952)
    SHELL, NEST, DOWN = pic.rect(0, 128, 256, 128), pic.rect(0, 0, 256, 128 if not duck else 96), pic.rect(0, 96, 256, 32)
    name = "goods_duck_egg" if duck else "goods_egg"
    mat = shaded_material("duck_egg_own" if duck else "egg_own", pic.image(name.replace("goods_", "") + "_pic"))
    sh = Sheet(name)
    # (the nest: a soft ring, a floor inside it; the hen's woven straw a little uneven with wisps sticking out, the
    # duck's down in puffy lumps with fluffy tufts on its rim)
    p1, p2 = rng.uniform(0, TAU), rng.uniform(0, TAU)
    if duck:
        bump = lambda th, ph: 0.16 * max(0.0, math.cos(5 * th + p1)) ** 2 + 0.06 * math.cos(9 * th + 2 * ph + p2)
        ring(sh, NEST, (0, 0, 0.019), 0.049, 0.021, 16, 8, squash=0.9, bump=bump)
    else:
        bump = lambda th, ph: 0.07 * math.cos(7 * th + p1) + 0.05 * math.sin(11 * th + 3 * ph + p2)
        ring(sh, NEST, (0, 0, 0.018), 0.05, 0.02, 16, 8, squash=0.9, bump=bump)
    disc(sh, NEST, (0, 0, 0.007), (0, 0, 1), 0.04, 12, rings=1)
    if duck:
        # (pale fluffy tufts of down on its rim)
        for a in (0.5, 2.2, 3.6, 5.2):
            D = Vector((math.cos(a), math.sin(a), 0))
            q = rng.uniform(0, TAU)
            lathe(sh, [(DOWN, ball_prof(4, 0.01, 0.014))], 8, at=D * 0.054 + UP * 0.036,
                  radius=lambda th, r, z, q=q: r * (1 + 0.18 * max(0.0, math.cos(4 * th + q + z * 200))))
    else:
        for q in range(10):
            a = TAU * q / 10 + rng.uniform(-0.2, 0.2)
            out = rng.uniform(0.024, 0.036)
            leaf(sh, a, [(0.0, 0.0), (out * 0.5, rng.uniform(0.004, 0.012)), (out, rng.uniform(-0.004, 0.01))],
                 lambda s: 0.004 * (1 - 0.7 * s), 1, 2, NEST, lambda s, a_: 0.85 + 0.15 * s, cup=0.0,
                 round_tip=0.0, twist=rng.uniform(-1, 1), base=(0.042 * math.cos(a), 0.042 * math.sin(a), rng.uniform(0.02, 0.034)))
    # (the egg, leaning: the hen's rounder with a softer point, the duck's longer and smoother, lying further over,
    # its length across the camera's view)
    if duck:
        lathe(sh, [(SHELL, egg_prof(10, 0.041, 0.027, 0.05))], 12, at=(0.004, 0.002, 0.048), axis=(0.6, 0.6, 0.65))
    else:
        lathe(sh, [(SHELL, egg_prof(10, 0.036, 0.03, 0.16))], 12, at=(0.002, 0.004, 0.047), axis=(0.3, 0.3, 0.9))
    finish(name, sh, mat)


# ---------------------------------------------------------------------------
# Wool: a fat twisted skein pinched by a pink band, a bow on top

def wool():
    k.empty_scene()
    pic = Pic()
    paint_fluff(pic.img, 0, 96, 256, 160, "#EFE4CC", "#B8A486", "#FFFDF4", 501, n=700, rmin=5, rmax=9, shade=0.35)
    paint_strands(pic.img, 0, 96, 256, 160, "#BCA680", "#FFFFFA", 502, twist=4.0, along=9.0, amount=0.32)
    paint_satin(pic.img, 0, 0, 256, 96, "#EC5C8C", "#A82E5C", "#FFB4CC", 503)
    WOOL, BAND = pic.rect(0, 96, 256, 160), pic.rect(0, 0, 256, 96)
    mat = shaded_material("wool_own", pic.image("wool_pic"))
    sh = Sheet("goods_wool")
    A = Vector((1, 1, 0)).normalized()  # (lying across the camera's view: both lobes seen)
    L, R = 0.076, 0.04
    mid = Vector((0, 0, 0.046))
    prof = []
    n = 14
    for j in range(n + 1):
        t = math.pi * j / n
        z = -math.cos(t)
        r = math.sin(t) ** 0.55 * (1 - 0.45 * math.exp(-(z / 0.2) ** 2))
        prof.append((R * r, L * z))
    radius = lambda th, r, z: r * (1 + 0.06 * math.cos(3 * th + z / L * 9.0) + 0.04 * math.sin(7 * th - z / L * 5))
    lathe(sh, [(WOOL, prof)], 16, at=mid, axis=A, radius=radius, sx=1.0, sy=1.15)
    # (the band round its waist, and the bow on its top)
    w = 0.012
    rb = R * 0.62
    lathe(sh, [(BAND, [(rb * 0.92, -w), (rb, -w * 0.6), (rb, w * 0.6), (rb * 0.92, w)])], 14, at=mid, axis=A, sx=1.0, sy=1.15)
    top = mid + UP * rb * 1.15
    bow(sh, BAND, top, A, UP, -UP.cross(A), 0.034, 0.024)
    finish("goods_wool", sh, mat)


# ---------------------------------------------------------------------------
# Milk: a little glass milk bottle

def milk():
    k.empty_scene()
    pic = Pic()
    paint_glass(pic.img, 0, 0, 256, 96, "#DCE2E8", "#FFFFFF", "#FFFFFF", 701, rim="#A8C4D4", rim_below=0.18)
    paint_label(pic.img, 0, 96, 256, 64, "#F6E8C4", "#D2362E", "#3E7ED0", 702)
    paint_glass(pic.img, 0, 160, 256, 48, "#FFFFFF", "#F4F6F8", "#FFFFFF", 703, clear_above=0.55, clear="#B8D6E6")
    paint_cap(pic.img, 0, 208, 256, 48, "#A8161E", "#F04A44", "#FFC8B8", 704)
    GLASS, LABEL, SHOULDER, CAP = pic.rect(0, 0, 256, 96), pic.rect(0, 96, 256, 64), pic.rect(0, 160, 256, 48), pic.rect(0, 208, 256, 48)
    mat = shaded_material("milk_own", pic.image("milk_pic"))
    sh = Sheet("goods_milk")
    R = 0.033
    parts = [
        (GLASS, [(0.0, 0.0), (R * 0.8, 0.0), (R * 0.97, 0.003), (R, 0.009), (R, 0.03)]),
        (LABEL, [(R, 0.03), (R * 1.005, 0.045), (R, 0.06)]),
        (SHOULDER, [(R, 0.06), (R * 0.93, 0.071), (R * 0.72, 0.08), (0.0185, 0.089), (0.0165, 0.095)]),
        (CAP, [(0.0165, 0.095), (0.0195, 0.097), (0.0198, 0.106), (0.0185, 0.112), (0.012, 0.1148), (0.0, 0.115)]),
    ]
    lathe(sh, parts, 16, lo=0.66)
    finish("goods_milk", sh, mat)


# ---------------------------------------------------------------------------
# Truffle: a knobbly dark truffle on two oak leaves, crumbs of soil

def oak(s):
    """An oak leaf's width along it: rounded lobes, narrow at its stalk."""
    lobes = 0.6 + 0.4 * abs(math.sin(math.pi * s * 4.5))
    return 0.042 * math.sin(math.pi * min(1.0, 0.06 + s * 0.94)) ** 0.8 * lobes * (1.0 if s > 0.08 else s / 0.08)


def truffle():
    k.empty_scene()
    rng = random.Random(601)
    pic = Pic()
    paint_warts(pic.img, 0, 128, 256, 128, "#3A2618", "#120A04", "#8A6A50", "#7E5E3C", 611, cell=8)
    paint_leaf(pic.img, 0, 0, 128, 128, rgb("#4E7E2C"), rgb("#7EA83E"), rgb("#B8CC6E"), rgb("#3E6A22"), 612, veins=5,
               vein_slope=0.8, rib=0.05, rim_w=0.05, vein_w=0.02, mottle=0.08)
    fk.paint_soil(pic.img, 128, 0, 128, 128, "#7A5A38", "#4A3420", "#A88460", 613)
    SKIN, LEAF, SOIL = pic.rect(0, 128, 256, 128), pic.rect(0, 0, 128, 128), pic.rect(128, 0, 128, 128)
    mat = shaded_material("truffle_own", pic.image("truffle_pic"))
    sh = Sheet("goods_truffle")
    # (two oak leaves crossing under it, out to the front left and the back right)
    for a, L in ((math.radians(215), 0.094), (math.radians(75), 0.08)):
        leaf(sh, a, [(0.0, 0.0), (L * 0.5, 0.004), (L, 0.0)], lambda s, L=L: oak(s) * L / 0.078, 2, 12, LEAF,
             lambda s, a_: 0.78 + 0.2 * min(1, s * 2), cup=0.12, round_tip=0.6, twist=0.0, base=(0.0, 0.0, 0.003))
    # (the truffle: lumpy, warty)
    ph = [rng.uniform(0, TAU) for _ in range(6)]

    def radius(th, r, z):
        q = z / 0.034
        f = 1 + 0.09 * math.cos(2 * th + ph[0]) * math.cos(1.5 * q + ph[1]) + 0.06 * math.sin(3 * th + 2 * q + ph[2])
        f += 0.05 * math.cos(7 * th + ph[3]) * math.sin(5 * q + ph[4])
        return r * f

    lathe(sh, [(SKIN, ball_prof(10, 0.037, 0.04))], 14, at=(0.004, 0.006, 0.039), radius=radius)
    # (crumbs of soil at its foot, towards the camera)
    for a, d, r in ((-0.5, 0.043, 0.01), (-0.95, 0.045, 0.007), (-0.1, 0.046, 0.0065)):
        lathe(sh, [(SOIL, ball_prof(4, r * 0.65, r))], 7, at=(d * math.cos(a), d * math.sin(a), r * 0.5),
              radius=lambda th, r_, z, a=a: r_ * (1 + 0.15 * math.cos(3 * th + a * 5)))
    finish("goods_truffle", sh, mat)


# ---------------------------------------------------------------------------
# Fleece: the alpaca's, a soft puffy bundle folded over on itself, a blue ribbon over it in a bow

def fleece():
    k.empty_scene()
    rng = random.Random(701)
    pic = Pic()
    paint_fluff(pic.img, 0, 112, 256, 144, "#D6A46C", "#9A6A3C", "#F6DCB4", 711, n=1000, rmin=4.5, rmax=8, curl=0.3,
                shade=0.25, shadow=0.2)
    paint_satin(pic.img, 0, 0, 256, 112, "#3E7CC8", "#22508E", "#A4CCF6", 713)
    FLEECE, BAND = pic.rect(0, 112, 256, 144), pic.rect(0, 0, 256, 112)
    mat = shaded_material("fleece_own", pic.image("fleece_pic"))
    sh = Sheet("goods_fleece")

    def lumps(p0, p1):
        # (round puffs bulging out round its edge, softly)
        return lambda th, r, z: r * (1 + (0.11 * max(0.0, math.cos(4 * th + p0)) ** 1.5 + 0.08 * max(0.0, math.cos(7 * th + p1)) ** 1.5)
                                     * min(1.0, r * 1.5))

    # (a low wide cushion of fleece, and the part folded back over it, a little smaller, on its top)
    lathe(sh, [(FLEECE, ball_prof(10, 0.021, 1.0))], 18, at=(0.0, 0.0, 0.021), radius=lumps(rng.uniform(0, TAU), rng.uniform(0, TAU)),
          sx=0.064, sy=0.058)
    lathe(sh, [(FLEECE, ball_prof(8, 0.014, 1.0))], 16, at=(-0.006, 0.006, 0.042), radius=lumps(rng.uniform(0, TAU), rng.uniform(0, TAU)),
          sx=0.052, sy=0.044)
    # (the ribbon over it and under it, front to back, a bow on its top towards the camera)
    w = 0.008
    lathe(sh, [(BAND, [(0.95, -w), (1.0, -w * 0.6), (1.0, w * 0.6), (0.95, w)])], 20, at=(0.0, 0.0, 0.031), axis=(1, 0, 0),
          sx=0.064, sy=0.033)
    top = Vector((0.0, -0.004, 0.064))
    out = Vector((0.5, -0.5, 0.7)).normalized()
    side = UP.cross(out).normalized()
    up = out.cross(side)
    up = up if up.z > 0 else -up
    bow(sh, BAND, top, side, up, out, 0.026, 0.02)
    finish("goods_fleece", sh, mat)


egg()
egg(duck=True)
wool()
milk()
truffle()
fleece()

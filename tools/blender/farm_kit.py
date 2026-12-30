"""The farm's storybook materials and shapes (docs/design/GARDEN_FARM_REWORK_PRD.md, stage 2: the Painterly Storybook look of
docs/SUNRISE_NATURE_ART.md for the farm's field, mounds, huts and things). Built on crop_kit's Sheet (one mesh, one
material: a painted picture of bands times a soft vertex shade). Run by Blender, never by plain Python.

Painting (into an RGBA float picture, a band each):
  paint_wood(img, x0, y0, w, h, base, dark, light, seed)   grain along the band, a few knots, worn lighter edges
  paint_soil(img, x0, y0, w, h, base, dark, light, seed)   crumbly tilled soil: clods, darker gaps, a little straw
  paint_path(img, x0, y0, w, h, base, stone, seed)         packed earth with small pale stones
  paint_straw(img, x0, y0, w, h, base, dark, light, seed)  straw: fine strands every way
  paint_roof(img, x0, y0, w, h, base, dark, light, seed)   soft roof tiles in rows (or thatch: tiles=False)
Shapes (into a Sheet, each part's UVs inside its band's rect (u0, v0, u1, v1), shaded darker underneath):
  beam(sh, a, b, w, h, rect, r=0.15, wobble=0.0, seed=0)   a rounded plank or post from a to b (w across, h up)
  surface(sh, x0, y0, x1, y1, height(x, y), rect, nx, ny)  a soft surface (soil, a mound, a path) over a rectangle
  dome(sh, cx, cy, z0, rx, ry, h, rect, rings, sides, bump) a soft low mound (a heap of tilled soil)
The farm's beds and mounds (stage 2b: the benchmark the product owner approved, 30 December 2026):
  field_picture()                                          the beds' one picture (farm_field_own: the field's and the big bed's)
  garden_bed(sh, cx, cy, bx, by, rim, soil_z, post_top, rng, ...)  a bed's painted frame, posts and tilled soil
  mound_picture(), soft_mound(sh, R, H, seed, dimple)      the soft mound of tilled soil under a plant (farm_mound_own)
The storybook pass (stage 2d: the Build farm things and trophies, made of sunrise_kit's boxes and flat colours):
  storybook()   just before k.finish: every part's flat farm materials (farm_wood, farm_wood_dark, paddock_straw,
                paddock_roof, farm_stone, farm_cream, paddock_earth) on one painted picture (farm_props_own), each face's
                picture projected from its side over the part, the painted side light in its vertex colour; shapes,
                sizes, collision and other materials (metal, glass, water, glow) as they were
"""

import math
import random

import numpy as np
from mathutils import Vector

from crop_kit import make_image, noise, rgb

TAU = 2 * math.pi


def _speckle(h, w, seed, n, rmin, rmax):
    """n soft round specks: a 0..1 map (their centres strongest)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    out = np.zeros((h, w), np.float32)
    for _ in range(n):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(rmin, rmax)
        d = ((xx - cx) ** 2 + ((yy - cy) * rng.uniform(0.7, 1.3)) ** 2) / (r * r)
        out = np.maximum(out, np.clip(1 - d, 0, 1))
    return out


def _put(img, x0, y0, col):
    h, w = col.shape[:2]
    img[y0:y0 + h, x0:x0 + w, :3] = np.clip(col, 0, 1)
    img[y0:y0 + h, x0:x0 + w, 3] = 1.0


def paint_wood(img, x0, y0, w, h, base, dark, light, seed):
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = (yy + 0.5) / h
    rng = np.random.default_rng(seed)
    # (the grain: wavy lines along the plank, a few darker)
    g = np.zeros((h, w), np.float32)
    for _ in range(7):
        f = rng.uniform(4, 12)
        ph = rng.uniform(0, TAU)
        g += np.sin(v * f * TAU + 1.6 * np.sin(xx / w * rng.uniform(2, 5) + ph))
    g = (g / 7 + 1) / 2
    grain = np.clip((g - 0.55) * 3.0, 0, 1)
    col = base[None, None, :] * (1 - 0.35 * grain[..., None]) + dark[None, None, :] * (0.35 * grain[..., None])
    # (knots: a few dark rings)
    for _ in range(int(w / 90) + 1):
        kx, ky = rng.uniform(0.1, 0.9) * w, rng.uniform(0.25, 0.75) * h
        d = np.sqrt(((xx - kx) / 1.6) ** 2 + (yy - ky) ** 2) / max(3.0, h * 0.12)
        ring = np.clip(1 - np.abs(d - 0.6) * 3, 0, 1) * 0.5 + np.clip(1 - d * 1.6, 0, 1) * 0.6
        col = col * (1 - ring[..., None] * 0.45) + dark[None, None, :] * (ring[..., None] * 0.45)
    # (worn edges: lighter along the band's two long edges)
    edge = np.clip(1 - np.minimum(v, 1 - v) * 8, 0, 1)
    col = col * (1 - 0.35 * edge[..., None]) + light[None, None, :] * (0.35 * edge[..., None])
    col = col * (0.94 + 0.12 * noise((h, w), seed + 1, w * 0.3)[..., None])
    _put(img, x0, y0, col)


def paint_soil(img, x0, y0, w, h, base, dark, light, seed, clods=1.0, rows=0):
    """Crumbly tilled soil: soft light and dark patches, small dark gaps, and lighter clods lit from the top left
    with a dark crescent of shadow under them (they read as lumps, not spots). rows: darker furrows across v."""
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = base[None, None, :] * (0.86 + 0.28 * noise((h, w), seed + 3, w * 0.35)[..., None])
    if rows:
        f = 0.5 + 0.5 * np.cos((yy + 0.5) / h * rows * 2 * math.pi + 0.6 * noise((h, w), seed + 5, w * 0.2) * 2)
        col = col * (1 - 0.42 * f[..., None] ** 2) + dark[None, None, :] * (0.42 * f[..., None] ** 2)
    gaps = _speckle(h, w, seed + 7, int(w * h / 180), 0.8, 2.0)
    col = col * (1 - 0.55 * gaps[..., None]) + dark[None, None, :] * (0.55 * gaps[..., None])
    for _ in range(int(w * h / 220 * clods)):
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        r = rng.uniform(1.6, 4.2)
        x_a, x_b = int(max(0, cx - r - 3)), int(min(w, cx + r + 3))
        y_a, y_b = int(max(0, cy - r - 3)), int(min(h, cy + r + 3))
        if x_a >= x_b or y_a >= y_b:
            continue
        X, Y = xx[y_a:y_b, x_a:x_b], yy[y_a:y_b, x_a:x_b]
        sq = rng.uniform(0.7, 1.0)
        d = np.sqrt(((X - cx) / r) ** 2 + ((Y - cy) / (r * sq)) ** 2)
        ds = np.sqrt(((X - cx - 0.35 * r) / r) ** 2 + ((Y - cy - 0.4 * r) / (r * sq)) ** 2)
        shadow = np.clip(1.2 - ds, 0, 1) * (d > 0.85)
        lump = np.clip((1.0 - d) * 4, 0, 1)
        lit = np.clip(0.75 - 0.45 * ((X - cx) + (Y - cy)) / r, 0.35, 1.0)
        tone = base + (light - base) * lit[..., None]
        win = col[y_a:y_b, x_a:x_b]
        win[:] = win * (1 - 0.6 * shadow[..., None]) + dark[None, None, :] * (0.6 * shadow[..., None])
        win[:] = win * (1 - lump[..., None]) + tone * lump[..., None]
    _put(img, x0, y0, col)


def paint_path(img, x0, y0, w, h, base, stone, seed):
    base, stone = rgb(base), rgb(stone)
    stones = _speckle(h, w, seed, int(w * h / 220), 1.5, 3.5)
    col = base[None, None, :] * (0.88 + 0.24 * noise((h, w), seed + 2, w * 0.4)[..., None])
    col = col * (1 - 0.7 * stones[..., None]) + stone[None, None, :] * (0.7 * stones[..., None])
    _put(img, x0, y0, col)


def paint_straw(img, x0, y0, w, h, base, dark, light, seed):
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    col = base[None, None, :] * (0.92 + 0.16 * noise((h, w), seed, w * 0.3)[..., None])
    for _ in range(int(w * h / 40)):
        a = rng.uniform(0, math.pi)
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        L = rng.uniform(4, 12)
        d_along = (xx - cx) * math.cos(a) + (yy - cy) * math.sin(a)
        d_across = -(xx - cx) * math.sin(a) + (yy - cy) * math.cos(a)
        m = (np.abs(d_along) < L) & (np.abs(d_across) < 0.7)
        c = light if rng.random() < 0.6 else dark
        col[m] = col[m] * 0.4 + c * 0.6
    _put(img, x0, y0, col)


def paint_roof(img, x0, y0, w, h, base, dark, light, seed, tiles=True):
    base, dark, light = rgb(base), rgb(dark), rgb(light)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rows = 6
    rv = (yy / h) * rows
    row = np.floor(rv)
    fv = rv - row
    if tiles:
        cols_n = 8
        fu = (xx / w * cols_n + 0.5 * (row % 2)) % 1.0
        tile = np.clip(np.sin(fu * math.pi) * 1.4, 0, 1) * np.clip(fv * 1.5, 0, 1)
        col = dark[None, None, :] * (1 - tile[..., None]) + base[None, None, :] * tile[..., None]
        col = col * (1 - 0.3 * (1 - fv[..., None])) + light[None, None, :] * (0.3 * (1 - fv[..., None]) * tile[..., None])
    else:
        strands = 0.5 + 0.5 * np.sin(xx / w * TAU * 60 + 3 * noise((h, w), seed, w * 0.2) * TAU)
        col = base[None, None, :] * (0.8 + 0.3 * strands[..., None])
        col = col * (1 - 0.35 * (1 - fv[..., None]) ** 3) + dark[None, None, :] * (0.35 * (1 - fv[..., None]) ** 3)
    col = col * (0.92 + 0.16 * noise((h, w), seed + 5, w * 0.4)[..., None])
    _put(img, x0, y0, col)


def _shade(n, top=1.0, bottom=0.62):
    """A soft shade by which way a point faces: lighter up, darker down."""
    t = 0.5 + 0.5 * max(-1.0, min(1.0, n.z))
    g = bottom + (top - bottom) * t
    return (g, g, g)


LIGHT = Vector((-0.55, 0.45, 0.0))  # (the painted light's side: from the top left, as the storybook pictures are lit)


def lit(n, top=1.0, bottom=0.6):
    """_shade plus a painted light from one side: a heap's sunny side lighter, its far side darker."""
    g = _shade(n, top, bottom)[0] * (1 + 0.9 * (n.x * LIGHT.x + n.y * LIGHT.y))
    return (g, g, g)


def beam(sh, a, b, w, h, rect, r=0.15, wobble=0.0, seed=0, segs=6, shade=(1.0, 0.62), corner=3):
    """A rounded plank or post from a to b (w across, h up its own up), its grain along it (u), around it (v)."""
    a, b = Vector(a), Vector(b)
    axis = b - a
    L = axis.length
    d = axis.normalized()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((0, 1, 0))
    side = d.cross(up).normalized()
    up = side.cross(d).normalized()
    rr = min(w, h) * r
    # (the rounded rectangle's outline: corner points round each corner, 3 by default, 2 when it's far and cheap)
    prof = []
    for cx, cy, a0 in ((w / 2 - rr, h / 2 - rr, 0), (-w / 2 + rr, h / 2 - rr, 90), (-w / 2 + rr, -h / 2 + rr, 180), (w / 2 - rr, -h / 2 + rr, 270)):
        for k in range(corner):
            t = math.radians(a0 + k * 90 / (corner - 1)) if corner > 1 else math.radians(a0 + 45)
            prof.append((cx + rr * math.cos(t), cy + rr * math.sin(t), math.cos(t), math.sin(t)))
    prof.append(prof[0])
    rng = np.random.default_rng(seed)
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j in range(segs + 1):
        s = j / segs
        bend = wobble * math.sin(s * math.pi + rng.uniform(0, 0.4))
        c = a + axis * s + up * bend
        row, ru, rs = [], [], []
        for i, (px, py, nx, ny) in enumerate(prof):
            p = c + side * px + up * py
            row.append(p)
            ru.append((u0 + (u1 - u0) * s, v0 + (v1 - v0) * (i / (len(prof) - 1))))
            n = (side * nx + up * ny).normalized()
            rs.append(_shade(n, *shade))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)
    # (its two ends capped)
    for j, flip in ((0, True), (segs, False)):
        ring = [sh.bm.verts.new(p) for p in pts[j][:-1]]
        sh.cap(ring, [(u0 + 0.02 * (u1 - u0), v0 + (v1 - v0) * (0.5 + 0.4 * py / max(h, 1e-6))) for (_, py, _, _) in prof[:-1]], [_shade(-d if flip else d, *shade)] * len(ring), flip=not flip)
    return L


def surface(sh, x0, y0, x1, y1, height, rect, nx=16, ny=16, shade=(1.0, 0.7), swap=False):
    """A soft surface over a rectangle: z = height(x, y); its picture spread over the whole rect (swap: y along u)."""
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    eps = 0.01
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        row, ru, rs = [], [], []
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            z = height(x, y)
            row.append(Vector((x, y, z)))
            ru.append((u0 + (u1 - u0) * j / ny, v0 + (v1 - v0) * i / nx) if swap else (u0 + (u1 - u0) * i / nx, v0 + (v1 - v0) * j / ny))
            gx = (height(x + eps, y) - height(x - eps, y)) / (2 * eps)
            gy = (height(x, y + eps) - height(x, y - eps)) / (2 * eps)
            rs.append(_shade(Vector((-gx, -gy, 1)).normalized(), *shade))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)


def dome(sh, cx, cy, z0, rx, ry, h, rect, rings=6, sides=18, bump=0.15, seed=0, shade=(1.0, 0.62)):
    """A soft low mound: rings from its rim (z0) up to its top (z0 + h), its outline a little uneven."""
    rng = np.random.default_rng(seed)
    wob = [1 + bump * (rng.uniform(-1, 1)) for _ in range(sides)]
    u0, v0, u1, v1 = rect
    pts, uvs, shades = [], [], []
    for j in range(rings + 1):
        t = j / rings  # (0 the rim, 1 the top)
        rad = math.cos(t * math.pi / 2)
        z = z0 + h * math.sin(t * math.pi / 2) ** 0.8
        row, ru, rs = [], [], []
        for i in range(sides + 1):
            a = TAU * i / sides
            k = wob[i % sides] * (1 - 0.0 * t)
            x = cx + rx * rad * k * math.cos(a)
            y = cy + ry * rad * k * math.sin(a)
            row.append(Vector((x, y, z)))
            ru.append((u0 + (u1 - u0) * (0.5 + 0.5 * rad * math.cos(a)), v0 + (v1 - v0) * (0.5 + 0.5 * rad * math.sin(a))))
            n = Vector((math.cos(a) * math.cos(t * math.pi / 2) / max(rx, 1e-3), math.sin(a) * math.cos(t * math.pi / 2) / max(ry, 1e-3), math.sin(t * math.pi / 2) / max(h, 1e-3) * 0.3 + 0.2)).normalized()
            rs.append(_shade(n, *shade))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    sh.grid(pts, uvs, shades)


# ---------------------------------------------------------------------------
# The farm's beds (the field's four and the big bed): one painted picture, farm_field_own, four bands bottom to top

BED_PIC = 256
WOOD = (0.0, 0.0, 1.0, 0.125)
WOOD_DARK = (0.0, 0.125, 1.0, 0.25)
RIDGE = (0.0, 0.25, 1.0, 0.375)
SOIL = (0.0, 0.375, 1.0, 1.0)  # (big, so a bed's soil keeps its true shape: about 1 cm a pixel each way)


def inset(rect, px=3, size=BED_PIC):
    u0, v0, u1, v1 = rect
    d = px / size
    return (u0 + d, v0 + d, u1 - d, v1 - d)


def field_picture():
    """The beds' picture: honey wood, darker wood, the ridges' drier soil, the tilled soil in soft rows."""
    img = np.zeros((BED_PIC, BED_PIC, 4), np.float32)
    q = BED_PIC // 8
    paint_wood(img, 0, 0, BED_PIC, q, "#F4B868", "#C07E3C", "#FFDC9C", 11)
    paint_wood(img, 0, q, BED_PIC, q, "#DC9C54", "#9C6430", "#F4B868", 12)
    paint_soil(img, 0, 2 * q, BED_PIC, q, "#A07A52", "#76563A", "#C8A47A", 14, clods=0.3)
    paint_soil(img, 0, 3 * q, BED_PIC, BED_PIC - 3 * q, "#62402A", "#3A2313", "#86603F", 13, rows=6, clods=0.18)
    return make_image("farm_field_pic", img)


def garden_bed(sh, cx, cy, bx, by, rim, soil_z, post_top, rng, plank=0.08, post=0.1, planks=2, mid_posts=False,
               plot=0.8, ridges=True, soil_tiles=(1, 1)):
    """A farm bed centred at (cx, cy), bx by by across: rounded painted planks round it (`planks` a side, the lower ones
    darker, each a little uneven), chunky corner posts (`post` square, their tops at `post_top`; one halfway along each
    side too with mid_posts), the soil tilled in soft rows under the rim (its top at soil_z, in soil_tiles pieces each
    the whole soil band, so a big bed's clods are the field's size), and with ridges low rounded ridges of drier soil
    between its plots (`plot` square)."""
    hx, hy = bx / 2, by / 2
    for level in range(planks):
        rect = WOOD if level == planks - 1 else WOOD_DARK
        z = rim / (2 * planks) + level * rim / planks
        h = rim / planks - 0.01
        r = inset(rect)
        seed = rng.randint(0, 999)
        kw = dict(r=0.25, wobble=0.004, segs=4, shade=(1.0, 0.8), corner=2)
        beam(sh, (cx - hx + post / 2, cy - hy + plank / 2, z), (cx + hx - post / 2, cy - hy + plank / 2, z), plank, h, r, seed=seed, **kw)
        beam(sh, (cx - hx + post / 2, cy + hy - plank / 2, z), (cx + hx - post / 2, cy + hy - plank / 2, z), plank, h, r, seed=seed + 1, **kw)
        beam(sh, (cx - hx + plank / 2, cy - hy + post / 2, z), (cx - hx + plank / 2, cy + hy - post / 2, z), plank, h, r, seed=seed + 2, **kw)
        beam(sh, (cx + hx - plank / 2, cy - hy + post / 2, z), (cx + hx - plank / 2, cy + hy - post / 2, z), plank, h, r, seed=seed + 3, **kw)
    spots = [(-1, -1), (-1, 1), (1, -1), (1, 1)] + ([(0, -1), (0, 1), (-1, 0), (1, 0)] if mid_posts else [])
    for sx, sy in spots:
        px = cx + sx * (hx - post / 2)
        py = cy + sy * (hy - post / 2)
        beam(sh, (px, py, 0.0), (px + rng.uniform(-0.006, 0.006), py + rng.uniform(-0.006, 0.006), post_top), post, post, inset(WOOD), r=0.3, segs=1, shade=(1.0, 0.8), corner=2)

    def soil_height(x, y):
        return soil_z + 0.006 * math.sin((x - cx + 0.05) / 0.13 * math.pi)  # (soft rows along the bed)

    x0, y0, x1, y1 = cx - hx + plank, cy - hy + plank, cx + hx - plank, cy + hy - plank
    tx, ty = soil_tiles
    for i in range(tx):
        for j in range(ty):
            surface(sh, x0 + (x1 - x0) * i / tx, y0 + (y1 - y0) * j / ty, x0 + (x1 - x0) * (i + 1) / tx, y0 + (y1 - y0) * (j + 1) / ty,
                    soil_height, inset(SOIL), nx=max(4, round(10 / tx)), ny=max(4, round(18 / ty)), shade=(1.0, 0.8), swap=True)
    if ridges:
        ix, iy = hx - plank - 0.02, hy - plank - 0.02
        n_x, n_y = round((bx - 2 * plank) / plot), round((by - 2 * plank) / plot)
        for c in range(1, n_x):
            x = cx - hx + plank + c * plot
            beam(sh, (x, cy - iy, soil_z), (x, cy + iy, soil_z), 0.085, 0.045, inset(RIDGE), r=0.45, segs=3, shade=(1.12, 0.9), corner=2)
        for c in range(1, n_y):
            y = cy - hy + plank + c * plot
            beam(sh, (cx - ix, y, soil_z), (cx + ix, y, soil_z), 0.085, 0.045, inset(RIDGE), r=0.45, segs=2, shade=(1.12, 0.9), corner=2)


# ---------------------------------------------------------------------------
# The mound under each plant: the beds' tilled soil raked up, low and soft (farm_mound_own)

MOUND_SOIL = (0.01, 0.01, 0.99, 0.74)
MOUND_WOOD = (0.02, 0.76, 0.98, 0.99)


def mound_picture():
    img = np.zeros((256, 256, 4), np.float32)
    paint_soil(img, 0, 0, 256, 192, "#6E4529", "#3A2313", "#A87A54", 21, clods=0.6)
    paint_wood(img, 0, 192, 256, 64, "#E8D8B8", "#B89A70", "#F6EAD0", 22)
    return make_image("farm_mound_pic", img)


def soft_mound(sh, R, H, seed, dimple=0.0):
    """A low soft heap R across (half), H high: a smooth bell (no hard rim), its outline only a little uneven. Returns
    its height(x, y)."""
    rng = random.Random(seed)
    ph = [rng.uniform(0, math.tau) for _ in range(3)]

    def height(x, y):
        r = math.hypot(x, y)
        th = math.atan2(y, x)
        rr = R * (1 + 0.05 * math.sin(2 * th + ph[0]) + 0.04 * math.sin(3 * th + ph[1]))
        f = min(1.0, r / rr)
        h = H * (0.5 + 0.5 * math.cos(math.pi * f)) ** 1.3  # (a bell: it fades into the soil at its edge)
        h *= 1 + 0.08 * math.sin(5 * th + ph[2]) * f * (1 - f) * 4
        if dimple:
            h -= dimple * math.exp(-(r / (0.22 * R)) ** 2)
        return h - 0.004  # (its very edge a hair under the soil: no seam)

    # (round: rings from the middle out past its edge, its picture laid flat over it; clockwise, so they face up)
    rings, sides, Rout = 7, 20, R * 1.08
    u0, v0, u1, v1 = MOUND_SOIL
    pts, uvs, shades = [], [], []
    for j in range(1, rings + 1):
        rr = Rout * (j / rings) ** 0.85
        row, ru, rs = [], [], []
        for i in range(sides + 1):
            a = -math.tau * (i % sides) / sides
            x, y = rr * math.cos(a), rr * math.sin(a)
            row.append(Vector((x, y, height(x, y))))
            ru.append((u0 + (u1 - u0) * (0.5 + x / (2.2 * Rout)), v0 + (v1 - v0) * (0.5 + y / (2.2 * Rout))))
            e = 0.004
            gx = (height(x + e, y) - height(x - e, y)) / (2 * e)
            gy = (height(x, y + e) - height(x, y - e)) / (2 * e)
            rs.append(lit(Vector((-gx, -gy, 1)).normalized(), 1.05, 0.55))
        pts.append(row)
        uvs.append(ru)
        shades.append(rs)
    ring = sh.grid(pts, uvs, shades)[0]
    centre = sh.bm.verts.new(Vector((0, 0, height(0, 0))))
    top = lit(Vector((0, 0, 1)), 1.05, 0.55)
    for i in range(sides):
        f = sh.bm.faces.new([centre, ring[i + 1], ring[i]])
        for loop, uv, g in zip(f.loops, [((u0 + u1) / 2, (v0 + v1) / 2), uvs[0][i + 1], uvs[0][i]], [top, shades[0][i + 1], shades[0][i]]):
            loop[sh.uv].uv = uv
            loop[sh.col] = (g[0], g[1], g[2], 1.0)
    return height


# ---------------------------------------------------------------------------
# The storybook pass: flat farm colours onto one painted picture (farm_props_own), shapes kept

PROPS = {"farm_wood": 0, "farm_wood_dark": 1, "paddock_straw": 2, "paddock_roof": 3, "farm_stone": 4, "farm_cream": 5, "paddock_earth": 6}
PROPS_PIC = 256


def props_picture():
    """The farm things' picture: eight bands of 32 rows, bottom to top: honey wood, dark wood, straw, soft red roof tiles,
    grey-beige stone, cream paint, packed earth (and a spare)."""
    img = np.zeros((PROPS_PIC, PROPS_PIC, 4), np.float32)
    q = PROPS_PIC // 8
    paint_wood(img, 0, 0, PROPS_PIC, q, "#F0B466", "#B8783A", "#FFD898", 61)
    paint_wood(img, 0, q, PROPS_PIC, q, "#C88A48", "#8A5828", "#E8AA62", 62)
    paint_straw(img, 0, 2 * q, PROPS_PIC, q, "#E8C670", "#B8913E", "#FBE6A0", 63)
    paint_roof(img, 0, 3 * q, PROPS_PIC, q, "#D0644A", "#8E3424", "#F09A78", 64)
    paint_path(img, 0, 4 * q, PROPS_PIC, q, "#B8AE9C", "#DCD4C2", 65)
    paint_path(img, 0, 5 * q, PROPS_PIC, q, "#F0E4C8", "#FBF4E2", 66)
    paint_soil(img, 0, 6 * q, PROPS_PIC, q, "#8A6440", "#5E4128", "#B08A62", 67, clods=0.35)
    paint_path(img, 0, 7 * q, PROPS_PIC, q, "#F0E4C8", "#FBF4E2", 68)
    return make_image("farm_props_pic", img)


def storybook():
    """Every part's flat farm materials onto farm_props_own (see the module's notes). Run just before k.finish."""
    import bmesh
    import bpy
    from crop_kit import shaded_material
    import sunrise_kit as k
    k._apply_all()
    mat = None
    q = 1.0 / 8
    for o in [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.name.startswith("COL_")]:
        names = [(sl.material.name.split(".")[0] if sl.material else None) for sl in o.material_slots]
        bands = {i: PROPS[n] for i, n in enumerate(names) if n in PROPS}
        me = o.data
        bm = bmesh.new()
        bm.from_mesh(me)
        uv = bm.loops.layers.uv.active or bm.loops.layers.uv.new("UVMap")
        col = bm.loops.layers.color.get("Col") or bm.loops.layers.color.new("Col")
        if bands:
            if mat is None:
                mat = bpy.data.materials.get("farm_props_own") or shaded_material("farm_props_own", props_picture())
                mat.use_backface_culling = True
            if mat.name not in [n for n in names if n]:
                me.materials.append(mat)
            slot = [i for i, sl in enumerate(o.material_slots) if sl.material == mat][0]
            mw = o.matrix_world
            n3 = mw.to_3x3().inverted_safe().transposed()
            pts = [mw @ v.co for v in bm.verts]
            lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
            hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
            ext = hi - lo
        for f in bm.faces:
            if f.material_index not in bands:
                for loop in f.loops:
                    loop[col] = (1.0, 1.0, 1.0, 1.0)
                continue
            b = bands[f.material_index]
            n = (n3 @ f.normal).normalized()
            ax = max(range(3), key=lambda i: abs(n[i]))
            a1, a2 = [i for i in range(3) if i != ax]
            if ext[a2] > ext[a1]:
                a1, a2 = a2, a1  # (the grain along the part's longer side)
            # (the planks' soft shade, a touch of the painted side light: never the mounds' strong one on upright sides;
            # a smooth face (a dome, a wheel) shaded at each corner by its own normal, so it stays smooth)
            def shade_of(nn):
                g0 = min(1.0, _shade(nn, 1.0, 0.74)[0] * (1 + 0.15 * (nn.x * LIGHT.x + nn.y * LIGHT.y)))
                return (g0, g0, g0)
            g = shade_of(n)
            for loop in f.loops:
                p = mw @ loop.vert.co
                u = (p[a1] - lo[a1]) / max(ext[a1], 1e-4)
                v = (p[a2] - lo[a2]) / max(ext[a2], 1e-4)
                loop[uv].uv = (0.01 + 0.98 * u, q * b + q * (0.08 + 0.84 * v))
                vn = (n3 @ loop.vert.normal).normalized()
                gl = shade_of(vn) if vn.dot(n) > 0.77 else g  # (within 40° of the face: a smooth surface, as k.finish smooths by angle)
                loop[col] = (gl[0], gl[1], gl[2], 1.0)
            f.material_index = slot
        bm.to_mesh(me)
        bm.free()
        me.update()
        if bands:
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.ops.object.material_slot_remove_unused()

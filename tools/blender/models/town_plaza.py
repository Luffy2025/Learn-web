"""The Town Plaza's own models (the Explore world, docs/design/EXPLORE_WORLD_PRD.md,
stage 4). A Model Script: see docs/BLENDER.md. Makes:

  plaza_clock_tower  the plaza's big clock tower (docs/SIZES.md: 12-18 m, a
                     landmark): 6 m square, a stone foot, cream plaster, stone
                     corners, a big arched door, a clock 2.5 m across on each
                     side, an open belfry with a bell, a tall purple roof with a
                     gold top, to about 18.4 m. In the style of landmarks.py's
                     village clock tower (that one stays as it is, 10.7 m, in
                     Build), at the plaza's size. kit.clock_tower in the game
                     (js/world/kits.js: where you can't walk comes from the code
                     piece there, the same footprint).

  plaza_paving       the plaza's paving: one flat disc 68 m across with the
                     picture's pattern painted on (pink and cream rings of
                     setts, a rose of eight points round the fountain, a darker
                     edge), one picture: one thing to draw. kit.plaza_paving.
  plaza_bunting      bunting across a street's mouth: 8 m between two banners,
                     2.75 m up at its flags' lowest (you walk under it), little flags in
                     the palette's colours. kit.plaza_bunting.
  plaza_bunting_long the same, 15 m (the north street, either side of the clock
                     tower). kit.plaza_bunting_long.
  plaza_lamp         a tall lamp post, 2.6 m (docs/SIZES.md: 1.8-2.6): a stone
                     foot, a dark iron post, a lantern with a gold cap that
                     lights up at night (glow). kit.lamp_post.

Blender's -y is the front (the game's +z). Sizes in metres.

Build it:  tools\\blender\\make-model.ps1 town_plaza
"""

import math
import os
import sys

from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()
UP = Vector((0, 0, 1))


def orient(o, y_axis, z_axis):
    """Turn a box so its own y points along y_axis and its z along z_axis."""
    yv, zv = Vector(y_axis).normalized(), Vector(z_axis).normalized()
    xv = yv.cross(zv)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Matrix((xv, yv, zv)).transposed().to_quaternion()


def clock(house, cx, cy, cz, facing, r):
    """A clock face r metres across (half) on a wall facing `facing`: a gold ring, twelve marks, two hands."""
    s = r / 0.42  # (landmarks.py's clock is 0.42: its marks and hands grown to match)
    ox, oy = facing
    out = Vector((ox, oy, 0))
    across = Vector((-oy, ox, 0))
    rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
    base = Vector((cx, cy, cz))
    face_mat = k.material("clock_face", "#FBF5E6", "painted", rough=0.6)
    ink = k.material("clock_ink", "#2D2A33", "painted", rough=0.6)
    k.cylinder(r + 0.07 * s, 0.08, house.gold, at=tuple(base + out * 0.04), rot=rot, sides=32)
    k.cylinder(r, 0.09, face_mat, at=tuple(base + out * 0.06), rot=rot, sides=32)
    for i in range(12):
        a = i / 12 * 2 * math.pi
        radial = across * math.sin(a) + UP * math.cos(a)
        big = i % 3 == 0
        o = k.box(((0.035 if big else 0.022) * s, 0.015, (0.08 if big else 0.05) * s), ink, at=tuple(base + out * 0.12 + radial * r * 0.8))
        orient(o, out, radial)
    for a, L, w in ((-math.pi / 3, r * 0.55, 0.035 * s), (math.pi / 3, r * 0.75, 0.025 * s)):
        radial = across * math.sin(a) + UP * math.cos(a)
        o = k.box((w, 0.02, L), ink, at=tuple(base + out * 0.14 + radial * L / 2))
        orient(o, out, radial)
    k.sphere(0.035 * s, house.gold, at=tuple(base + out * 0.16), segments=8, rings=5)


def plaza_clock_tower():
    k.empty_scene()
    house = b.Builder(207, plaster=(0.97, 0.93, 0.85), tiles=(0.45, 0.34, 0.66), tag="plaza")
    H = 3.0  # (half its width: 6 m square, the block-out's footprint)
    FOOT = 1.6  # (the stone foot)
    TOP = 11.0  # (where the plaster walls end)
    house.base(-H, H, -H, H, FOOT, out=0.15)
    house.walls(-H, H, -H, H, FOOT, TOP)
    # stone corners (quoins), long and short in turn
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(12):
                z = FOOT + 0.05 + i * 0.8
                long = i % 2 == 0
                lx, ly = (0.9, 0.5) if long else (0.5, 0.9)
                k.box((lx, ly, 0.72), house.stone, at=(sx * (H + 0.02 - lx / 2 + 0.06), sy * (H + 0.02 - ly / 2 + 0.06), z + 0.36), bevel=0.04, segments=1)
    # a big arched door at the front, arched windows on two floors, a stone band under the clocks
    house.door(0, -H, FOOT, w=1.6, h=2.6, lantern=True, lantern_side=1)
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        cx, cy = facing[0] * H, facing[1] * H
        if facing != (0, -1):
            house.window(cx, cy, 4.2, facing, w=1.0, h=1.7, shutters=False, box=False, arch=True)
        house.window(cx, cy, 6.6, facing, w=1.0, h=1.7, shutters=False, box=False, arch=True)
    k.box((2 * H + 0.3, 2 * H + 0.3, 0.3), house.stone, at=(0, 0, 8.15), bevel=0.05, segments=1)
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        clock(house, facing[0] * H, facing[1] * H, 9.6, facing, r=1.2)
    # the cornice, the open belfry (a post at each corner, a white arch each side), a bell
    k.box((2 * H + 0.45, 2 * H + 0.45, 0.35), house.stone, at=(0, 0, TOP + 0.17), bevel=0.06, segments=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.8, 0.8, 2.6), house.plaster, at=(sx * (H - 0.4), sy * (H - 0.4), TOP + 0.35 + 1.3))
    for facing in ((0, -1), (1, 0), (-1, 0), (0, 1)):
        ox, oy = facing
        rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
        k.lathe([(2.2, 0), (2.5, 0), (2.5, 0.4), (2.2, 0.4)], house.white, at=(ox * (H - 0.2), oy * (H - 0.2), TOP + 0.35 + 0.4), sides=24, arc=(0, 180), rot=rot)
        k.box((2 * H - 1.6, 0.4, 0.25), house.stone, at=(ox * (H - 0.2), oy * (H - 0.2), TOP + 0.5), rot=(0, 0, math.atan2(oy, ox) + math.pi / 2))
    bronze = k.material("bell_bronze", "#C8913E", "metal", rough=0.35)
    z0 = TOP + 0.6
    k.lathe([(0.0, z0 + 1.6), (0.35, z0 + 1.55), (0.5, z0 + 1.1), (0.6, z0 + 0.5), (0.85, z0 + 0.05), (0.8, z0), (0.0, z0 + 0.1)], bronze, sides=20)
    k.box((2.2, 0.18, 0.18), house.oak_dark, at=(0, 0, z0 + 1.7), segments=1)
    BELFRY_TOP = TOP + 0.35 + 2.6
    k.box((2 * H + 0.35, 2 * H + 0.35, 0.35), house.stone, at=(0, 0, BELFRY_TOP + 0.17), bevel=0.05, segments=1)
    # the roof: tall, eight-sided, purple tiles, a gold top
    house.cone_roof(0, 0, H * 1.45, BELFRY_TOP + 0.34, 3.4, sides=8, over=0.4)  # (wide enough to cover the square cornice's corners)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plaza_clock_tower", opts, budget=15000, keep_origin=True)


# ---------------------------------------------------------------------------
# The paving: a picture of setts in rings, on one flat disc

R_PAVING = 34.0  # (the plaza's radius, TOWN.plaza in js/world/land/explore.js)


def plaza_paving():
    import numpy as np
    import bpy

    k.empty_scene()
    N = 1024  # (6.6 cm a pixel: a quarter of the memory of 2048)
    yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) + 0.5
    x = (xx / N - 0.5) * 2 * R_PAVING  # (metres from the middle)
    y = (yy / N - 0.5) * 2 * R_PAVING
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    cream = np.array([0.93, 0.88, 0.80])
    pink = np.array([0.91, 0.74, 0.74])
    rose = np.array([0.80, 0.56, 0.62])
    edge = np.array([0.70, 0.64, 0.60])
    mortar = np.array([0.62, 0.58, 0.55])
    # rings 2.2 m wide, pink and cream in turn; the outer 1.6 m a darker edge
    band = np.floor((r - 3.0) / 2.2)
    col = np.where((band % 2 == 0)[..., None], cream, pink)
    col = np.where((r > R_PAVING - 1.6)[..., None], edge, col)
    # a rose of eight points round the fountain (3 m to 9 m out)
    pts = np.abs(np.cos(4 * a))
    star = (r > 2.6) & (r < 3.0 + 6.0 * pts ** 3)
    col = np.where(star[..., None], rose, col)
    # the setts: rings of stones about 0.55 m deep, each about 0.6 m along, every other ring offset; mortar between
    ring_w = 0.55
    ring = np.floor(r / ring_w)
    per = np.maximum(6, np.floor(2 * np.pi * (ring + 0.5) * ring_w / 0.6))
    along = (a / (2 * np.pi) + 0.5) * per + (ring % 2) * 0.5
    joint = (np.abs(r / ring_w - np.round(r / ring_w)) * ring_w < 0.045) | (np.abs(along - np.round(along)) * (2 * np.pi * r / per) < 0.045)
    # each stone a little lighter or darker than the next
    h = np.sin(ring * 12.9898 + np.floor(along) * 78.233) * 43758.5453
    shade = 0.94 + 0.1 * (h - np.floor(h))
    col = col * shade[..., None]
    col = np.where((joint & (r > 2.6))[..., None], mortar, col)
    img = np.ones((N, N, 4), np.float32)
    img[..., :3] = np.clip(col, 0, 1)
    img[..., 3] = (r < R_PAVING).astype(np.float32)
    canvas = k.Canvas(N)
    canvas.img = img
    picture = k.picture_material("plaza_paving", canvas.image("plaza_paving"), cutout=True, rough=0.9, two_sided=False)
    disc = k.lathe([(R_PAVING, 0.03), (0.0, 0.03)], picture, sides=96, uv="flat", name="paving")
    # (its picture across the whole disc: 0 to 1, not metres)
    me = disc.data
    for loop_uv in me.uv_layers.active.data:
        u, v = loop_uv.uv
        loop_uv.uv = (u / (2 * R_PAVING) + 0.5, v / (2 * R_PAVING) + 0.5)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plaza_paving", opts, budget=1000, keep_origin=True)


# ---------------------------------------------------------------------------
# Bunting: little flags on a sagging string between two banner poles

def bunting(name, span):
    import bmesh
    import bpy

    k.empty_scene()
    string = k.material("bunting_string", "#F4EEE2", "cloth")
    # (all the flags' colours in one little picture, each flag showing one stripe of it: one material, one thing to draw)
    import numpy as np
    COLOURS = ((0.95, 0.70, 0.76), (0.78, 0.70, 0.92), (0.98, 0.95, 0.88), (0.96, 0.80, 0.40), (0.60, 0.79, 0.92))
    canvas = k.Canvas(64)
    img = np.ones((64, 64, 4), np.float32)
    for c, colour in enumerate(COLOURS):
        img[:, c * 12 : c * 12 + 12, :3] = colour
    canvas.img = img
    flags = k.picture_material("bunting_flags", canvas.image("bunting_flags"), cutout=False, rough=0.9, two_sided=True)
    END, LOW = 3.6, 3.15  # (tied on near the poles' tops; its lowest point: you walk under it)
    at = lambda t: (span * (t - 0.5), 0.0, END - (END - LOW) * 4 * t * (1 - t))  # (a gentle sag)
    n = max(8, int(span / 0.5))
    for i in range(n):
        p0, p1 = Vector(at(i / n)), Vector(at((i + 1) / n))
        mid = (p0 + p1) / 2
        d = p1 - p0
        k.cylinder(0.012, d.length, string, at=tuple(mid), rot=(0, math.pi / 2 + math.atan2(-d.z, d.x), 0), sides=4)
    for i in range(1, n):
        p = Vector(at(i / n))
        bm = bmesh.new()
        v = [bm.verts.new((p.x - 0.17, 0, p.z)), bm.verts.new((p.x + 0.17, 0, p.z)), bm.verts.new((p.x, 0, p.z - 0.38))]
        f = bm.faces.new(v)
        uv = bm.loops.layers.uv.new("UVMap")
        u = ((i % len(COLOURS)) * 12 + 6) / 64
        for loop in f.loops:
            loop[uv].uv = (u, 0.5)
        me = bpy.data.meshes.new("flag")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new("flag", me)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(flags)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=2500, keep_origin=True)


# ---------------------------------------------------------------------------
# The tall lamp post

def plaza_lamp():
    k.empty_scene()
    stone = k.material("lamp_stone", "#D8D2C4", "stone")
    iron = k.material("lamp_iron", "#3A3640", "metal", rough=0.5)
    gold = k.material("lamp_gold", "gold", "metal")
    glass = k.material("lamp_glass", "#FFF4D6", "glass", alpha=0.45)
    glow = k.material("glow", "#FFD98A", "painted", emit="#FFD98A", emit_strength=1)
    k.box((0.36, 0.36, 0.3), stone, at=(0, 0, 0.15), bevel=0.03, segments=1)
    k.cylinder(0.11, 0.25, iron, at=(0, 0, 0.42), sides=12)
    k.cylinder(0.045, 1.45, iron, at=(0, 0, 0.55 + 0.725), sides=10)
    k.torus(0.07, 0.025, gold, at=(0, 0, 1.2), sides=12)
    k.cylinder(0.13, 0.06, iron, at=(0, 0, 2.03), sides=8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            k.box((0.025, 0.025, 0.3), iron, at=(sx * 0.11, sy * 0.11, 2.21))
    k.box((0.2, 0.2, 0.26), glass, at=(0, 0, 2.21))
    k.sphere(0.07, glow, at=(0, 0, 2.2), segments=10, rings=6)
    k.cylinder(0.17, 0.04, iron, at=(0, 0, 2.38), sides=8)
    k.cylinder(0.17, 0.12, gold, at=(0, 0, 2.46), sides=8, radius_top=0.03)
    k.sphere(0.035, gold, at=(0, 0, 2.56), segments=8, rings=5)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("plaza_lamp", opts, budget=2500, keep_origin=True)


which = os.environ.get("SUNRISE_ONLY", "")
for name, fn in (
    ("plaza_clock_tower", plaza_clock_tower),
    ("plaza_paving", plaza_paving),
    ("plaza_bunting", lambda: bunting("plaza_bunting", 8.0)),
    ("plaza_bunting_long", lambda: bunting("plaza_bunting_long", 15.0)),
    ("plaza_lamp", plaza_lamp),
):
    if not which or name in which.split(","):
        fn()

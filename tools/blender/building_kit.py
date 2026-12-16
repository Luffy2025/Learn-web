"""Building parts for Model Scripts (storybook houses): the painted plaster,
stone and roof-tile pictures, flat faces that show a picture at its real
size, gable roofs, half-timbering, windows and doors. See docs/BLENDER.md.

Use it next to sunrise_kit:

    import sunrise_kit as k
    import building_kit as b
    house = b.Builder(seed)            # materials + a list of faces
    house.walls(x0, x1, y0, y1, z0, z1)
    house.gable_roof(...)
    house.done()                        # makes the faces (before k.finish)

Blender's -y is the front (the game's +z). Sizes in metres (a tile each).
"""

import math
import random

import bmesh
import bpy
from mathutils import Vector

import sunrise_kit as k

UP = Vector((0, 0, 1))


# --- the painted pictures ------------------------------------------------------------
def plaster_picture(rng, tone=(0.96, 0.92, 0.84), name="plaster"):
    c = k.Canvas(256)
    c.fill(tone)
    for _ in range(140):  # (soft, uneven plaster)
        t = rng.uniform(-0.035, 0.03)
        c.oval(rng.uniform(0, 256), rng.uniform(0, 256), rng.uniform(10, 34), rng.uniform(8, 26), (tone[0] + t, tone[1] + t, tone[2] + t), soft=14)
    return k.picture_material(name, c.image(name), cutout=False, rough=0.9)


def stone_picture(rng, name="stone_wall"):
    c = k.Canvas(256)
    c.fill((0.55, 0.52, 0.5))
    y = 0
    while y < 256 + 30:
        h = rng.uniform(26, 38)
        x = rng.uniform(-30, 0)
        while x < 256 + 30:
            w = rng.uniform(34, 58)
            g = rng.uniform(0.72, 0.88)
            c.oval(x + w / 2, y + h / 2, w / 2 - 2.5, h / 2 - 2.5, (g, g * 0.97, g * 0.93), soft=3)
            x += w
        y += h
    return k.picture_material(name, c.image(name), cutout=False, rough=0.95)


def tile_picture(rng, base=(0.84, 0.45, 0.34), name="roof_tiles"):
    """Rows of rounded tiles, each lower row lapping over the one above."""
    c = k.Canvas(256)
    c.fill(tuple(v * 0.62 for v in base))
    rows = 8
    rh = 256 / rows
    for r in range(rows + 1, -1, -1):
        y = r * rh
        off = (r % 2) * rh * 0.6
        x = -rh + off
        while x < 256 + rh:
            t = rng.uniform(-0.06, 0.05)
            c.oval(x, y, rh * 0.62, rh * 0.95, (base[0] + t, base[1] + t, base[2] + t), soft=2.2)
            c.oval(x, y + rh * 0.25, rh * 0.45, rh * 0.5, (base[0] + 0.05 + t, base[1] + 0.08 + t, base[2] + 0.06 + t), soft=10)
            x += rh * 1.2
    return k.picture_material(name, c.image(name), cutout=False, rough=0.8)


class Builder:
    """One building's materials and flat faces."""

    def __init__(self, seed, plaster=(0.96, 0.92, 0.84), tiles=(0.84, 0.45, 0.34), shutters="#8DB59A", tag=None, door=None, ridge="#A8503A"):
        """tag: a word added to the names of the materials that differ from
        house to house (plaster, roof tiles, shutters, door). The game shares
        one material per name between all the models in assets/world/sunrise/,
        so two houses with a "plaster" each would both get the first one's.
        door: the door's colour (oak if not given)."""
        self.rng = random.Random(seed)
        rng = self.rng
        sfx = "_" + tag if tag else ""
        self.plaster = plaster_picture(rng, plaster, name="plaster" + sfx)
        self.stone = stone_picture(rng)
        self.tiles = tile_picture(rng, tiles, name="roof_tiles" + sfx)
        self.oak = k.material("oak", "oak", "wood")
        self.oak_dark = k.material("oak_dark", "#7E5A3C", "wood")
        self.timber = k.material("timber", "#6B4A32", "wood")
        self.white = k.material("frame_white", "#FBF8F3", "painted")
        self.shutter = k.material("shutter" + sfx, shutters, "painted")
        self.door_wood = k.material("door" + sfx, door, "painted") if door else self.oak
        self.glass = k.material("window_glass", "#BFE0F2", "glass", rough=0.15, emit="#2A3A48", emit_strength=0.4)
        self.gold = k.material("gold", "gold", "metal")
        self.ridge = k.material("roof_ridge" + ("" if ridge == "#A8503A" else sfx), ridge, "ceramic")
        self.glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
        self.flowers = [k.material("bloom_pink", "#F49AB5", "cloth"), k.material("bloom_yellow", "#FFD66B", "cloth"), k.material("bloom_lilac", "#BFA9F0", "cloth"), k.material("leaf_box", "#5FB85A", "leaves")]
        self.faces = {}

    # --- flat faces with the pictures at their real size ---
    def face(self, points, mat, tile=0.9):
        """A flat face (points anticlockwise seen from outside), its picture every `tile` metres."""
        self.faces.setdefault(mat.name, (mat, []))[1].append(([Vector(p) for p in points], tile))

    def done(self):
        for name, (mat, items) in self.faces.items():
            bm = bmesh.new()
            uv = bm.loops.layers.uv.new("UVMap")
            for pts, tile in items:
                n = (pts[1] - pts[0]).cross(pts[2] - pts[1]).normalized()
                u = n.cross(UP)
                u = u.normalized() if u.length > 1e-6 else Vector((1, 0, 0))
                v = u.cross(n) * -1
                f = bm.faces.new([bm.verts.new(p) for p in pts])
                for loop in f.loops:
                    p = loop.vert.co
                    loop[uv].uv = (p.dot(u) / tile, p.dot(v) / tile)
            me = bpy.data.meshes.new(name)
            bm.to_mesh(me)
            bm.free()
            o = bpy.data.objects.new(name, me)
            bpy.context.scene.collection.objects.link(o)
            o.data.materials.append(mat)
        self.faces = {}

    def walls(self, x0, x1, y0, y1, z0, z1, mat=None, tile=1.2, skip=()):
        """The four walls of a box (skip: "front", "back", "left", "right")."""
        mat = mat or self.plaster
        if "front" not in skip:
            self.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], mat, tile)
        if "back" not in skip:
            self.face([(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)], mat, tile)
        if "right" not in skip:
            self.face([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], mat, tile)
        if "left" not in skip:
            self.face([(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)], mat, tile)

    def base(self, x0, x1, y0, y1, h, out=0.1):
        """A stone base, a little wider than the walls."""
        self.walls(x0 - out, x1 + out, y0 - out, y1 + out, 0, h, self.stone, 0.7)
        self.face([(x0 - out, y0 - out, h), (x1 + out, y0 - out, h), (x1 + out, y1 + out, h), (x0 - out, y1 + out, h)], self.stone, 0.7)

    def gable_roof(self, x0, x1, y0, y1, z, rise, along="x", over_end=0.3, over_eave=0.35, thick=0.14, ends=(True, True), wall=True, bargeboards=True, ridge_from=None, ridge_to=None, ridge_r=0.09):
        """A pitched roof over the box x0..x1, y0..y1 whose walls end at z.
        along: which way the ridge runs ("x" or "y"). The gable ends (under
        the roof) are walled in plaster (wall=True); ends: which gable ends
        get their overhang (False: it runs into another roof or wall).
        ridge_from, ridge_to: where the ridge's rod starts and ends (a
        dormer's: where it comes out of the bigger roof, not inside it)."""
        # (built with the ridge along x, then turned if it runs along y)
        if along == "x":
            a0, a1, b0, b1 = x0, x1, y0, y1
            P = lambda a, b, h: (a, b, h)
        else:
            a0, a1, b0, b1 = y0, y1, x0, x1
            P = lambda a, b, h: (b, a, h)
        flip = along != "x"

        def F(pts, mat, tile):
            self.face(pts[::-1] if flip else pts, mat, tile)

        mid = (b0 + b1) / 2
        half = (b1 - b0) / 2
        slope = rise / half
        A0 = a0 - (over_end if ends[0] else 0)
        A1 = a1 + (over_end if ends[1] else 0)
        zr = z + rise + 0.04
        ze = z - over_eave * slope
        for sb in (-1, 1):
            be = mid + sb * (half + over_eave)
            top = [P(A0, be, ze), P(A1, be, ze), P(A1, mid, zr), P(A0, mid, zr)]
            if sb > 0:
                top = [top[1], top[0], top[3], top[2]]
            F(top, self.tiles, 0.75)
            under = [(p[0], p[1], p[2] - thick) for p in top]
            F([under[1], under[0], under[3], under[2]], self.oak_dark, 1.0)
            edge = [P(A0, be, ze - thick), P(A1, be, ze - thick), P(A1, be, ze), P(A0, be, ze)]
            F(edge if sb < 0 else [edge[1], edge[0], edge[3], edge[2]], self.oak, 1.0)
            for ai, A in ((0, A0), (1, A1)):  # (the roof's thick edge at the gable ends)
                if not ends[ai]:
                    continue
                pts = [P(A, be, ze - thick), P(A, mid, zr - thick), P(A, mid, zr), P(A, be, ze)]
                if (ai == 1) == (sb < 0):
                    pts = pts[::-1]
                F(pts, self.oak, 1.0)
        if wall:
            for ai, A in ((0, a0), (1, a1)):
                pts = [P(A, b0, z), P(A, b1, z), P(A, mid, z + rise)]
                if ai == 0:
                    pts = [pts[1], pts[0], pts[2]]
                F(pts, self.plaster, 1.2)
        if bargeboards:
            for ai, A in ((0, A0), (1, A1)):
                if not ends[ai]:
                    continue
                for sb in (-1, 1):
                    p0 = Vector(P(A + (0.02 if ai else -0.02), mid + sb * (half + over_eave + 0.02), ze - 0.08))
                    p1 = Vector(P(A + (0.02 if ai else -0.02), mid, zr - 0.08))
                    k.tube([p0, p1], [0.07, 0.07], self.white, sides=4, flatten=0.35, up=(1, 0, 0) if along == "x" else (0, 1, 0))
        R0 = A0 if ridge_from is None else ridge_from
        R1 = A1 if ridge_to is None else ridge_to
        L = R1 - R0
        k.cylinder(ridge_r, L + 0.06, self.ridge, at=P((R0 + R1) / 2, mid, zr + 0.02 - (0.09 - ridge_r)), rot=(0, math.pi / 2, 0) if along == "x" else (math.pi / 2, 0, 0), sides=10)
        return zr

    # --- timber ---
    def beam(self, p0, p1, size=0.1, mat=None):
        """A straight timber from p0 to p1 (square, size thick)."""
        mat = mat or self.timber
        p0, p1 = Vector(p0), Vector(p1)
        d = p1 - p0
        o = k.box((size, size, d.length), mat, at=tuple((p0 + p1) / 2), bevel=0.012, segments=1)
        o.rotation_mode = "QUATERNION"
        o.rotation_quaternion = d.normalized().to_track_quat("Z", "Y")
        return o

    def timber_wall(self, x0, x1, y, z0, z1, posts=4, braces=(), out=-1, size=0.09, mat=None, skip_posts=()):
        """Half-timbering on a front or back wall (y; out: -1 front, +1 back):
        a sill and a top beam, upright posts, and X or / braces in the panels listed."""
        yy = y + out * 0.03
        self.beam((x0, yy, z0 + size / 2), (x1, yy, z0 + size / 2), size, mat)
        self.beam((x0, yy, z1 - size / 2), (x1, yy, z1 - size / 2), size, mat)
        xs = [x0 + (x1 - x0) * i / posts for i in range(posts + 1)]
        for i, x in enumerate(xs):
            if i not in skip_posts:
                self.beam((x, yy, z0), (x, yy, z1), size, mat)
        for i, kind in braces:
            a, b = xs[i], xs[i + 1]
            if kind in ("/", "x"):
                self.beam((a, yy, z0 + size), (b, yy, z1 - size), size * 0.85, mat)
            if kind in ("\\", "x"):
                self.beam((a, yy, z1 - size), (b, yy, z0 + size), size * 0.85, mat)

    def side_timber(self, x, y0, y1, z0, z1, posts=3, out=1, size=0.09, mat=None):
        """Half-timbering on a side wall (x; out: +1 right, -1 left): posts and the top and bottom beams."""
        xx = x + out * 0.03
        self.beam((xx, y0, z0 + size / 2), (xx, y1, z0 + size / 2), size, mat)
        self.beam((xx, y0, z1 - size / 2), (xx, y1, z1 - size / 2), size, mat)
        for i in range(posts + 1):
            yv = y0 + (y1 - y0) * i / posts
            self.beam((xx, yv, z0), (xx, yv, z1), size, mat)

    # --- windows and doors ---
    def window(self, cx, cy, cz, facing, w=0.66, h=0.7, shutters=True, box=True, arch=False):
        """A window on a wall. facing: (dx, dy) the way out of the wall."""
        rng = self.rng
        ox, oy = facing
        across = Vector((-oy, ox, 0))
        out = Vector((ox, oy, 0))
        base = Vector((cx, cy, cz))

        def put(size, along, outward, up, mat, bevel=0.0):
            s = (abs(across.x) * size[0] + abs(out.x) * size[1], abs(across.y) * size[0] + abs(out.y) * size[1], size[2])
            return k.box(s, mat, at=tuple(base + across * along + out * outward + Vector((0, 0, up))), bevel=bevel, segments=1)

        put((w, 0.08, h), 0, 0.03, 0, self.white, 0.015)
        put((w - 0.12, 0.09, h - 0.12), 0, 0.04, 0, self.glass)
        put((0.035, 0.1, h - 0.12), 0, 0.05, 0, self.white)
        put((w - 0.12, 0.1, 0.035), 0, 0.05, 0.03, self.white)
        if arch:  # (a round top over it)
            rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
            k.cylinder(w / 2, 0.08, self.white, at=tuple(base + out * 0.03 + Vector((0, 0, h / 2))), rot=rot, sides=16)
            k.cylinder(w / 2 - 0.06, 0.09, self.glass, at=tuple(base + out * 0.04 + Vector((0, 0, h / 2))), rot=rot, sides=16)
        if shutters:
            for side in (-1, 1):
                put((w * 0.4, 0.05, h - 0.04), side * (w * 0.5 + w * 0.2), 0.04, 0, self.shutter, 0.012)
                for z in (-h * 0.26, 0.0, h * 0.26):
                    put((w * 0.3, 0.06, 0.018), side * (w * 0.5 + w * 0.2), 0.05, z, self.white)
        if box:
            put((w + 0.06, 0.2, 0.14), 0, 0.1, -h / 2 - 0.07, self.oak, 0.02)
            n = max(4, int(w / 0.095))
            for i in range(n):
                p = base + across * (-w / 2 + 0.06 + i * (w - 0.12) / (n - 1)) + out * 0.12 + Vector((0, 0, -h / 2 + 0.03 + rng.uniform(0, 0.03)))
                k.sphere(0.055, self.flowers[3] if i % 2 else self.flowers[(i // 2) % 3], at=tuple(p), segments=8, rings=6, squash=0.85)

    def round_window(self, cx, cy, cz, facing, r=0.22):
        ox, oy = facing
        rot = (math.pi / 2, 0, math.atan2(oy, ox) + math.pi / 2)
        out = Vector((ox, oy, 0))
        base = Vector((cx, cy, cz))
        k.cylinder(r + 0.05, 0.06, self.white, at=tuple(base + out * 0.03), rot=rot, sides=18)
        k.cylinder(r, 0.07, self.glass, at=tuple(base + out * 0.04), rot=rot, sides=18)
        k.box((0.03, 0.03, r * 2) if abs(ox) > 0.5 else (0.03, 0.03, r * 2), self.white, at=tuple(base + out * 0.08), segments=1)

    def door(self, cx, y, z, w=0.8, h=1.3, lantern=True, lantern_side=1):
        """A round-topped oak door on a front wall (y, facing -y), with a lantern
        beside it (lantern_side: 1 on its right, -1 on its left)."""
        FY = y
        k.box((w + 0.14, 0.08, h + 0.06), self.white, at=(cx, FY - 0.02, z + (h + 0.06) / 2), bevel=0.02, segments=1)
        k.cylinder((w + 0.14) / 2, 0.08, self.white, at=(cx, FY - 0.02, z + h + 0.06), rot=(math.pi / 2, 0, 0), sides=24)
        k.box((w, 0.06, h), self.door_wood, at=(cx, FY - 0.05, z + h / 2), bevel=0.012, segments=1)
        k.cylinder(w / 2, 0.06, self.door_wood, at=(cx, FY - 0.05, z + h), rot=(math.pi / 2, 0, 0), sides=24)
        for n in (-1, 0, 1):
            k.box((0.012, 0.01, h * 0.95), self.oak_dark, at=(cx + n * w * 0.25, FY - 0.085, z + h * 0.5), segments=1)
        for zz in (z + h * 0.25, z + h * 0.75):  # (iron hinges)
            k.box((w * 0.6, 0.012, 0.05), k.material("iron", "#4A4540", "metal", rough=0.6, metal=0.4), at=(cx - w * 0.15, FY - 0.09, zz), segments=1)
        k.sphere(0.04, self.gold, at=(cx + w * 0.33, FY - 0.1, z + h * 0.55), segments=10, rings=6)
        if lantern:
            LX = cx + lantern_side * (w / 2 + 0.3)
            LZ = z + h + 0.1
            k.box((0.17, 0.17, 0.04), self.gold, at=(LX, FY - 0.16, LZ - 0.18), bevel=0.01, segments=1)
            k.box((0.13, 0.13, 0.2), self.glow, at=(LX, FY - 0.16, LZ - 0.06))
            k.cylinder(0.12, 0.08, self.gold, at=(LX, FY - 0.16, LZ + 0.08), sides=4, radius_top=0.0, rot=(0, 0, math.pi / 4))
            k.box((0.03, 0.14, 0.03), self.gold, at=(LX, FY - 0.08, LZ), segments=1)

    # --- dormers, towers ---
    def front_dormer(self, cx, w, y0, y1, z, rise, top, d_rise=0.45, window=True):
        """A dormer on the front slope of a roof whose ridge runs along x
        (eaves at y0, walls ending at z, `rise` up to its ridge). cx, w:
        where and how wide; top: the height of the dormer's own walls."""
        slope = rise / ((y1 - y0) / 2)
        yf = y0 + 0.45                         # (its front, a little up the slope)
        zf = z + (yf - y0) * slope - 0.05      # (where its front meets the roof)
        zr = top + d_rise + 0.04
        y_out = y0 + (zr - z) / slope          # (where its ridge goes into the roof)
        yb = y_out + 0.4
        self.walls(cx - w / 2, cx + w / 2, yf, yb, zf - 0.5, top, skip=("back",))
        self.gable_roof(cx - w / 2, cx + w / 2, yf, yb, top, d_rise, along="y", over_end=0.12, over_eave=0.12, thick=0.08, ends=(True, False), ridge_to=y_out - 0.25, ridge_r=0.05)
        if window:
            self.window(cx, yf, (zf + top) / 2 + 0.05, (0, -1), w=min(0.5, w - 0.3), h=0.55, box=False, shutters=False)

    def _outward(self, pts, centre, mat, tile):
        """A face whose corners may be in either order: turned to face away from `centre`."""
        p = [Vector(q) for q in pts]
        n = (p[1] - p[0]).cross(p[2] - p[1])
        mid = sum(p, Vector()) / len(p)
        if n.dot(mid - Vector(centre)) < 0:
            p = p[::-1]
        self.face(p, mat, tile)

    def tower(self, cx, cy, r, z0, z1, sides=12, mat=None, tile=0.8):
        """A round (many-sided) tower's walls; one flat side faces the front (-y)."""
        mat = mat or self.stone
        ring = [Vector((cx + r * math.cos(a), cy + r * math.sin(a), 0)) for a in (-math.pi / 2 + math.pi / sides + 2 * math.pi * i / sides for i in range(sides))]
        for i in range(sides):
            a, b = ring[i], ring[(i + 1) % sides]
            self._outward([(a.x, a.y, z0), (b.x, b.y, z0), (b.x, b.y, z1), (a.x, a.y, z1)], (cx, cy, (z0 + z1) / 2), mat, tile)
        return r * math.cos(math.pi / sides)  # (how far out the flat sides are)

    def cone_roof(self, cx, cy, r, z, rise, sides=12, over=0.3, finial=True):
        """A pointed roof over a tower: tiles, its underside dark wood, a finial on top."""
        R = r + over
        slope = rise / r
        ze = z - over * slope
        apex = (cx, cy, z + rise)
        ring = [(cx + R * math.cos(a), cy + R * math.sin(a), ze) for a in (-math.pi / 2 + math.pi / sides + 2 * math.pi * i / sides for i in range(sides))]
        for i in range(sides):
            a, b = ring[i], ring[(i + 1) % sides]
            self._outward([a, b, apex], (cx, cy, ze - 5), self.tiles, 0.75)
            under = [(p[0], p[1], p[2] - 0.12) for p in (a, b, apex)]
            self._outward(under, (cx, cy, ze + 50), self.oak_dark, 1.0)
        if finial:
            k.cylinder(0.035, 0.5, self.gold, at=(cx, cy, z + rise + 0.2), sides=6)
            k.sphere(0.08, self.gold, at=(cx, cy, z + rise + 0.3), segments=10, rings=6)

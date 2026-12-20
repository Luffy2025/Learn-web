"""Castle Kingdom's castle (the Explore world, docs/design/EXPLORE_WORLD_PRD.md,
stage 5). A Model Script: see docs/BLENDER.md. Makes:

  castle   the castle on its plateau, the picture's: a cream palace (the keep,
           18 x 16 m, its walls 20 m, a purple roof to 26 m) with two turrets at
           its front corners and a spire to 37 m (its flag to 39.7 m); four round stone towers at the
           corners (8 m across, 32 m, purple cone roofs to 38 m with gold tops and
           flags); stone walls 10 m high with battlements round a 44 x 36 m
           yard; an open gate 9 m wide and 6 m high at the front, its doors
           swung in; purple banners with a gold sun on the palace.
           docs/SIZES.md: a castle is 20-40 m. kit.castle in the game
           (js/world/kits.js): where you can't walk and its far-off stand-in
           come from the code piece there (kit.block_castle's), the same
           footprint.

Blender's -y is the front (the game's +z). Sizes in metres.

Build it:  tools\\blender\\make-model.ps1 castle
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()

# (the block-out's numbers, js/world/kits.js kit.block_castle: in Blender, y = -(the game's z))
TX, TY, TR, TH = 22.0, 18.0, 4.0, 32.0  # (the corner towers: where, how wide, how tall)
WALL_H, WALL_T = 10.0, 1.6  # (the curtain walls)
GATE_W, GATE_H = 9.0, 6.0  # (the gate in the front wall)
KX, KY0, KY1, KH = 9.0, -2.0, 14.0, 20.0  # (the palace: x ±9, y -2 to 14, its walls 20 m)


def merlons(house, x0, y0, x1, y1, z, step=2.0):
    """Battlements along a wall's top from (x0, y0) to (x1, y1): a block every `step` m."""
    length = math.hypot(x1 - x0, y1 - y0)
    n = int(length // step)
    along = ((x1 - x0) / length, (y1 - y0) / length)
    turn = math.atan2(along[1], along[0])
    for i in range(n):
        t = (i + 0.5) * step
        k.box((1.0, WALL_T, 1.1), house.stone_block, at=(x0 + along[0] * t, y0 + along[1] * t, z + 0.55), rot=(0, 0, turn))


def wall(house, x0, x1, y0, y1, z0, z1):
    """A stone wall: four faces with the stone picture, and its top."""
    house.walls(x0, x1, y0, y1, z0, z1, mat=house.stone, tile=1.4)
    house.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], house.stone, 1.4)


def flag(house, x, y, z):
    """A little purple flag on a tower's gold top."""
    k.cylinder(0.04, 1.6, house.gold, at=(x, y, z + 0.8), sides=6)
    k.box((1.1, 0.05, 0.65), house.banner, at=(x + 0.58, y, z + 1.25))


def banner(house, x, y, z, length=4.0):
    """A purple banner with a gold sun hanging on the palace's front (facing -y)."""
    k.box((1.3, 0.08, length), house.banner, at=(x, y - 0.05, z - length / 2))
    k.cylinder(0.32, 0.04, house.gold, at=(x, y - 0.1, z - length * 0.4), rot=(math.pi / 2, 0, 0), sides=16)
    k.box((1.5, 0.12, 0.12), house.gold, at=(x, y - 0.06, z + 0.05))


def castle():
    k.empty_scene()
    house = b.Builder(301, plaster=(0.97, 0.95, 0.90), tiles=(0.45, 0.34, 0.66), tag="castle", ridge="#5E4A8A")
    house.banner = k.material("banner_purple", "#7B5BB5", "cloth")
    house.stone_block = k.material("castle_stone", "#D9D3C7", "stone")

    # ----- the curtain walls, with battlements, and the gate -----
    wall(house, -TX, TX, TY - WALL_T / 2, TY + WALL_T / 2, 0, WALL_H)  # (the back)
    wall(house, -TX - WALL_T / 2, -TX + WALL_T / 2, -TY, TY, 0, WALL_H)  # (the left)
    wall(house, TX - WALL_T / 2, TX + WALL_T / 2, -TY, TY, 0, WALL_H)  # (the right)
    g = GATE_W / 2
    wall(house, -TX, -g, -TY - WALL_T / 2, -TY + WALL_T / 2, 0, WALL_H)  # (the front, either side of the gate)
    wall(house, g, TX, -TY - WALL_T / 2, -TY + WALL_T / 2, 0, WALL_H)
    wall(house, -g, g, -TY - WALL_T / 2, -TY + WALL_T / 2, GATE_H, WALL_H)  # (over the gate)
    for x0, y0, x1, y1 in ((-TX, TY, TX, TY), (-TX, -TY, -TX, TY), (TX, -TY, TX, TY), (-TX, -TY, -g, -TY), (g, -TY, TX, -TY)):
        merlons(house, x0, y0, x1, y1, WALL_H)
    # (the gate: a white arch round it, its two doors swung in, a stone sill)
    k.lathe([(g - 0.05, 0), (g + 0.5, 0), (g + 0.5, 0.5), (g - 0.05, 0.5)], house.white, at=(0, -TY - WALL_T / 2 - 0.05, GATE_H - g * 0.35), sides=24, arc=(0, 180), rot=(math.pi / 2, 0, 0))
    for side in (-1, 1):
        k.box((0.6, WALL_T + 0.2, GATE_H), house.white, at=(side * (g + 0.2), -TY, GATE_H / 2))
        k.box((g - 0.2, 0.25, GATE_H - 0.6), house.oak_dark, at=(side * (g - 0.3), -TY + WALL_T / 2 + (g - 0.2) / 2, (GATE_H - 0.6) / 2), rot=(0, 0, side * math.pi / 2))
    k.box((GATE_W, WALL_T + 0.6, 0.15), house.stone_block, at=(0, -TY, 0.075))

    # ----- the four corner towers: round, stone, purple cone roofs, flags -----
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = sx * TX, sy * TY
            house.tower(cx, cy, TR, 0, TH, sides=16, tile=1.3)
            k.cylinder(TR + 0.35, 0.6, house.stone_block, at=(cx, cy, TH - 0.3), sides=16)  # (a band under the roof)
            for z in (13.0, 22.0):  # (slit windows, facing out)
                house.window(cx + sx * TR * 0.98 * 0.7071, cy + sy * TR * 0.98 * 0.7071, z, (sx, 0) if abs(sx) else (0, sy), w=0.55, h=1.5, shutters=False, box=False, arch=True)
            house.cone_roof(cx, cy, TR + 0.3, TH, 6.0, sides=16, over=0.5)
            flag(house, cx, cy, TH + 6.4)

    # ----- the palace: cream plaster on a stone foot, a purple roof, rows of tall windows, a grand door -----
    house.base(-KX, KX, KY0, KY1, 1.5, out=0.2)
    house.walls(-KX, KX, KY0, KY1, 1.5, KH)
    for z in (7.0, 12.0, 16.5):
        for x in (-6.0, -2.2, 2.2, 6.0):
            if z == 7.0 and abs(x) < 3:
                continue  # (the door's there)
            house.window(x, KY0, z, (0, -1), w=1.3, h=2.4 if z < 16 else 1.8, shutters=False, box=False, arch=True)
        for y in (2.0, 9.0):
            for sx in (-1, 1):
                house.window(sx * KX, y, z, (sx, 0), w=1.3, h=2.2, shutters=False, box=False, arch=True)
    house.door(0, KY0, 1.5, w=3.0, h=4.6, lantern=False)
    k.box((2 * KX + 0.5, KY1 - KY0 + 0.5, 0.5), house.stone_block, at=(0, (KY0 + KY1) / 2, KH + 0.25))  # (the cornice)
    house.gable_roof(-KX - 0.2, KX + 0.2, KY0 - 0.2, KY1 + 0.2, KH + 0.5, 5.5, along="x")
    for x in (-4.1, 4.1):
        banner(house, x, KY0, KH - 1.0, 5.0)
    # (two turrets at its front corners, out of the walls from 13 m)
    for sx in (-1, 1):
        cx, cy = sx * KX, KY0
        k.cylinder(2.3, 1.2, house.stone_block, at=(cx, cy, 13.0 - 0.6), sides=12, radius_top=2.4)  # (its corbel)
        house.tower(cx, cy, 2.2, 13.0, 25.0, sides=12, mat=house.plaster, tile=1.1)
        house.window(cx, cy - 2.1, 20.0, (0, -1), w=0.7, h=1.4, shutters=False, box=False, arch=True)
        house.cone_roof(cx, cy, 2.3, 25.0, 6.0, sides=12, over=0.35)
        flag(house, cx, cy, 31.4)
    # (the spire: a tall round tower out of the roof's middle)
    house.tower(0, 6.0, 3.0, KH, 29.5, sides=12, mat=house.plaster, tile=1.1)
    k.cylinder(3.35, 0.6, house.stone_block, at=(0, 6.0, 29.8), sides=12)
    house.window(0, 6.0 - 2.9, 26.0, (0, -1), w=0.9, h=1.8, shutters=False, box=False, arch=True)
    house.cone_roof(0, 6.0, 3.2, 30.1, 6.8, sides=12, over=0.4)
    flag(house, 0, 6.0, 37.1)

    house.done()
    k.collide_none()  # (its walls and keep: written with it in render/kits.js (kit.castle), by hand; its base platform you walk on)
    k.finish("castle", opts, budget=25000, keep_origin=True)


castle()

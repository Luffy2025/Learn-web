"""The Forest's tree house and fairy mushrooms (the Explore world,
docs/design/EXPLORE_WORLD_PRD.md, stage 5), like the picture. A Model Script:
see docs/BLENDER.md. Makes:

  treehouse               built round the giant tree's trunk (nature.tree@ancient,
                          about 13 m): a round wooden deck 9 m across, 5.5 m up,
                          a hole in its middle for the trunk (2.6 m across); a
                          railing; braces down to the trunk; a plank hut on the
                          deck with a round window, a door and a purple roof, a
                          flag; lanterns hanging under the rail; a ladder to the
                          ground. kit.treehouse (kit.block_treehouse's place).
  fairy_mushrooms_red     a cluster of three big storybook mushrooms, up to 1.8 m:
  fairy_mushrooms_purple  cream stalks, round caps with pale spots
                          (docs/SIZES.md: fairy mushrooms 0.8-2 m).

Blender's -y is the front (the game's +z). Sizes in metres.

Build them:  tools\\blender\\make-model.ps1 treehouse
"""

import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402
import building_kit as b  # noqa: E402

opts = k.args()

DECK_Z, DECK_R, HOLE_R = 5.5, 4.5, 1.3


def treehouse():
    k.empty_scene()
    house = b.Builder(501, plaster=(0.72, 0.55, 0.38), tiles=(0.45, 0.34, 0.66), tag="treehouse", ridge="#5E4A8A")  # (its own tag: the game shares materials by name)
    wood = k.material("oak", "oak", "wood")
    dark = k.material("oak_dark", "#7E5A3C", "wood")
    banner = k.material("banner_purple", "#7B5BB5", "cloth")
    glow = k.material("glow", "#FFF1D0", "glass", emit="#FFB347", emit_strength=1.0, alpha=0.9)
    # the deck: a wooden ring round the trunk, its rim
    k.lathe([(DECK_R, DECK_Z), (HOLE_R, DECK_Z), (HOLE_R, DECK_Z - 0.25), (DECK_R, DECK_Z - 0.25), (DECK_R, DECK_Z)], wood, sides=24)
    k.torus(DECK_R, 0.08, dark, at=(0, 0, DECK_Z - 0.12), sides=24, ring_sides=4)
    # braces from the trunk down under the deck
    for i in range(6):
        a = i / 6 * 2 * math.pi
        mid = ((HOLE_R + DECK_R) / 2 * 0.8, DECK_Z - 1.2)
        x, y = math.cos(a) * mid[0], math.sin(a) * mid[0]
        k.box((0.18, 0.18, 3.0), dark, at=(x, y, mid[1]), rot=(0, 0.75, a), segments=1)
    # the railing: posts round the edge, two rails; a gap where the ladder comes up (at -x)
    n = 22
    for i in range(n):
        a = i / n * 2 * math.pi
        if abs(math.cos(a) + 1) < 0.06:
            continue
        k.box((0.1, 0.1, 1.0), wood, at=(math.cos(a) * (DECK_R - 0.15), math.sin(a) * (DECK_R - 0.15), DECK_Z + 0.5), segments=1)
    for z in (DECK_Z + 0.5, DECK_Z + 0.95):
        k.lathe([(DECK_R - 0.1, z - 0.04), (DECK_R - 0.1, z + 0.04), (DECK_R - 0.2, z + 0.04), (DECK_R - 0.2, z - 0.04)], wood, sides=24, arc=(195, 525))
    # lanterns hanging under the rail
    for i in range(6):
        a = (i + 0.5) / 6 * 2 * math.pi
        x, y = math.cos(a) * (DECK_R - 0.15), math.sin(a) * (DECK_R - 0.15)
        k.cylinder(0.01, 0.5, dark, at=(x, y, DECK_Z - 0.5), sides=4)
        k.sphere(0.16, glow, at=(x, y, DECK_Z - 0.85), segments=10, rings=6)
        k.cylinder(0.12, 0.06, house.gold, at=(x, y, DECK_Z - 0.68), sides=8)
    # the hut on the deck, at +x (the trunk goes up beside it): plank walls, a door to the deck, a round window, a purple roof
    hx0, hx1, hy0, hy1 = 1.5, 4.0, -1.3, 1.3
    house.walls(hx0, hx1, hy0, hy1, DECK_Z, DECK_Z + 2.3, mat=house.plaster, tile=1.0)
    for x in (hx0 + 0.6, hx0 + 1.3, hx0 + 2.0):  # (planks' edges)
        k.box((0.05, 0.03, 2.3), dark, at=(x, hy0 - 0.02, DECK_Z + 1.15), segments=1)
    house.door(hx0 + 1.25, hy0, DECK_Z, w=0.85, h=1.85, lantern=True, lantern_side=1)
    house.round_window(hx1, 0, DECK_Z + 1.4, (1, 0), r=0.32)
    house.gable_roof(hx0, hx1, hy0, hy1, DECK_Z + 2.3, 1.3, along="y", over_end=0.25, over_eave=0.3)
    k.cylinder(0.03, 1.2, house.gold, at=(hx1 - 0.3, 0, DECK_Z + 3.9), sides=6)
    k.box((0.7, 0.04, 0.4), banner, at=(hx1 + 0.06, 0, DECK_Z + 4.25))
    # the ladder, at -x: two rails, rungs every 30 cm
    lx = -DECK_R - 0.25
    for y in (-0.3, 0.3):
        k.box((0.08, 0.08, DECK_Z + 1.0), dark, at=(lx, y, (DECK_Z + 1.0) / 2), rot=(0, 0.06, 0), segments=1)
    for i in range(int(DECK_Z / 0.3)):
        z = 0.3 + i * 0.3
        k.box((0.06, 0.6, 0.06), wood, at=(lx + z * 0.06 - 0.17, 0, z), segments=1)
    house.done()
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish("treehouse", opts, budget=9000, keep_origin=True)


def mushrooms(name, cap_hex, seed):
    k.empty_scene()
    rng = random.Random(seed)
    stalk = k.material("mushroom_stalk", "#F3E9D6", "painted", rough=0.8)
    cap = k.material(name + "_cap", cap_hex, "painted", rough=0.6)
    spot = k.material("mushroom_spot", "#FFF8EC", "painted", rough=0.7)
    for x, y, h in ((0.0, 0.0, 1.55), (0.9, 0.4, 1.0), (-0.6, 0.7, 0.75)):  # (its cap on top: 2 m at most, docs/SIZES.md)
        r = h * 0.42
        k.cylinder(r * 0.33, h, stalk, at=(x, y, h / 2), sides=10, radius_top=r * 0.26)
        k.sphere(r, cap, at=(x, y, h), segments=14, rings=8, squash=0.55)
        k.cylinder(r * 0.98, 0.04, stalk, at=(x, y, h - r * 0.12), sides=14)
        for i in range(7):  # (pale spots on the cap)
            a = rng.uniform(0, 2 * math.pi)
            t = rng.uniform(0.25, 0.8)
            k.sphere(r * 0.12, spot, at=(x + math.cos(a) * r * t, y + math.sin(a) * r * t, h + r * 0.55 * math.sqrt(max(0.05, 1 - t * t)) - 0.01), segments=6, rings=4, squash=0.4)
    k.collide_parts()  # (its collision, built in: docs/COLLISION.md)
    k.finish(name, opts, budget=3000, keep_origin=True)


treehouse()
mushrooms("fairy_mushrooms_red", "#E0604E", 7)
mushrooms("fairy_mushrooms_purple", "#9A72CF", 8)

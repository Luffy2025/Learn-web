"""Mid-Autumn's things for Build (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7g"): the yearly rabbit lantern
(step 10's keepsake: the jade rabbit, the moon's rabbit, a new colour each year, twelve round) and the moon lantern post
(the stall's, once). A Model Script: see docs/BLENDER.md. In the year's-animal lanterns' style (zodiac_lanterns.py):
paper glowing softly (its material only, never a light), gold trim, in proportion to the avatar (about 1.6 m: SIZES.md),
a prop's budget (ASSET_GUIDELINES.md: at most 3,000 triangles; stage 7h: one material of two tiny pictures,
`k.painted_bands`, a family's colours as painted bands and the paper's glow, one draw), collision built in.

References first:

  event_rabbit_<colour>  About 1 m: the jade rabbit sitting up, tall ears, a round tail, its paper in the year's colour
                         with cream inside its ears and on its chest, gold ribs, sitting on a round gold-rimmed cloud
                         base, a pale full moon ring behind its head (not the zodiac rabbit: the moon behind it, the
                         round cloud base, the year's colour).
  event_moon_post        About 1.9 m: a dark wooden post on a stone foot, a crossbar, a round glowing pale-gold moon
                         lantern hanging from each end with gold caps and tassels (not the red lantern post: pale round
                         moons, a silver-grey crossbar).

Build them:  tools\\blender\\make-model.ps1 mid_autumn_things   (MA_ONLY=jade,post for a few)
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
ONLY = [x for x in os.environ.get("MA_ONLY", "").split(",") if x]

# (the twelve colours, round again: 2027 jade; the model's RABBIT_COLOURS, the same order)
COLOURS = [("jade", "#2A8A5A", "#5CC890"), ("silver", "#8C94A8", "#C4CAD8"), ("gold", "#E0AC34", "#FFD870"),
           ("rose", "#E06890", "#FF9CBC"), ("sky", "#4A9CE0", "#90CCFF"), ("violet", "#7A52C8", "#B490F0"),
           ("coral", "#EA6A4A", "#FF9C80"), ("teal", "#18848E", "#50C0C8"), ("amber", "#D87A1C", "#FFAE58"),
           ("indigo", "#36429C", "#7080D8"), ("ruby", "#B82034", "#F05060"), ("lilac", "#B48CDC", "#DCC4F6")]


def ell(r, m, at, sc=(1, 1, 1), seg=11, rings=7, rot=(0, 0, 0)):
    return k.sphere(r, m, at=at, segments=seg, rings=rings, scale=sc, rot=rot)


def rabbit_family():
    """Stage 7h: every rabbit lantern's material (the twelve colours, cream, gold, dark), so each model's painted bands
    are the same picture: one material, `ma_rabbit_lantern_paint`, shared by all of them and the mortar rabbit."""
    for c, b, g in COLOURS:
        k.material("ma_rabbit_" + c, b, "cloth", rough=0.8, emit=g, emit_strength=0.28)
    k.material("ma_cream_paper", "#F6E8C8", "cloth", rough=0.8, emit="#FFE6B0", emit_strength=0.4)
    k.material("ma_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    k.material("ma_dark", "#3A2418", "painted", rough=0.6)


def rabbit_bands():
    k.painted_bands("ma_rabbit_lantern_paint", ["ma_rabbit_" + c for c, _b, _g in COLOURS] + ["ma_cream_paper", "ma_gold", "ma_dark"])


def rabbit(name, base_hex, glow_hex):
    k.empty_scene()
    rabbit_family()
    paper = k.material("ma_rabbit_" + name, base_hex, "cloth", rough=0.8, emit=glow_hex, emit_strength=0.28)
    cream = k.material("ma_cream_paper", "#F6E8C8", "cloth", rough=0.8, emit="#FFE6B0", emit_strength=0.4)
    gold = k.material("ma_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    moon = cream  # (the moon ring in the cream paper: four materials)
    # (the round cloud base: three soft gold-rimmed puffs)
    k.cylinder(0.34, 0.08, cream, at=(0, 0, 0.04), sides=20)
    k.torus(0.34, 0.018, gold, at=(0, 0, 0.08), sides=20, ring_sides=5)
    for a in (0.0, 2.1, 4.2):
        ell(0.12, cream, (0.22 * math.cos(a), 0.22 * math.sin(a), 0.1), sc=(1.2, 1.2, 0.55), seg=10, rings=5)
    # (the rabbit sitting up, facing you (-y), its head turned a little)
    cz = 0.38
    ell(0.22, paper, (0.0, 0.04, cz), sc=(1.0, 0.95, 1.15))
    ell(0.14, cream, (0.0, -0.1, cz - 0.02), sc=(0.85, 0.5, 1.05), seg=10, rings=6)  # (its chest)
    k.torus(0.2, 0.01, gold, at=(0.0, 0.04, cz + 0.02), rot=(0, 0, 0), sides=14, ring_sides=4)  # (a gold rib)
    ell(0.07, cream, (0.0, 0.25, cz - 0.08), seg=8, rings=5)  # (its round tail)
    for sx in (-1, 1):
        ell(0.075, paper, (sx * 0.12, -0.02, 0.17), sc=(0.8, 1.5, 0.6), seg=8, rings=5)  # (its feet)
        ell(0.045, cream, (sx * 0.08, -0.16, 0.26), sc=(1.0, 1.1, 0.8), seg=8, rings=5)  # (its paws)
    hz = 0.7
    ell(0.15, paper, (0.0, -0.02, hz), sc=(1.05, 0.95, 0.95))
    ell(0.06, cream, (0.0, -0.13, hz - 0.04), sc=(1.1, 0.8, 0.8), seg=8, rings=5)  # (its muzzle)
    dark = k.material("ma_dark", "#3A2418", "painted", rough=0.6)
    ell(0.016, dark, (0.0, -0.19, hz - 0.02), seg=6, rings=4)
    for sx in (-1, 1):
        ell(0.02, dark, (sx * 0.06, -0.13, hz + 0.04), seg=6, rings=4)
        ell(0.055, paper, (sx * 0.07, 0.0, hz + 0.25), sc=(0.6, 0.55, 2.6), seg=10, rings=6, rot=(0, sx * 0.18, 0))
        ell(0.035, cream, (sx * 0.07, -0.03, hz + 0.25), sc=(0.55, 0.45, 2.5), seg=8, rings=5, rot=(0, sx * 0.18, 0))
    # (the pale full moon ring behind its head)
    k.torus(0.26, 0.03, moon, at=(0.0, 0.16, hz + 0.08), rot=(math.pi / 2, 0, 0), sides=24, ring_sides=6)
    k.cylinder(0.012, 0.44, gold, at=(0.0, 0.16, 0.3), sides=6)  # (the moon's post, from the base up to the ring)
    rabbit_bands()
    k.collide_parts(low=0.1, high=1.5, margin=0.03)
    k.finish("event_rabbit_" + name, opts, budget=3000)


def moon_post():
    k.empty_scene()
    stone = k.material("farm_stone", "#B4AA9A", "stone", rough=0.9)
    wood = k.material("ma_post_wood", "#4A3428", "painted", rough=0.75)
    silver = k.material("ma_silver", "#B8BCC8", "metal", rough=0.45, metal=0.3)
    moonp = k.material("ma_moon_glow", "#F4E6B0", "cloth", emit="#FFF0C0", emit_strength=0.8)
    k.box((0.34, 0.34, 0.14), stone, at=(0, 0, 0.07), bevel=0.02, segments=1)
    k.box((0.1, 0.1, 1.76), wood, at=(0, 0, 1.0), bevel=0.012, segments=1)
    k.box((0.9, 0.08, 0.08), silver, at=(0, 0, 1.78), bevel=0.01, segments=1)
    k.sphere(0.06, moonp, at=(0, 0, 1.92), segments=10, rings=6)
    for sx in (-1, 1):
        x = sx * 0.38
        k.cylinder(0.006, 0.12, silver, at=(x, 0, 1.68), sides=6)
        k.cylinder(0.06, 0.025, silver, at=(x, 0, 1.6), sides=12)
        k.sphere(0.15, moonp, at=(x, 0, 1.44), segments=16, rings=10)
        k.cylinder(0.06, 0.025, silver, at=(x, 0, 1.28), sides=12)
        k.cylinder(0.012, 0.14, silver, at=(x, 0, 1.19), sides=6)
    k.painted_bands("ma_post_paint", ["farm_stone", "ma_post_wood", "ma_silver", "ma_moon_glow"])  # (stage 7h)
    k.collide_cylinder(0.18, 1.95)
    k.finish("event_moon_post", opts, budget=3000)


def mortar_rabbit():
    """Stage 7g3, the premium side's step 10: the jade rabbit with its mortar (about 0.8 m): the moon's rabbit standing
    up, pounding the elixir in a gold mortar with a long pestle held in its paws, on a pale cloud base with a thin moon
    ring behind. Jade paper, cream inside its ears and on its chest, gold mortar and pestle."""
    k.empty_scene()
    rabbit_family()
    jade = k.material("ma_rabbit_jade", "#2A8A5A", "cloth", rough=0.8, emit="#5CC890", emit_strength=0.28)
    cream = k.material("ma_cream_paper", "#F6E8C8", "cloth", rough=0.8, emit="#FFE6B0", emit_strength=0.4)
    gold = k.material("ma_gold", "#D8A830", "metal", rough=0.5, metal=0.25)
    dark = k.material("ma_dark", "#3A2418", "painted", rough=0.6)
    k.cylinder(0.34, 0.08, cream, at=(0, 0, 0.04), sides=20)
    k.torus(0.34, 0.018, gold, at=(0, 0, 0.08), sides=20, ring_sides=5)
    for a in (0.0, 2.1, 4.2):
        ell(0.12, cream, (0.22 * math.cos(a), 0.22 * math.sin(a), 0.1), sc=(1.2, 1.2, 0.55), seg=10, rings=5)
    # (the mortar, in front of it)
    k.cylinder(0.09, 0.14, gold, at=(0.0, -0.17, 0.15), sides=14, radius_top=0.11)
    k.cylinder(0.08, 0.02, dark, at=(0.0, -0.17, 0.215), sides=14)
    # (the rabbit standing up behind it)
    ell(0.15, jade, (0.0, 0.05, 0.32), sc=(0.95, 0.85, 1.25))
    ell(0.09, cream, (0.0, -0.05, 0.32), sc=(0.85, 0.5, 1.1), seg=10, rings=6)
    for sx in (-1, 1):
        ell(0.06, jade, (sx * 0.08, 0.02, 0.12), sc=(0.8, 1.5, 0.6), seg=8, rings=5)  # (its feet)
    hz = 0.58
    ell(0.12, jade, (0.0, 0.02, hz), sc=(1.05, 0.95, 0.95))
    ell(0.05, cream, (0.0, -0.08, hz - 0.03), sc=(1.1, 0.8, 0.8), seg=8, rings=5)
    ell(0.014, dark, (0.0, -0.13, hz - 0.01), seg=6, rings=4)
    for sx in (-1, 1):
        ell(0.017, dark, (sx * 0.05, -0.09, hz + 0.03), seg=6, rings=4)
        ell(0.045, jade, (sx * 0.055, 0.03, hz + 0.21), sc=(0.6, 0.55, 2.6), seg=10, rings=6, rot=(0, sx * 0.15, 0))
        ell(0.028, cream, (sx * 0.055, 0.005, hz + 0.21), sc=(0.55, 0.45, 2.5), seg=8, rings=5, rot=(0, sx * 0.15, 0))
        k.tube([(sx * 0.12, 0.0, 0.42), (sx * 0.1, -0.1, 0.36), (sx * 0.03, -0.15, 0.36)], [0.035, 0.03, 0.028], jade, sides=6)  # (its arms on the pestle)
    k.cylinder(0.018, 0.4, gold, at=(0.0, -0.165, 0.37), rot=(0.12, 0, 0), sides=8)  # (the pestle)
    k.torus(0.24, 0.022, cream, at=(0.0, 0.18, 0.62), rot=(math.pi / 2, 0, 0), sides=24, ring_sides=6)  # (the moon ring)
    k.cylinder(0.012, 0.36, gold, at=(0.0, 0.18, 0.26), sides=6)
    rabbit_bands()
    k.collide_parts(low=0.1, high=1.5, margin=0.03)
    k.finish("event_mortar_rabbit", opts, budget=3000)


for name, base, glow in COLOURS:
    if ONLY and name not in ONLY:
        continue
    rabbit(name, base, glow)
if not ONLY or "post" in ONLY:
    moon_post()
if not ONLY or "mortar" in ONLY:
    mortar_rabbit()

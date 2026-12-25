"""The farm's souvenirs' pictures (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6b", 6b1): each place's three
keepsakes, made small here from soft shapes in the postcard kit's light and colours, and each place's decoration (its
model, assets/world/sunrise/trip_*.glb), each rendered alone on nothing (see-through), framed to fill its picture, saved
as assets/world/sunrise/souvenirs/<id>.webp (240 × 240: the shelf shows them about 96 px; at most about 8 KB each). The
ids and names are the numbers model's (tools/farm-economy.mjs SOUVENIRS). Not a model script. Run it with Blender after
changing a keepsake here or a decoration (tools\\blender\\make-model.ps1 trip_souvenirs first):

  blender -b --factory-startup --python tools/blender/souvenirs.py                  (every place)
  blender -b --factory-startup --python tools/blender/souvenirs.py -- pebble_bay    (one place)

Each keepsake's reference (what makes it read as itself at the shelf's size):
  sea_glass           a glass jar of smooth sea-glass pebbles (green, blue, white, amber), a cork lid
  painted_pebble      a smooth grey pebble with a little red boat and white sail painted on it
  ship_bottle         a glass bottle on its side on a wooden stand, a little ship with white sails inside, a cork
  snow_globe          a glass globe on a wooden base: a little red house, a pine and snow inside
  mittens             two red knitted mittens with white cuffs and a white band, side by side
  wooden_bird         a carved wooden bird on a little round base
  pressed_bluebells   a wooden frame, cream inside, bluebells pressed flat on it
  honey_pot           a round honey pot with its lid, a dipper and a drip of honey
  woven_basket        a woven basket with a handle, bluebells in it
  paper_lantern       a red paper lantern with ribs, gold caps and a tassel, glowing a little
  folding_fan         an open folding fan of red and cream folds
  bamboo_steamer      a round bamboo steamer with its lid, a bun beside it
  moss_jar            a glass jar of green moss mounds and a little red mushroom, a cork lid
  carved_frog         a carved green frog sitting, big eyes
  leaf_boat           a big green leaf made into a boat, a twig mast and a leaf sail
  clogs               two yellow wooden clogs with a red tulip painted on each
  cheese              a round yellow cheese with a wedge cut beside it
  flour_sack          a tied cream sack with a wheat mark, a little flour spilled
  conch               a pink conch shell, its spiral and flared lip
  shell_necklace      little shells on a string in a ring
  coconut_cup         half a coconut as a cup, a straw and a paper umbrella
  star_jar            a glass jar of glowing little stars, a cork lid
  compass             an open brass compass, its white face and red needle
  sand_bottle         a glass bottle of coloured sand in stripes, a cork
"""

import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import postcard_kit as pk  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "world", "sunrise", "souvenirs")
MODELS = os.path.join(ROOT, "assets", "world", "sunrise")
SIZE = 240


def glass(name, hexs="#e6f4f2", alpha=0.36):
    """A see-through glass (its contents seen through it)."""
    m = pk.mat("glass_" + name, hexs, rough=0.15)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Alpha"].default_value = alpha
    try:
        m.surface_render_method = "BLENDED"
    except AttributeError:
        m.blend_method = "BLEND"
    return m


def jar(r=0.06, h=0.13, tint="#e6f4f2"):
    """A glass jar on the ground and its cork lid (clearer than the bottles: what's in it is the point): its height back."""
    pk.cyl((0, 0, h / 2), r, h, glass("jar", tint, alpha=0.2))
    pk.cyl((0, 0, h + 0.012), r * 0.82, 0.026, pk.mat("cork", "#B98A5A"))
    return h


def bottle(tint="#dff0e6"):
    """A glass bottle lying along x on a little wooden stand, its neck and cork."""
    g = glass("bottle", tint)
    pk.cyl((0, 0, 0.065), 0.05, 0.2, g, turn=(0, 90, 0))
    pk.cyl((0.13, 0, 0.065), 0.022, 0.06, g, turn=(0, 90, 0))
    pk.cyl((0.165, 0, 0.065), 0.018, 0.02, pk.mat("cork", "#B98A5A"), turn=(0, 90, 0))
    wood = pk.mat("stand", "#8A5A36")
    for x in (-0.06, 0.06):
        pk.box((x, 0, 0.01), (0.016, 0.07, 0.02), wood)


# ----- Each keepsake: its own little model at the middle of the floor -----
def sea_glass():
    h = jar()
    cols = ["#7ec8a4", "#8fc1e3", "#f2f0e6", "#e0b060", "#6fb8b0"]
    for i in range(16):
        a = i * 2.39996
        r = 0.018 + 0.03 * ((i * 0.41) % 1)
        pk.ball((r * math.cos(a), r * math.sin(a), 0.015 + (i // 5) * 0.025), 0.014, pk.mat("sg%d" % (i % 5), cols[i % 5], rough=0.4), scale=(1, 0.8, 0.6))
    return h


def painted_pebble():
    pk.ball((0, 0, 0.03), 0.07, pk.mat("pebble", "#A9A59E", rough=0.7), scale=(1.25, 0.9, 0.42))
    pk.box((0, 0, 0.062), (0.06, 0.02, 0.012), pk.mat("boat", "#C8503C"), bevel=0.004)
    pk.cone((0.004, 0, 0.088), 0.02, 0.04, pk.mat("sail", "#F4EFE4"), turn=(0, 0, 0))


def ship_bottle():
    bottle()
    pk.box((0, 0, 0.04), (0.11, 0.026, 0.018), pk.mat("hull", "#7A4A2A"), bevel=0.004)
    for x, hh in ((-0.025, 0.05), (0.025, 0.06)):
        pk.cyl((x, 0, 0.049 + hh / 2), 0.0025, hh, pk.mat("mast", "#5A3A24"))
        pk.box((x, 0, 0.056 + hh / 2.4), (0.034, 0.005, hh * 0.62), pk.mat("sail", "#FFFFFF"))
        pk.box((x + 0.012, 0, 0.05 + hh), (0.014, 0.003, 0.008), pk.mat("flag", "#D2483C"))


def snow_globe():
    pk.cyl((0, 0, 0.02), 0.07, 0.04, pk.mat("wood", "#8A5A36"), top=0.06)
    pk.ball((0, 0, 0.1), 0.075, glass("globe", "#eef6fb", alpha=0.25))
    snow = pk.mat("snow", "#F8FAFC", rough=0.8)
    pk.cyl((0, 0, 0.045), 0.06, 0.012, snow)
    pk.box((-0.015, 0, 0.068), (0.04, 0.035, 0.035), pk.mat("house", "#C8503C"))
    pk.cone((-0.015, 0, 0.096), 0.032, 0.026, snow, turn=(0, 0, 45), smooth=False)
    pk.cone((0.03, 0.01, 0.085), 0.018, 0.06, pk.mat("pine", "#4F8A5A"))
    for i in range(10):
        a = i * 2.39996
        pk.ball((0.045 * math.cos(a) * ((i % 3) / 3 + 0.3), 0.045 * math.sin(a) * 0.6, 0.08 + (i % 4) * 0.018), 0.004, snow)


def mittens():
    red = pk.mat("knit", "#D2483C", rough=0.95)
    white = pk.mat("cuff", "#F4EFE4", rough=0.95)
    for sx in (-1, 1):
        x = sx * 0.045
        pk.ball((x, 0.01, 0.016), 0.04, red, scale=(0.72, 1.15, 0.4))
        pk.ball((x + sx * 0.03, -0.005, 0.014), 0.015, red, scale=(1, 1.5, 0.55))
        pk.ball((x, -0.048, 0.014), 0.03, white, scale=(0.9, 0.42, 0.42))  # (the cuff, lying flat)
        pk.box((x, 0.022, 0.03), (0.05, 0.008, 0.006), white)  # (a white band across)


def wooden_bird():
    wood = pk.mat("wood", "#C08A55", rough=0.8)
    pk.cyl((0, 0, 0.008), 0.05, 0.016, pk.mat("base", "#8A5A36"))
    pk.ball((0, 0, 0.05), 0.035, wood, scale=(1.3, 0.9, 0.9))
    pk.ball((0.04, 0, 0.078), 0.022, wood)
    pk.cone((0.068, 0, 0.078), 0.008, 0.02, pk.mat("beak", "#E0A040"), turn=(0, 90, 0))
    pk.box((-0.055, 0, 0.065), (0.04, 0.03, 0.008), wood, turn=(0, -30, 0))
    pk.ball((0.048, 0.016, 0.084), 0.004, pk.mat("eye", "#2A2020"))
    pk.ball((0.048, -0.016, 0.084), 0.004, pk.mat("eye", "#2A2020"))


def pressed_bluebells():
    wood = pk.mat("frame", "#8A5A36")
    pk.box((0, 0, 0.075), (0.12, 0.012, 0.15), pk.mat("paper", "#F3EBD8"))
    for x, z, w, h in ((0, 0.154, 0.15, 0.016), (0, -0.004, 0.15, 0.016), (-0.067, 0.075, 0.016, 0.15), (0.067, 0.075, 0.016, 0.15)):
        pk.box((x, -0.004, z), (w, 0.02, h), wood)
    stem = pk.mat("stem", "#5E9A4E")
    bell = pk.mat("bell", "#6F7FD8")
    for x, lean in ((-0.025, 8), (0.0, -4), (0.026, -10)):
        pk.box((x, -0.008, 0.07), (0.003, 0.002, 0.09), stem, turn=(0, lean, 0))
        for j in range(4):
            pk.ball((x + 0.008 + math.sin(math.radians(lean)) * 0.04 * j / 3, -0.009, 0.1 - j * 0.016), 0.007, bell, scale=(1, 0.4, 1.2))
    pk.box((0.0, 0.03, 0.04), (0.012, 0.03, 0.08), wood, turn=(-20, 0, 0))  # (its little stand behind)


def honey_pot():
    clay = pk.mat("pot", "#D89A48", rough=0.6)
    pk.ball((0, 0, 0.055), 0.055, clay, scale=(1, 1, 0.95))
    pk.cyl((0, 0, 0.1), 0.035, 0.02, clay)
    pk.cyl((0, 0, 0.115), 0.042, 0.012, pk.mat("lid", "#B97A38"))
    pk.ball((0, 0, 0.127), 0.01, pk.mat("lid", "#B97A38"))
    honey = pk.mat("honey", "#F0B030", rough=0.3)
    pk.ball((0.03, -0.04, 0.085), 0.012, honey, scale=(0.7, 0.5, 1.6))
    pk.cyl((0.06, 0.02, 0.12), 0.004, 0.11, pk.mat("dipper", "#C08A55"), turn=(0, 30, 0))
    for d in (0.0, 0.012, 0.024):
        pk.cyl((0.035 - d * 0.5, 0.02, 0.08 - d), 0.012, 0.008, pk.mat("dipper", "#C08A55"), turn=(0, 30, 0))


def woven_basket():
    tan = pk.mat("weave", "#C9A060", rough=0.95)
    dark = pk.mat("weave2", "#A47E44", rough=0.95)
    pk.cyl((0, 0, 0.04), 0.06, 0.08, tan, top=0.075)
    for z in (0.015, 0.035, 0.055, 0.075):
        pk.torus((0, 0, z), 0.062 + z * 0.17, 0.004, dark)
    pk.torus((0, 0, 0.08), 0.072, 0.006, tan, turn=(0, 90, 0))  # (the handle arching over it)
    leaf = pk.mat("stem", "#5E9A4E")
    bell = pk.mat("bell", "#6F7FD8")
    for i in range(7):
        a = i * 0.9
        x, y = 0.035 * math.cos(a), 0.03 * math.sin(a)
        pk.cyl((x, y, 0.1), 0.003, 0.05, leaf)
        pk.ball((x + 0.006, y, 0.12), 0.009, bell, scale=(1, 1, 1.3))


def paper_lantern():
    red = pk.mat("lantern", "#E0533F", rough=0.9, glow=0.6)
    gold = pk.mat("gold", "#D8A840", rough=0.4)
    pk.ball((0, 0, 0.09), 0.06, red, scale=(1, 1, 1.15))
    for z, r in ((0.05, 0.05), (0.075, 0.059), (0.105, 0.059), (0.13, 0.05)):
        pk.torus((0, 0, z), r, 0.003, pk.mat("rib", "#B03A2E"))
    pk.cyl((0, 0, 0.162), 0.025, 0.014, gold)
    pk.cyl((0, 0, 0.02), 0.025, 0.014, gold)
    pk.cyl((0, 0, 0.0), 0.006, 0.03, gold)


def folding_fan():
    red = pk.mat("fan", "#D2483C")
    cream = pk.mat("fan2", "#F4EFE4")
    n = 11
    for i in range(n):
        a = -60 + 120 * i / (n - 1)
        pk.box((0.06 * math.sin(math.radians(a)), 0, 0.012 + 0.06 * math.cos(math.radians(a))), (0.022, 0.004, 0.11), red if i % 2 else cream, turn=(0, a, 0))
    pk.cyl((0, -0.004, 0.012), 0.008, 0.012, pk.mat("pin", "#3A2A28"), turn=(90, 0, 0))


def bamboo_steamer():
    bam = pk.mat("bamboo", "#D6B475", rough=0.85)
    band = pk.mat("band", "#B8924E", rough=0.85)
    pk.cyl((0, 0, 0.025), 0.07, 0.05, bam)
    pk.cyl((0, 0, 0.062), 0.072, 0.025, bam)
    for z in (0.01, 0.045, 0.07):
        pk.torus((0, 0, z), 0.071, 0.004, band)
    pk.ball((0, 0, 0.078), 0.012, band)
    for i in range(20):
        a = i * math.tau / 20
        pk.box((0.072 * math.cos(a), 0.072 * math.sin(a), 0.04), (0.004, 0.004, 0.075), band, turn=(0, 0, math.degrees(a)))  # (its bamboo slats)
    pk.ball((0.09, -0.03, 0.02), 0.028, pk.mat("bun", "#FAF3E6", rough=0.7), scale=(1, 1, 0.75))
    pk.ball((0.09, -0.03, 0.04), 0.005, pk.mat("dot", "#D2483C"))


def moss_jar():
    h = jar()
    moss = pk.mat("moss", "#6FA64E", rough=0.95)
    for x, y, r in ((0.0, 0.0, 0.04), (0.025, 0.015, 0.03), (-0.025, -0.01, 0.028), (0.01, -0.03, 0.025)):
        pk.ball((x, y, 0.012), r, moss, scale=(1, 1, 0.55))
    pk.cyl((0.01, 0.0, 0.045), 0.004, 0.03, pk.mat("stalk", "#F3EBD8"))
    pk.ball((0.01, 0.0, 0.062), 0.013, pk.mat("cap", "#D2483C"), scale=(1, 1, 0.6))
    return h


def carved_frog():
    green = pk.mat("frog", "#7DB45A", rough=0.7)
    pk.ball((0, 0, 0.03), 0.045, green, scale=(1.05, 1.2, 0.7))
    for sx in (-1, 1):
        pk.ball((sx * 0.022, -0.03, 0.06), 0.014, green)
        pk.ball((sx * 0.022, -0.04, 0.064), 0.007, pk.mat("eye", "#2A2020"))
        pk.ball((sx * 0.04, 0.02, 0.012), 0.018, green, scale=(1, 1.6, 0.6))
        pk.ball((sx * 0.03, -0.05, 0.008), 0.01, green, scale=(1.4, 1, 0.5))
    pk.box((0, -0.05, 0.035), (0.03, 0.004, 0.004), pk.mat("mouth", "#3E6A30"))


def leaf_boat():
    leaf = pk.mat("leaf", "#5FA048", rough=0.8)
    pk.ball((0, 0, 0.02), 0.08, leaf, scale=(1, 0.38, 0.28))
    pk.box((0, 0, 0.026), (0.15, 0.003, 0.004), pk.mat("vein", "#4C8A3A"))
    pk.cyl((0, 0, 0.06), 0.003, 0.08, pk.mat("twig", "#8A5A36"))
    pk.ball((0.012, 0, 0.068), 0.026, pk.mat("sail", "#8DC46A"), scale=(0.7, 0.12, 1.1))


def clogs():
    yellow = pk.mat("clog", "#E8C050", rough=0.6)
    for sx in (-1, 1):
        x = sx * 0.035
        pk.ball((x, 0.0, 0.03), 0.04, yellow, scale=(0.55, 1.4, 0.65))
        pk.cyl((x, 0.02, 0.05), 0.02, 0.012, pk.mat("hole", "#6B4630"))
        pk.ball((x, -0.035, 0.05), 0.008, pk.mat("tulip", "#D2483C"))
        pk.box((x, -0.026, 0.044), (0.003, 0.014, 0.003), pk.mat("stem", "#5E9A4E"))


def cheese():
    yellow = pk.mat("cheese", "#F0C040", rough=0.6)
    pk.cyl((0, 0, 0.03), 0.07, 0.06, yellow, sides=24)
    pk.torus((0, 0, 0.03), 0.07, 0.006, pk.mat("rind", "#D89A28"))
    pk.cyl((0.1, -0.02, 0.025), 0.035, 0.05, yellow, turn=(0, 0, 25), sides=3, smooth=False)  # (a wedge cut from it)


def flour_sack():
    sack = pk.mat("sack", "#CDB58A", rough=0.95)
    pk.ball((0, 0, 0.055), 0.06, sack, scale=(1, 0.85, 1.05))
    pk.cyl((0, 0, 0.115), 0.022, 0.03, sack, top=0.032)
    pk.torus((0, 0, 0.105), 0.024, 0.004, pk.mat("string", "#A47E44"))
    wheat = pk.mat("wheat", "#8A5A2A")
    for a in (-22, 0, 22):
        pk.box((math.sin(math.radians(a)) * 0.012, -0.05, 0.06), (0.006, 0.004, 0.05), wheat, turn=(0, a, 0))
    pk.ball((0.06, -0.04, 0.004), 0.025, pk.mat("flour", "#FAF8F2"), scale=(1, 1, 0.2))


def conch():
    pink = pk.mat("shell", "#F2B09C", rough=0.5)
    inner = pk.mat("lip", "#F6BFAE", rough=0.4)
    pk.ball((0, 0, 0.04), 0.05, pink, scale=(1.2, 0.85, 0.8))
    pk.cone((-0.075, 0, 0.045), 0.034, 0.07, pink, turn=(0, -90, 0), sides=14, smooth=True)  # (its spire)
    for x, r in ((-0.055, 0.031), (-0.075, 0.021), (-0.092, 0.012)):
        pk.torus((x, 0, 0.045), r, 0.005, pink, turn=(0, 90, 0))  # (the spiral's whorls)
    pk.ball((0.02, -0.036, 0.038), 0.036, inner, scale=(0.85, 0.22, 0.75))  # (the flared lip, open toward you)
    for x in (-0.02, 0.01, 0.035):
        pk.cone((x, 0, 0.078), 0.008, 0.02, pink)
def shell_necklace():
    pk.torus((0, 0, 0.004), 0.07, 0.002, pk.mat("string", "#A47E44"))
    cols = ["#F8DCCF", "#F2B8A8", "#F4EFE4", "#E8C9A0"]
    for i in range(12):
        a = i * math.tau / 12
        pk.cone((0.07 * math.cos(a), 0.07 * math.sin(a), 0.01), 0.012, 0.022, pk.mat("sh%d" % (i % 4), cols[i % 4], rough=0.5), turn=(0, 90, math.degrees(a)))


def coconut_cup():
    pk.ball((0, 0, 0.0), 0.06, pk.mat("husk", "#7A5236", rough=0.9), scale=(1, 1, 0.9))
    pk.cyl((0, 0, 0.05), 0.055, 0.006, pk.mat("flesh", "#F7F2E6", rough=0.6))
    pk.cyl((0.02, 0.0, 0.1), 0.003, 0.1, pk.mat("straw", "#D2483C"), turn=(0, 15, 0))
    pk.cone((-0.02, 0.01, 0.13), 0.04, 0.018, pk.mat("umbrella", "#F09A3E"), smooth=False)
    pk.cyl((-0.02, 0.01, 0.09), 0.002, 0.08, pk.mat("stick", "#C08A55"))


def star_jar():
    h = jar(tint="#eef0fb")
    star = pk.mat("star", "#FFAA10", rough=0.4, glow=0.5)
    for i in range(11):
        a = i * 2.39996
        r = 0.042 * ((i * 0.37) % 1)
        pk.ball((r * math.cos(a), r * math.sin(a), 0.018 + 0.085 * ((i * 0.61) % 1)), 0.012, star, detail=1, smooth=False)
    return h


def compass():
    brass = pk.mat("brass", "#C9A24A", rough=0.35)
    pk.cyl((0, 0, 0.012), 0.06, 0.024, brass, sides=24)
    pk.cyl((0, 0, 0.025), 0.05, 0.004, pk.mat("face", "#F7F2E6"), sides=24)
    pk.box((0.0, 0.018, 0.029), (0.006, 0.036, 0.003), pk.mat("north", "#D2483C"))
    pk.box((0.0, -0.018, 0.029), (0.006, 0.036, 0.003), pk.mat("south", "#3A4A6A"))
    pk.ball((0, 0, 0.031), 0.005, brass)
    pk.cyl((0, 0.075, 0.05), 0.06, 0.012, brass, turn=(-65, 0, 0), sides=24)
    pk.torus((0, -0.07, 0.012), 0.012, 0.003, brass, turn=(90, 0, 0))


def sand_bottle():
    cols = ["#F2B8A8", "#F09A3E", "#F0D060", "#B39AD8", "#8FC1E3"]
    for i, c in enumerate(cols):
        pk.cyl((0, 0, 0.012 + i * 0.022), 0.04, 0.022, pk.mat("sand%d" % i, c, rough=0.95))
    g = glass("bottle", "#f1f6f4")
    pk.cyl((0, 0, 0.06), 0.045, 0.12, g)
    pk.cyl((0, 0, 0.135), 0.018, 0.03, g)
    pk.cyl((0, 0, 0.155), 0.016, 0.018, pk.mat("cork", "#B98A5A"))


KEEPSAKES = {
    "pebble_bay": [sea_glass, painted_pebble, ship_bottle],
    "snowcap": [snow_globe, mittens, wooden_bird],
    "bluebell_valley": [pressed_bluebells, honey_pot, woven_basket],
    "lantern_market": [paper_lantern, folding_fan, bamboo_steamer],
    "mossy_bridge": [moss_jar, carved_frog, leaf_boat],
    "windmill_hill": [clogs, cheese, flour_sack],
    "coral_cove": [conch, shell_necklace, coconut_cup],
    "starry_dunes": [star_jar, compass, sand_bottle],
}
THINGS = {
    "pebble_bay": "trip_lighthouse", "snowcap": "trip_sled", "bluebell_valley": "trip_bluebell_barrow", "lantern_market": "trip_lantern_post",
    "mossy_bridge": "trip_stone_lantern", "windmill_hill": "trip_windmill", "coral_cove": "trip_hammock", "starry_dunes": "trip_telescope",
}
THING_IDS = {
    "trip_lighthouse": "lighthouse", "trip_sled": "sled", "trip_bluebell_barrow": "bluebell_barrow", "trip_lantern_post": "lantern_post",
    "trip_stone_lantern": "stone_lantern", "trip_windmill": "windmill", "trip_hammock": "hammock", "trip_telescope": "telescope",
}


def fresh():
    pk.scene(sky_top="#ffffff", sky_low="#ffffff", sun_dir=(50, 0, 35))
    bpy.context.scene.render.film_transparent = True


def framed(path):
    """Everything drawn in the scene framed to fill the picture, from three quarters in front and a little above; saved."""
    pts = []
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and not o.name.startswith("COL_") and not o.hide_render:
            pts += [o.matrix_world @ Vector(c) for c in o.bound_box]
    low = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    high = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    mid = (low + high) / 2
    r = (high - low).length / 2
    lens = 60
    fov = 2 * math.atan(18 / lens)
    d = Vector((0.45, -1.0, 0.5)).normalized()
    at = mid + d * (r / math.sin(fov / 2)) * 0.98
    s = bpy.context.scene
    cam = bpy.data.objects.get("cam")
    if not cam:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
    cam.data.lens = lens
    cam.data.clip_start = 0.001
    cam.location = at
    cam.rotation_euler = (mid - at).normalized().to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    s.render.resolution_x = s.render.resolution_y = SIZE * 2
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    tmp = path + ".tmp.png"
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(tmp)
    img.scale(SIZE, SIZE)
    img.filepath_raw = path
    img.file_format = "WEBP"
    img.save()
    bpy.data.images.remove(img)
    os.remove(tmp)
    return os.path.getsize(path)


def main():
    want = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for place, makers in KEEPSAKES.items():
        if want and place not in want:
            continue
        for make in makers:
            fresh()
            make()
            size = framed(os.path.join(OUT, make.__name__ + ".webp"))
            total += size
            print("SUNRISE-SOUVENIR", make.__name__, size // 1024, "KB")
        # (the decoration: its model, as the game draws it)
        fresh()
        name = THINGS[place]
        bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
        for o in bpy.context.scene.objects:
            if o.name.startswith("COL_"):
                o.hide_render = True  # (its collision shapes: not drawn)
        size = framed(os.path.join(OUT, THING_IDS[name] + ".webp"))
        total += size
        print("SUNRISE-SOUVENIR", THING_IDS[name], size // 1024, "KB")
    print("SUNRISE-SOUVENIR all", total // 1024, "KB")


main()

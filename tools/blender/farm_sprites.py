"""The farm screen's pictures (docs/design/GARDEN_FARM_PRD.md, R1, R1a and "The slanted field (stage 2c)";
js/world/features/garden/farm.js): rendered from our own 3D models with ONE camera, one sun and one look, as studios do who
draw 2D from 3D: orthographic, turned 45° to the field (its front-right corner nearest you: a row of plots runs down to
the right on the screen, a column down to the left), looking down EL degrees. So the 2D farm and the 3D garden always match,
and every plant stands on its plot.

  The field: rendered from its model (farm_field.glb) with a little room round it, see-through round it
  (farm_field_slant.webp, or .png if that's smaller); the camera it used (the picture's metres across and high, the field's middle in it) and the
  four corner plots' middles measured from the model's soil in the render (plots 1, 8, 17, 24) go in the JSON's "field".
  js/world/features/garden/grow.js keeps the same camera (FIELD_VIEW): tests/node/garden.mjs checks they agree.
  The cells: the seed mound, the sprout, straw and each crop's ripe model, each filling its cell (192 px; the Shop and
  the warehouse show them too), with its metres across ("metres") and where its foot is in the cell ("feet"), so the
  field draws each plant at its real size, standing on its plot. "cells" stays { name: index }.

  Writes assets/world/sunrise/farm_sprites_1_<cells>.webp (the farm rework, stage 2b: the sheets as lossy WebP, see-through,
  named in the JSON's "file"; before, a palette PNG at its size limit), farm_field_slant.webp (or .png) and
  farm_sprites.json. A crop with its own mound (garden_soil_own) is pictured as the game draws it on the field: that mound
  held out, the farm's shared mound under it, sized to it.
  Run:  & "<blender.exe>" -b --factory-startup --python-exit-code 1 --python tools/blender/farm_sprites.py
  (tools/blender/make-model.ps1 finds blender.exe: D:\\Program Files\\Blender Foundation, or SUNRISE_BLENDER)
A crop added to the farm gets its line in CELLS (its model already made by its Model Script).
"""

import json
import math
import os
import re
import sys

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sunrise_kit as k  # noqa: E402
from animal_pics import LOOKS  # noqa: E402  (stage 5b3b: each kind's rare look)

ROOT = os.path.dirname(os.path.dirname(HERE))
SUNRISE = os.path.join(ROOT, "assets", "world", "sunrise")
CELL = 192
COLS = 6
# (the one camera: grow.js FIELD_VIEW says the same)
AZ = 45.0  # (turned this far round from the field's front: its front-right corner nearest you)
EL = 42.0  # (looking down this far: steeper than the 2:1 view most games use (about 30°), so a plot is taller to tap)
ROOM = 0.3  # (metres of room round the field in its picture)
FIELD_PX = 1100  # (the field's picture, pixels across: sharp on a phone at 3×)
SOIL = 0.18  # (the soil's top in the field: grow.js FIELD.soil)
SUN = (math.radians(45), 0, math.radians(30))


def view():
    """The way the camera looks from (Blender's axes: x right, y back, z up), and the screen's right and down for a
    point: right = cos·x + sin·y; down = sin EL·(sin·x − cos·y) − cos EL·z (the game's z is Blender's −y)."""
    a = math.radians(AZ)
    e = math.radians(EL)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    right = lambda p: math.cos(a) * p[0] + math.sin(a) * p[1]
    down = lambda p: math.sin(e) * (math.sin(a) * p[0] - math.cos(a) * p[1]) - math.cos(e) * p[2]
    return d, right, down


def light(s):
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.2
    sun = bpy.data.objects.new("sun", sun_data)
    s.collection.objects.link(sun)
    sun.rotation_euler = SUN
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.85, 0.88, 0.95, 1)
    bg.inputs["Strength"].default_value = 0.9


def setup(size_x, size_y):
    k.empty_scene()
    s = bpy.context.scene
    k._engine()
    s.render.resolution_x = size_x
    s.render.resolution_y = size_y
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    names = [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "AgX" if "AgX" in names else "Standard"
    return s


def camera(s, target, scale):
    d, _, _ = view()
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = scale
    cam = bpy.data.objects.new("cam", cam_data)
    s.collection.objects.link(cam)
    cam.location = target + d * 40
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    bpy.context.view_layer.update()
    return cam


def rendered(s, tmp):
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(tmp)
    w, h = s.render.resolution_x, s.render.resolution_y
    px = np.array(img.pixels[:], np.float32).reshape(h, w, 4)[::-1]  # (Blender's rows go bottom up)
    bpy.data.images.remove(img)
    return px
# (the cell's name → its model's file in assets/world/sunrise; the crops by their farm ids)
CELLS = [
    ("mound", "plant_mound.glb"),
    ("sprout", "plant_sprout.glb"),
    ("veg.radish", "crop_radish.glb"),
    ("veg.potato", "crop_potato.glb"),
    ("veg.carrot", "farm_carrots.glb", True),  # (the farm rework, stage 3a1: the farm's own, on the shared mound)
    ("flower.sunflower", "crop_sunflower.glb"),
    ("veg.cabbage", "farm_cabbage.glb", True),
    ("veg.lettuce", "farm_lettuce.glb", True),
    ("veg.pumpkin", "crop_pumpkin.glb"),
    ("fruit.tomato", "farm_tomato_tripod.glb", True),
    ("flower.tulip", "plant_tulip.glb"),
    ("veg.cress", "crop_cress.glb"),
    ("veg.spring_onion", "crop_spring_onion.glb"),
    ("fruit.strawberry", "crop_strawberry.glb"),
    ("straw", "plot_cover.glb"),
    # (a crop's problems, drawn on it in the farm window: a weed at its foot, a bug on it)
    ("weed", "farm_weed.glb"),
    ("bug", "farm_bug.glb"),
    # (stage 4b: grades 2 and 3's crops, made without a mound (the farm's one shared mound goes under each): pictured
    # on farm_mound.glb, as they stand in the game)
    ("veg.corn", "crop_corn.glb", True),
    ("flower.rose", "crop_roses.glb", True),
    ("fruit.watermelon", "crop_watermelon.glb", True),
    ("veg.squash", "crop_squash.glb", True),
    ("veg.onion", "crop_onion.glb", True),
    ("fruit.blueberry", "crop_blueberries.glb", True),
    ("veg.beans", "crop_beans.glb", True),
    ("veg.peas", "crop_peas.glb", True),
    ("fruit.grape", "crop_grapes.glb", True),
    ("veg.garlic", "crop_garlic.glb", True),
    ("flower.lily", "crop_lilies.glb", True),
    ("fruit.melon", "crop_melon.glb", True),
    ("veg.sugar_cane", "crop_sugar_cane.glb", True),
    ("veg.pepper", "crop_peppers.glb", True),
    ("fruit.raspberry", "crop_raspberries.glb", True),
    ("veg.cucumber", "crop_cucumber.glb", True),
    ("veg.wheat", "crop_wheat.glb", True),
    ("veg.sweet_potato", "crop_sweet_potato.glb", True),
    # (a plant that crops again, between its crops: the vine alone (stage 4b: grapes))
    ("fruit.grape:vine", "crop_grapes_vine.glb", True),
    # (stage 4d: the precious crops, on the shared mound; Wishing berries' vine between its crops)
    ("fruit.dusk_melon", "crop_dusk_melon.glb", True),
    ("flower.glass_rose", "crop_glass_roses.glb", True),
    ("fruit.wishing_berry", "crop_wishing_berries.glb", True),
    ("fruit.wishing_berry:vine", "crop_wishing_berries_vine.glb", True),
    # (stage S2: the honey bush, and the bush alone between its crops)
    ("flower.honey_bush", "crop_honey_bush.glb", True),
    ("flower.honey_bush:vine", "crop_honey_bush_bare.glb", True),
    # (stage S3: marigolds, the clover patch, the lantern tree, and each alone between its crops)
    ("flower.marigold", "crop_marigolds.glb", True),
    ("flower.marigold:vine", "crop_marigolds_bare.glb", True),
    ("flower.clover", "crop_clover.glb", True),
    ("flower.clover:vine", "crop_clover_bare.glb", True),
    ("fruit.lantern_tree", "crop_lantern_tree.glb", True),
    ("fruit.lantern_tree:vine", "crop_lantern_tree_bare.glb", True),
    # (stage 5a1: grass, and cut between its cuts; the animals (their cards) and their goods (the warehouse))
    ("veg.grass", "crop_grass.glb", True),
    ("veg.grass:vine", "crop_grass_cut.glb", True),
    ("animal.chicken", "animal_chicken.glb"),
    ("animal.duck", "animal_duck.glb"),
    ("goods.egg", "goods_egg.glb"),
    ("goods.duck_egg", "goods_duck_egg.glb"),
    # (stage 5a2: the four more kinds and their goods)
    ("animal.sheep", "animal_sheep.glb"),
    ("animal.cow", "animal_cow.glb"),
    ("animal.pig", "animal_pig.glb"),
    ("animal.alpaca", "animal_alpaca.glb"),
    ("goods.wool", "goods_wool.glb"),
    ("goods.milk", "goods_milk.glb"),
    ("goods.truffle", "goods_truffle.glb"),
    ("goods.fleece", "goods_fleece.glb"),
    # (stage 5b1: long grass, and cut between its cuts)
    ("veg.long_grass", "crop_long_grass.glb", True),
    ("veg.long_grass:vine", "crop_long_grass_cut.glb", True),
    # (stage P: guard berries, and the bush alone between its crops)
    ("fruit.guard_berry", "crop_guard_berry.glb", True),
    ("fruit.guard_berry:vine", "crop_guard_berry_bare.glb", True),
    # (stage 5d: grade 4's crops, on the shared mound)
    ("veg.rice", "crop_rice.glb", True),
    ("flower.cotton", "crop_cotton.glb", True),
    ("fruit.pineapple", "crop_pineapple.glb", True),
    ("fruit.avocado", "crop_avocado.glb", True),
    ("veg.eggplant", "crop_eggplant.glb", True),
    ("flower.lavender", "crop_lavender.glb", True),
    ("veg.leek", "crop_leeks.glb", True),
    ("veg.asparagus", "crop_asparagus.glb", True),
    # (stage 5b3a: the merchant's wares, farm things for Build: their pictures in the Merchant tab)
    ("ware.beehive", "farm_beehive.glb"),
    ("ware.farm_sign", "farm_sign.glb"),
    ("ware.hay_cart", "farm_hay_cart.glb"),
    ("ware.dovecote", "farm_dovecote.glb"),
    ("ware.stone_well", "farm_well.glb"),
    ("ware.wind_pump", "farm_wind_pump.glb"),
]
# (stage 6b2: the travel crops (and 6d's grade 5 after them) in a second sheet of their own, so the first never moves:
# `-- sheet2` renders only it, adding "sheet2" to the JSON and leaving everything else as it is)
CELLS2 = [
    ("veg.sea_kale", "crop_sea_kale.glb", True),
    ("fruit.cloudberry", "crop_cloudberries.glb", True),
    ("flower.bluebell", "crop_bluebells.glb", True),
    ("fruit.cape_gooseberry", "crop_cape_gooseberry.glb", True),
    ("veg.wasabi", "crop_wasabi.glb", True),
    ("flower.flax", "crop_flax.glb", True),
    ("fruit.passion_fruit", "crop_passion_fruit.glb", True),
    ("fruit.prickly_pear", "crop_prickly_pear.glb", True),
    ("fruit.travel_berry", "crop_travel_berry.glb", True),  # (stage 6t: travel berries)
    # (stage 6d: grade 5's crops, after them: the travel cells keep their places)
    ("veg.ginger", "crop_ginger.glb", True),
    ("fruit.peach", "crop_peaches.glb", True),
    ("fruit.pomegranate", "crop_pomegranate.glb", True),
    ("fruit.fig", "crop_figs.glb", True),
    ("fruit.kiwi", "crop_kiwi.glb", True),
    ("fruit.cherry", "crop_cherries.glb", True),
    ("flower.orchid", "crop_orchids.glb", True),
    ("veg.taro", "crop_taro.glb", True),
    ("fruit.mango", "crop_mango.glb", True),
    # (stage 7a: the achievements' three trophies for Build, after them: their pictures in Tasks' Achievements)
    ("trophy.bronze", "trophy_bronze.glb"),
    ("trophy.silver", "trophy_silver.glb"),
    ("trophy.gold", "trophy_gold.glb"),
    # (stage 7c1: Lunar New Year's two crops, on the shared mound)
    ("fruit.mandarin", "crop_mandarins.glb", True),
    ("flower.plum_blossom", "crop_plum_blossom.glb", True),
    # (stage 7c2a: the premium side's two plants)
    ("fruit.dragon_fruit", "crop_dragon_fruit.glb", True),
    ("flower.moon_cake_blossom", "crop_moon_cake_blossom.glb", True),
    ("fruit.pomelo", "crop_pomelos.glb", True),  # (stage 7g2: Mid-Autumn's two)
    ("flower.osmanthus", "crop_osmanthus.glb", True),
    ("fruit.moonlit_pomelo", "crop_moonlit_pomelo.glb", True),  # (stage 7g3: its premium side's two)
    ("flower.moon_palace_osmanthus", "crop_moon_palace_osmanthus.glb", True),
    # (stage 7d: grade 6's nine)
    ("fruit.coconut", "crop_coconut.glb", True),
    ("flower.peony", "crop_peonies.glb", True),
    ("fruit.papaya", "crop_papaya.glb", True),
    ("fruit.macadamia", "crop_macadamia.glb", True),
    ("fruit.lychee", "crop_lychee.glb", True),
    ("veg.tea", "crop_tea.glb", True),
    ("veg.bamboo", "crop_bamboo.glb", True),
    ("veg.artichoke", "crop_artichoke.glb", True),
    ("flower.lotus", "crop_lotus.glb", True),
    # (stage 7e: grade 7's ten)
    ("veg.coffee", "crop_coffee.glb", True),
    ("veg.vanilla", "crop_vanilla.glb", True),
    ("veg.ginseng", "crop_ginseng.glb", True),
    ("veg.yam", "crop_yam.glb", True),
    ("fruit.cocoa", "crop_cocoa.glb", True),
    ("flower.cherry_blossom", "crop_cherry_blossom.glb", True),
    ("flower.saffron", "crop_saffron.glb", True),
    ("fruit.starfruit", "crop_starfruit.glb", True),
    ("fruit.olive", "crop_olives.glb", True),
    ("flower.moonflower", "crop_moonflowers.glb", True),
]
# (stage 7g3: the alpaca's moonlight coat: its picture's second slot, a quarter up, as the sheep's New Year coat (the first
# sheet being full))
CELLS2.append(("animal.alpaca~moonlight_coat", "animal_alpaca.glb", False, 0.25))
# (stage 5b3b: each kind's rare look: its own model with its UVs moved to its picture's upper half (animal_pics.py): no
# file more. "animal.chicken~speckled_hen")
for _kind, _look in LOOKS.items():
    CELLS.append(("animal.%s~%s" % (_kind, _look), "animal_%s.glb" % _kind, False, True))
# (stage 7c2a: the sheep's New Year coat: its picture's second slot, a quarter up; appended: every older cell where it was)
CELLS.append(("animal.sheep~new_year_coat", "animal_sheep.glb", False, 0.25))
# (stage 5a2: the bubble atlas's slots, in the kinds' order: each good's picture in a cream bubble, for 3D)
BUBBLES = ["goods.egg", "goods.duck_egg", "goods.wool", "goods.milk", "goods.truffle", "goods.fleece", "giant", "mosquitoes"]  # (stage 5b1: and the giant pop; stage 5c3: a cloud of mosquitoes, appended: the old slots kept)
BUBBLE_PX = 128


def bounds(objs):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    return lo, hi


OWN_SOIL = "garden_soil_own"  # (a crop's own mound: draw.js's SOIL)


def own_soil_out(s):
    """The farm rework, stage 2b: a crop's own mound (its garden_soil_own faces) taken out, as the game leaves it out on
    the field; its box (lo, hi) in the world, or None if it has none."""
    import bmesh
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    found = False
    for o in [o for o in s.objects if o.type == "MESH"]:
        idx = {i for i, sl in enumerate(o.material_slots) if sl.material and sl.material.name.split(".")[0] == OWN_SOIL}
        if not idx:
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        gone = [f for f in bm.faces if f.material_index in idx]
        for f in gone:
            for v in f.verts:
                w = o.matrix_world @ v.co
                lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
                hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
                found = True
        bmesh.ops.delete(bm, geom=gone, context="FACES")
        bm.to_mesh(o.data)
        bm.free()
        o.data.update()
    return (lo, hi) if found else None


def borrow_pictures(s, path):
    """A crop look whose pictures are its ripe model's (tools/share-pictures.mjs: the young, growing and between-crops
    models carry none): the ripe model's materials, picture and all, put on it by name, the ripe model itself taken away."""
    m = re.match(r"^(.+)_(leafy|bloom|vine|bare|cut)\.glb$", os.path.basename(path))
    ripe = m and os.path.join(os.path.dirname(path), m.group(1) + ".glb")
    mine = [o for o in s.objects if o.type == "MESH"]
    plain = lambda mat: mat and mat.use_nodes and not any(n.type == "TEX_IMAGE" and n.image for n in mat.node_tree.nodes)
    if not ripe or not os.path.exists(ripe) or not any(plain(sl.material) for o in mine for sl in o.material_slots):
        return
    was = set(s.objects)
    bpy.ops.import_scene.gltf(filepath=ripe)
    theirs = [o for o in s.objects if o not in was]
    by_name = {}
    for o in theirs:
        for sl in getattr(o, "material_slots", []):
            if sl.material and not plain(sl.material):
                by_name[re.sub(r"\.\d+$", "", sl.material.name)] = sl.material
    for o in theirs:
        bpy.data.objects.remove(o, do_unlink=True)
    for o in mine:
        for sl in o.material_slots:
            base = sl.material and re.sub(r"\.\d+$", "", sl.material.name)
            if base in by_name:
                sl.material = by_name[base]


def render_cell(path, tmp, on_mound=False, look=False):
    """One model alone, filling a CELL × CELL picture (RGBA 0 to 1, top row first), from the one camera; with its metres
    across and where its foot (the model's origin, on the ground) is in the cell, as shares. look: an animal's rare look
    (its UVs moved up to its picture's upper half)."""
    s = setup(CELL, CELL)
    bpy.ops.import_scene.gltf(filepath=path)
    borrow_pictures(s, path)  # (the farm rework's final review: a crop look's pictures are its ripe model's)
    if look:
        up = 0.5 if look is True else float(look)  # (the merchant's look half-way up; stage 7c2a: the coat a quarter)
        for o in [o for o in s.objects if o.type == "MESH"]:
            for loop in o.data.uv_layers[0].data:
                loop.uv = (loop.uv[0], loop.uv[1] + up)
    soil_box = None if on_mound else own_soil_out(s)
    if on_mound or soil_box:
        was_in = set(s.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, "farm_mound.glb"))
        if soil_box:
            # (as the game draws it on the field (draw.js): the crop's own mound held out, the shared one under it,
            # sized to it)
            new = [o for o in s.objects if o not in was_in and o.type == "MESH"]
            mlo, mhi = bounds(new)
            (lo_, hi_) = soil_box
            sx = (hi_.x - lo_.x) / max(1e-6, mhi.x - mlo.x)
            sy = (hi_.y - lo_.y) / max(1e-6, mhi.y - mlo.y)
            sz = (hi_.z - max(0.0, lo_.z)) / max(1e-6, mhi.z)
            for o in [o for o in s.objects if o not in was_in and o.parent is None]:
                o.scale = (o.scale.x * sx, o.scale.y * sy, o.scale.z * sz)
                o.location = (o.location.x + (hi_.x + lo_.x) / 2, o.location.y + (hi_.y + lo_.y) / 2, o.location.z)
            bpy.context.view_layer.update()
    # (a model's collision shapes (COL_…: docs/COLLISION.md) aren't drawn in the game: not here either)
    for o in [o for o in s.objects if o.name.startswith("COL_")]:
        bpy.data.objects.remove(o, do_unlink=True)
    objs = [o for o in s.objects if o.type == "MESH"]
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector((min(lo.x, w.x), min(lo.y, w.y), min(lo.z, w.z)))
            hi = Vector((max(hi.x, w.x), max(hi.y, w.y), max(hi.z, w.z)))
    size = hi - lo
    scale = max(size.length * 0.92, 0.05)
    cam = camera(s, (lo + hi) / 2, scale)
    light(s)
    px = rendered(s, tmp)
    foot = world_to_camera_view(s, cam, Vector((0, 0, 0)))
    return px, scale, (foot.x, 1 - foot.y)


def lin(hex_):
    """An sRGB colour ("#93D873") as Blender's linear numbers."""
    c = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1.0,)


def grass(s, half=None):
    """A patch of grass a little bigger than the field (0.25 m round it, its corners rounded), soft and uneven in the
    default island's (Meadow's) greens (SUNRISE_NATURE_ART.md: soft painterly ground, colour varying), a few of the
    island's own tufts round its front edges. half: another thing's half sizes instead of the field's (the big paddock:
    its tufts outside its fence, not through its floor)."""
    hx, hy = (half[0] + 0.25, half[1] + 0.25) if half else (4.32 / 2 + 0.25, 5.92 / 2 + 0.25)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -0.004))
    g = bpy.context.active_object
    g.scale = (2 * hx, 2 * hy, 1)
    bpy.ops.object.transform_apply(scale=True)
    bev = g.modifiers.new("round", "BEVEL")
    bev.affect = "VERTICES"
    bev.width = 0.4
    bev.segments = 8
    m = bpy.data.materials.new("farm_grass_2d")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    # (two scales of soft mottling: lusher patches and fine grain, so it never reads as one flat green; the greens a
    # little deeper than the island's, as its sun and sky make them look in the game)
    big = nt.nodes.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 1.6
    big.inputs["Detail"].default_value = 3
    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 14
    fine.inputs["Detail"].default_value = 6
    both = nt.nodes.new("ShaderNodeMix")
    both.data_type = "FLOAT"
    both.inputs[0].default_value = 0.35
    nt.links.new(big.outputs["Fac"], both.inputs[2])
    nt.links.new(fine.outputs["Fac"], both.inputs[3])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lin("#5E9E40")
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[1].color = lin("#93CF68")
    ramp.color_ramp.elements[1].position = 0.72
    mid = ramp.color_ramp.elements.new(0.5)
    mid.color = lin("#78B655")
    nt.links.new(both.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 1.0
    g.data.materials.append(m)
    # (tufts round the front and the sides, a step out from the beds; none at the back, where they'd leave the picture)
    import random as _r
    rng = _r.Random(7)
    spots = []
    for t in range(14):
        u = rng.uniform(-1, 1)
        side = rng.choice(("front", "left", "right"))
        x, y = (u * (hx - 0.15), -(hy - 0.12)) if side == "front" else (-(hx - 0.12) if side == "left" else hx - 0.12, u * (hy - 0.4) - 0.3)
        spots.append((x, y))
    path = os.path.join(SUNRISE, "meadow_tuft.glb")
    blade = bpy.data.materials.new("farm_tuft_2d")  # (the game colours the island's tufts itself: here, a deeper green)
    blade.use_nodes = True
    tb = next(n for n in blade.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    tb.inputs["Base Color"].default_value = lin("#5C9A3C")
    tb.inputs["Roughness"].default_value = 0.9
    for x, y in spots:
        before = set(s.objects)
        bpy.ops.import_scene.gltf(filepath=path)
        for o in set(s.objects) - before:
            if o.parent is None:
                o.location = Vector((x, y, 0))
                o.rotation_euler[2] = rng.uniform(0, 6.28)
                k_ = rng.uniform(0.55, 0.85)
                o.scale = (k_, k_, k_)
            if o.type == "MESH":
                for slot in o.material_slots:
                    slot.material = blade


def render_field(tmp):
    """The field from its model, with ROOM round it, see-through round it: its picture (RGBA, top row first) and the
    camera it used, with the four corner plots' middles measured from the model's soil (as shares of the picture)."""
    _, right, down = view()
    # (the picture's size in metres: the ground's corners with the room round them, and the beds' tops)
    hx, hy = 4.32 / 2, 5.92 / 2
    pts = [(sx * (hx + ROOM), sy * (hy + ROOM), 0) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * hx, sy * hy, 0.27) for sx in (-1, 1) for sy in (-1, 1)]
    rs = [right(p) for p in pts]
    ds = [down(p) for p in pts]
    W, H = max(rs) - min(rs), max(ds) - min(ds)
    mid_r, mid_d = (max(rs) + min(rs)) / 2, (max(ds) + min(ds)) / 2
    # (the ground point at the picture's middle: right and down undone at z = 0)
    a = math.radians(AZ)
    e = math.radians(EL)
    P = mid_d / math.sin(e)
    target = Vector((math.cos(a) * mid_r + math.sin(a) * P, math.sin(a) * mid_r - math.cos(a) * P, 0))
    s = setup(FIELD_PX, round(FIELD_PX * H / W))
    bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, "farm_field.glb"))
    for o in [o for o in s.objects if o.name.startswith("COL_")]:
        bpy.data.objects.remove(o, do_unlink=True)
    field_objects = [o for o in s.objects if o.type == "MESH"]
    grass(s)
    cam = camera(s, target, W)
    light(s)
    px = rendered(s, tmp)
    # (each bed's soil, from the model itself: its faces lying flat at the soil's height (the farm rework, stage 2b: the
    # field is one painted material, so by where they are, not by a material's name), by which quarter of the field
    # they're in; each bed 2 plots across and 3 deep; the game's z is Blender's −y, so the back beds are at +y)
    soil = {}
    for o in field_objects:
        me = o.data
        for poly in me.polygons:
            zs = [(o.matrix_world @ me.vertices[vi].co).z for vi in poly.vertices]
            if min(zs) < SOIL - 0.015 or max(zs) > SOIL + 0.01 or (o.matrix_world.to_3x3() @ poly.normal).z < 0.9:
                continue
            for vi in poly.vertices:
                w = o.matrix_world @ me.vertices[vi].co
                key = (w.x > 0, w.y < 0)  # (right?, front?)
                b = soil.setdefault(key, [1e9, 1e9, -1e9, -1e9])
                b[0], b[1], b[2], b[3] = min(b[0], w.x), min(b[1], w.y), max(b[2], w.x), max(b[3], w.y)
    check = {}
    for plot in (0, 7, 16, 23):
        bed, spot = divmod(plot, 6)
        x0, y0, x1, y1 = soil[(bool(bed % 2), bool(bed // 2))]
        col, row = spot % 2, spot // 2  # (left or right; back to front)
        x = x0 + (x1 - x0) * (col + 0.5) / 2
        y = y1 - (y1 - y0) * (row + 0.5) / 3  # (back is +y)
        v = world_to_camera_view(s, cam, Vector((x, y, SOIL)))
        check[str(plot)] = [round(v.x, 5), round(1 - v.y, 5)]
    # (where the field's middle, its foot, is in the picture)
    o = world_to_camera_view(s, cam, Vector((0, 0, 0)))
    view_ = {"az": AZ, "el": EL, "w": round(W, 5), "h": round(H, 5), "cx": round(o.x, 5), "cy": round(1 - o.y, 5)}
    return px, view_, check


# (stage 4e: the big bed and its giants, from one camera of their own: the bed's picture, and each ripe giant alone on a
# see-through picture the same size, so the window lays a giant over the bed as it is (no sums), smaller while it grows
# (scaled round its foot); the picture tall enough for the giant sunflower)
BIGBED_PX = 900
BED_HALF = 3.36 / 2
BED_SOIL = 0.26  # (the big bed's soil: grow.js BIGBED.soil)
GIANTS = [("veg.giant_pumpkin", "crop_giant_pumpkin.glb"), ("fruit.giant_watermelon", "crop_giant_watermelon.glb"), ("flower.giant_sunflower", "crop_giant_sunflower.glb")]


def render_bigbed(tmp):
    _, right, down = view()
    h = BED_HALF + ROOM
    pts = [(sx * h, sy * h, 0) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * BED_HALF * 0.6, sy * BED_HALF * 0.6, 4.8) for sx in (-1, 1) for sy in (-1, 1)]
    rs = [right(q) for q in pts]
    ds = [down(q) for q in pts]
    W, H = max(rs) - min(rs), max(ds) - min(ds)
    mid_r, mid_d = (max(rs) + min(rs)) / 2, (max(ds) + min(ds)) / 2
    a = math.radians(AZ)
    e = math.radians(EL)
    P = mid_d / math.sin(e)
    target = Vector((math.cos(a) * mid_r + math.sin(a) * P, math.sin(a) * mid_r - math.cos(a) * P, 0))
    size = (BIGBED_PX, round(BIGBED_PX * H / W))

    def shot(files, with_grass):
        s = setup(*size)
        for f_, at in files:
            bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, f_))
            for o in [o for o in s.objects if o.name.startswith("COL_")]:
                bpy.data.objects.remove(o, do_unlink=True)
            for o in bpy.context.selected_objects:
                o.location.z += at
        if with_grass:
            grass(s)
        cam = camera(s, target, W)
        light(s)
        px = rendered(s, tmp)
        foot = world_to_camera_view(s, cam, Vector((0, 0, BED_SOIL)))
        return px, [round(foot.x, 5), round(1 - foot.y, 5)]

    bed_px, foot = shot([("farm_bigbed.glb", 0)], True)
    giants = {}
    for gid, f_ in GIANTS:
        px, _ = shot([(f_, BED_SOIL)], False)
        giants[gid] = px
    return bed_px, {"az": AZ, "el": EL, "w": round(W, 5), "h": round(H, 5), "foot": foot}, giants


PADDOCK_PX = 900
HAY_FLOOR = 0.15  # (the trough's floor: the hay model's foot, farm_ranch.py)
PAD_HALF = {"small": (2.45, 2.0), "big": (4.85, 3.9)}  # (each paddock model's half sizes: paddock-places.js PADDOCK_SIZES, its rails a little out)
PAD_MODEL = {"small": "farm_paddock.glb", "big": "farm_paddock_big.glb"}
# (the farm rework, stage 2c2: each piece's move in the big paddock, in its walking metres (u along, v across, the gate at
# +v; Blender's y is -v): js/world/features/garden/paddock-places.js SHIFT, the same table (written into the JSON's
# "paddock_layout"; tests/node/garden.mjs checks they agree))
SHIFT_BIG = {"trough": [-2.4, 0], "shelter": [2.4, -1.9], "leanto": [2.4, -1.9], "barn": [-2.4, -1.9], "shelter2": [2.4, 1.9], "flower_box": [0.48, 1.9],
             "water_tub": [2.4, 0], "bench": [-2.4, 1.9], "bunting": [-2.4, 1.9], "scarecrow": [0, -1.9], "weathervane": [2.4, -1.9], "lanterns_red": [2.4, -1.9],
             "paper_moons": [2.4, 1.9]}
ROOM_PIECES = [[], ["leanto"], ["leanto", "barn"], ["leanto", "barn", "shelter2"]]


# (stage 5b2: the paddock's decorations, back to front from the window's camera (laid over in this order))
DECO_ORDER = ["scarecrow", "weathervane", "lanterns_red", "water_tub", "bench", "bunting", "paper_moons", "flower_box"]  # (stage 7c2b: the lanterns on the shelter, after its weathervane)


def render_paddock(tmp, size="small"):
    """Stage 5a1: the paddock slantwise (the window's Ranch view), as the big bed's: with its hay full, half and none.
    Stage 2c2: at either size; in the big one the hay, the room's pieces and the decorations moved to their spots."""
    _, right, down = view()
    half = PAD_HALF[size]
    hx, hy = half[0] + ROOM, half[1] + ROOM
    pts = [(sx * hx, sy * hy, 0) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * half[0], sy * half[1], 1.1) for sx in (-1, 1) for sy in (-1, 1)]
    rs = [right(q) for q in pts]
    ds = [down(q) for q in pts]
    W, H = max(rs) - min(rs), max(ds) - min(ds)
    mid_r, mid_d = (max(rs) + min(rs)) / 2, (max(ds) + min(ds)) / 2
    a = math.radians(AZ)
    e = math.radians(EL)
    P = mid_d / math.sin(e)
    target = Vector((math.cos(a) * mid_r + math.sin(a) * P, math.sin(a) * mid_r - math.cos(a) * P, 0))
    size_px = (PADDOCK_PX, round(PADDOCK_PX * H / W))
    pad = PAD_MODEL[size]

    def load(s, f_, piece=None, holdout=False):
        """One model in, its collision shapes out, moved to its spot for this size (piece: its SHIFT key)."""
        bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, f_))
        for o in [o for o in s.objects if o.name.startswith("COL_")]:
            bpy.data.objects.remove(o, do_unlink=True)
        du, dv = SHIFT_BIG.get(piece, (0, 0)) if size == "big" and piece else (0, 0)
        for o in bpy.context.selected_objects:
            if o.parent is None:
                o.location.x += du
                o.location.y -= dv
            if holdout:
                o.is_holdout = True
        return list(bpy.context.selected_objects)

    out = {}
    for level in ("full", "half", "none"):
        s = setup(*size_px)
        load(s, pad)
        if level != "none":
            hay = load(s, "farm_paddock_hay.glb", "trough")
            if level == "half":
                for o in hay:
                    o.scale.z *= 0.5
                    o.location.z += HAY_FLOOR * 0.5  # (shrunk about the trough's floor, not the ground)
        grass(s, half if size == "big" else None)
        camera(s, target, W)
        light(s)
        out[level] = rendered(s, tmp)
    # (stage 5a2: each room level alone, the same camera, the paddock and its hay held out (so the fence in front still
    # hides what's behind it): laid over the hay's picture in the window; stage 2c2: from its pieces)
    rooms = {}
    for n in (1, 2, 3):
        s = setup(*size_px)
        load(s, pad, holdout=True)
        load(s, "farm_paddock_hay.glb", "trough", holdout=True)
        for piece in ROOM_PIECES[n]:
            load(s, "farm_paddock_%s.glb" % piece, piece)
        camera(s, target, W)
        light(s)
        rooms[n] = rendered(s, tmp)
    # (stage 5b2: each decoration alone, the same camera, the paddock and its hay held out (laid over the room's in the
    # window, back to front); rendered again with every room piece held out too, which must come out the same: no hut
    # hides it from this camera (the task review's m7))
    decos = {}
    for key in DECO_ORDER:
        pics = []
        for with_rooms in (False, True):
            s = setup(*size_px)
            load(s, pad, holdout=True)
            load(s, "farm_paddock_hay.glb", "trough", holdout=True)
            if with_rooms:
                for piece in ROOM_PIECES[3]:
                    load(s, "farm_paddock_%s.glb" % piece, piece, holdout=True)
            load(s, "farm_paddock_deco_%s.glb" % key, key)
            camera(s, target, W)
            light(s)
            pics.append(rendered(s, tmp))
        hidden = int((np.abs(pics[0][..., 3] - pics[1][..., 3]) > 0.5).sum())
        print("SUNRISE-SPRITE decoration", size, key, "pixels", int((pics[0][..., 3] > 0.5).sum()), "hidden by the room", hidden)
        if hidden > 12:
            raise SystemExit("SUNRISE-SPRITE ERROR: a hut hides the %s from the window's camera (%s paddock, %d pixels)" % (key, size, hidden))
        decos[key] = pics[0]
    return out, {"az": AZ, "el": EL, "w": round(W, 5), "h": round(H, 5)}, rooms, decos


def resized(px, n):
    """A picture (rows top first, RGBA 0 to 1) to n × n, bilinear, its colours weighted by their alpha."""
    h, w = px.shape[:2]
    ys = (np.arange(n) + 0.5) * h / n - 0.5
    xs = (np.arange(n) + 0.5) * w / n - 0.5
    y0 = np.clip(np.floor(ys).astype(int), 0, h - 1)
    x0 = np.clip(np.floor(xs).astype(int), 0, w - 1)
    y1, x1 = np.clip(y0 + 1, 0, h - 1), np.clip(x0 + 1, 0, w - 1)
    fy, fx = (ys - np.floor(ys))[:, None, None], (xs - np.floor(xs))[None, :, None]
    pre = px.copy()
    pre[..., :3] *= pre[..., 3:4]
    out = (pre[y0][:, x0] * (1 - fy) * (1 - fx) + pre[y0][:, x1] * (1 - fy) * fx + pre[y1][:, x0] * fy * (1 - fx) + pre[y1][:, x1] * fy * fx)
    a = out[..., 3:4]
    out[..., :3] = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
    return out


def giant_pop(n):
    """Stage 5b1: the giant pop: a gold eight-pointed burst with a cream heart, a plum edge (shown a moment after a giant)."""
    yy, xx = np.mgrid[0:n, 0:n] + 0.5
    dx, dy = xx - n / 2, yy - n / 2
    r = np.hypot(dx, dy)
    th = np.arctan2(dy, dx)
    rim = (n / 2 - 4) * (0.5 + 0.5 * np.abs(np.cos(4 * th)) ** 5)  # (eight sharp points: a star burst)
    inside = np.clip(rim - r, 0, 1)
    edge = inside * np.clip(r - (rim - 5), 0, 1)
    gold = np.array([1.0, 0.78, 0.26, 1.0], np.float32)
    cream = np.array([1.0, 0.97, 0.86, 1.0], np.float32)
    plum = np.array([0.29, 0.208, 0.4, 1.0], np.float32)
    out = gold[None, None, :] * inside[..., None]
    heart = np.clip(n * 0.18 - r, 0, 1)[..., None]
    out = out * (1 - heart) + cream * heart * inside[..., None]
    out = out * (1 - edge[..., None]) + plum * edge[..., None]
    out[..., 3] = inside
    return out.astype(np.float32)


def mosquito_puff(n):
    """Stage 5c3: a cloud of mosquitoes: a cream bubble with a plum edge (as the goods'), inside a soft grey puff and a
    swarm of small dark specks, each with two pale wing dots (a little cloud of them, never one drawn up close)."""
    yy, xx = np.mgrid[0:n, 0:n] + 0.5
    d = np.hypot(xx - n / 2, yy - n / 2)
    cream = np.array([1.0, 0.973, 0.91, 1.0], np.float32)
    plum = np.array([0.29, 0.208, 0.4, 1.0], np.float32)
    grey = np.array([0.78, 0.8, 0.84, 1.0], np.float32)
    dark = np.array([0.16, 0.14, 0.2, 1.0], np.float32)
    wing = np.array([0.93, 0.95, 0.98, 1.0], np.float32)
    r = n / 2 - 2
    inside = np.clip(r - d, 0, 1)
    ring = np.clip(r - d, 0, 1) * np.clip(d - (r - 5), 0, 1)
    out = cream[None, None, :] * inside[..., None]
    # (the puff: three soft rounds together, low in the bubble)
    puff = np.zeros((n, n), np.float32)
    for cx, cy, rr in ((0.36, 0.58, 0.2), (0.6, 0.55, 0.22), (0.48, 0.44, 0.21)):
        puff = np.maximum(puff, np.clip((rr * n - np.hypot(xx - cx * n, yy - cy * n)) / (0.06 * n), 0, 1))
    puff *= 0.55 * inside
    out[..., :3] = out[..., :3] * (1 - puff[..., None]) + grey[:3] * puff[..., None]
    # (the swarm: specks scattered over the puff, each a dark body and two pale wings)
    rng = np.random.RandomState(53)
    for _ in range(14):
        cx, cy = (0.28 + 0.44 * rng.rand()) * n, (0.3 + 0.38 * rng.rand()) * n
        for (ox, oy, rad, col) in ((-0.035, -0.025, 0.028, wing), (0.035, -0.025, 0.028, wing), (0.0, 0.0, 0.026, dark)):
            m = np.clip((rad * n - np.hypot(xx - (cx + ox * n), yy - (cy + oy * n))) / 1.2, 0, 1) * inside
            out[..., :3] = out[..., :3] * (1 - m[..., None]) + col[:3] * m[..., None]
    out[..., :3] = out[..., :3] * (1 - ring[..., None]) + plum[:3] * ring[..., None]
    out[..., 3] = inside
    return out.astype(np.float32)


def bubble_atlas(goods):
    """Stage 5a2: the bubbles: a row of BUBBLE_PX slots, each a cream round with a plum edge and the good's picture."""
    n = BUBBLE_PX
    atlas = np.zeros((n, n * len(BUBBLES), 4), np.float32)
    yy, xx = np.mgrid[0:n, 0:n] + 0.5
    d = np.hypot(xx - n / 2, yy - n / 2)
    cream = np.array([1.0, 0.973, 0.91, 1.0], np.float32)  # (#FFF8E8)
    plum = np.array([0.29, 0.208, 0.4, 1.0], np.float32)  # (#4A3566)
    r = n / 2 - 2
    edge = 5
    for i, g in enumerate(BUBBLES):
        if g == "giant":
            atlas[:, i * n:(i + 1) * n] = giant_pop(n)
            continue
        if g == "mosquitoes":
            atlas[:, i * n:(i + 1) * n] = mosquito_puff(n)
            continue
        slot = np.zeros((n, n, 4), np.float32)
        inside = np.clip(r - d, 0, 1)[..., None]
        ring = np.clip(r - d, 0, 1) * np.clip(d - (r - edge), 0, 1)
        slot[...] = cream * inside
        slot[...] = slot * (1 - ring[..., None]) + plum * ring[..., None] * inside
        pic = resized(goods[g], int(n * 0.74))
        o = (n - pic.shape[0]) // 2
        a = pic[..., 3:4] * (np.clip(r - edge - d[o:o + pic.shape[0], o:o + pic.shape[1]], 0, 1)[..., None])
        win = slot[o:o + pic.shape[0], o:o + pic.shape[1]]
        win[..., :3] = win[..., :3] * (1 - a) + pic[..., :3] * a
        atlas[:, i * n:(i + 1) * n] = slot
    return atlas


def save_webp(name, px, quality=None):
    """px (RGBA 0 to 1, top row first) saved as SUNRISE/name, a WebP with its see-through edge (quality: lossy at that
    quality, the picture sheets'; else Blender's own)."""
    path = os.path.join(SUNRISE, name)
    h_, w_ = px.shape[:2]
    im = bpy.data.images.new(name, w_, h_, alpha=True)
    im.pixels.foreach_set(px[::-1].ravel())
    im.filepath_raw = path
    im.file_format = "WEBP"
    if quality:
        im.save(quality=quality)
    else:
        im.save()
    bpy.data.images.remove(im)
    return [w_, h_]


SHEET_Q = 80  # (the farm rework, stage 2b: the picture sheets as lossy WebP at this quality (the PNGs were at their size
# limits; at 80 sheet 1 is about 350 KB of its 400, where 90 made it bigger than the PNG); looked at close up against
# the PNG's)


def palette_png(path, rgba):
    """Writes the sheet (rows top first, RGBA 0 to 1) as an 8-bit palette PNG: 250 colours found by k-means over the
    pixels that show (their alpha too, for the soft edges), colour 0 see-through. Blender can't save one; numpy and
    zlib can (a PNG is a few chunks)."""
    import struct
    import zlib
    h, w, _ = rgba.shape
    px = np.clip(np.round(rgba * 255), 0, 255).astype(np.float32).reshape(-1, 4)
    seen = px[:, 3] > 0
    pts = px[seen]
    rng = np.random.default_rng(5)
    sample = pts[rng.choice(len(pts), min(len(pts), 90000), replace=False)]
    K = 250  # (stage 5d: 250, not 255, keeps the sheet of 86 cells under its 400 KB, with no banding seen)
    centres = sample[rng.choice(len(sample), K, replace=False)].copy()

    def nearest(x, c):
        out = np.empty(len(x), np.int64)
        cc = (c * c).sum(1)
        for i in range(0, len(x), 20000):
            out[i:i + 20000] = (cc[None, :] - 2 * x[i:i + 20000] @ c.T).argmin(1)
        return out

    for _ in range(16):
        lab = nearest(sample, centres)
        n = np.bincount(lab, minlength=K).astype(np.float32)
        for ch in range(4):
            sums = np.bincount(lab, weights=sample[:, ch], minlength=K)
            centres[:, ch] = np.where(n > 0, sums / np.maximum(n, 1), centres[:, ch])
        empty = np.where(n == 0)[0]
        if len(empty):
            centres[empty] = sample[rng.choice(len(sample), len(empty), replace=False)]
    index = np.zeros(h * w, np.uint8)
    index[seen] = (nearest(pts, centres) + 1).astype(np.uint8)
    pal = np.clip(np.round(centres), 0, 255).astype(np.uint8)
    plte = bytes(3) + pal[:, :3].tobytes()
    trns = bytes(1) + pal[:, 3].tobytes()
    rows = index.reshape(h, w)
    raw = b"".join(b"\x00" + rows[y].tobytes() for y in range(h))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)

    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 3, 0, 0, 0)) + chunk(b"PLTE", plte)
                + chunk(b"tRNS", trns) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def before():
    """The sheet as it was (stage 5b3b's check): its cells by name, RGBA 0 to 1, top row first; {} when there's none."""
    js = os.path.join(SUNRISE, "farm_sprites.json")
    if not os.path.exists(js):
        return {}
    with open(js, encoding="utf-8") as f:
        old = json.load(f)
    # (the sheet the JSON names (stage 2b: a WebP), the old PNG if it names none; named but missing or unreadable: an
    # error, never a quiet "nothing to compare")
    png = os.path.join(SUNRISE, old.get("file") or "farm_sprites.png")
    if not os.path.exists(png):
        if old.get("file"):
            raise SystemExit("SUNRISE-SPRITE ERROR: the JSON names %s but it isn't there" % old["file"])
        return {}
    img = bpy.data.images.load(png)
    w, h = img.size
    px = np.array(img.pixels[:], np.float32).reshape(h, w, 4)[::-1]
    bpy.data.images.remove(img)
    out = {}
    for name, i in old["cells"].items():
        r, c = divmod(i, old["cols"])
        out[name] = px[r * old["cell"]:(r + 1) * old["cell"], c * old["cell"]:(c + 1) * old["cell"]].copy()
    return out


# (the farm rework: animals remade on purpose, each named: their cells aren't compared with the sheet before. Stage 2b:
# the chicken (farm_chicken.py, approved 30 December 2026); stage 4a: the duck, sheep, cow, pig and alpaca. Emptied
# again once the sheet has them.)
REMADE = set()  # (emptied after stage 4a's sheet 1: later runs compare every animal with it)


def main():
    rows = math.ceil(len(CELLS) / COLS)
    sheet = np.zeros((rows * CELL, COLS * CELL, 4), np.float32)
    tmp = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "farm_cell.png")
    cells, metres, feet, boxes = {}, {}, {}, {}
    goods = {}
    was = before()
    for i, (name, file, *more) in enumerate(CELLS):
        on_mound = bool(more and more[0])
        px, scale, foot = render_cell(os.path.join(SUNRISE, file), tmp, on_mound, more[1] if len(more) > 1 else False)
        # (stage 5b3b: each ordinary animal's cell the same as before, within a little (its picture's bands a touch
        # shorter, between the halves' gutters; the old sheet's 255 colours): its shape the same, its colours close)
        if name.startswith("animal.") and "~" not in name and name in was and name in REMADE:
            print("SUNRISE-SPRITE remade on purpose:", name, "(not compared)")
        elif name.startswith("animal.") and "~" not in name and name in was:
            old = was[name]
            shape = int((np.abs(old[..., 3] - px[..., 3]) > 0.5).sum())
            seen = (old[..., 3] > 0.5) & (px[..., 3] > 0.5)
            colour = float(np.abs(old[..., :3] - px[..., :3])[seen].mean()) if seen.any() else 1.0
            print("SUNRISE-SPRITE same as before", name, "shape off", shape, "px; colours off", round(colour, 4))
            if shape > 40 or colour > 0.04:  # (the farm rework, stage 2b: 0.04, was 0.03: the sheet before is a lossy WebP now)
                raise SystemExit("SUNRISE-SPRITE ERROR: %s's cell isn't the same as before (%d px of its shape, %.4f in its colours)" % (name, shape, colour))
        if name in BUBBLES:
            goods[name] = px
        r, c = divmod(i, COLS)
        sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = px
        cells[name] = i
        metres[name] = round(scale, 4)
        feet[name] = [round(foot[0], 4), round(foot[1], 4)]
        # (where the picture shows in its cell (its pixels more than half seen), as shares: left, top, right, bottom; the
        # window puts a bug on the plant by it, not on the cell's empty corners)
        seen = np.argwhere(px[:, :, 3] > 0.5)
        if len(seen):
            (y0, x0), (y1, x1) = seen.min(0), seen.max(0)
            boxes[name] = [round(x0 / CELL, 4), round(y0 / CELL, 4), round((x1 + 1) / CELL, 4), round((y1 + 1) / CELL, 4)]
        print("SUNRISE-SPRITE", name, "cell", i)
    # (the farm rework, stage 2b: a WebP named by its cell count (as sheet 2), its name in the JSON; the one it replaces
    # kept for a page already open, older ones deleted)
    sheet_name = "farm_sprites_1_%d.webp" % len(CELLS)
    save_webp(sheet_name, sheet, SHEET_Q)
    png = os.path.join(SUNRISE, sheet_name)
    old_js_ = os.path.join(SUNRISE, "farm_sprites.json")
    prev = "farm_sprites.png"
    if os.path.exists(old_js_):
        with open(old_js_, encoding="utf-8") as f:
            prev = json.load(f).get("file") or prev
    tidy_sheets(r"farm_sprites(_1_\d+\.webp|\.png)", prev, sheet_name)
    field_px, field_view, check = render_field(tmp)
    # (the field's picture: a palette PNG, or WebP with its see-through edge if that's smaller: the smaller is kept)
    field_png = os.path.join(SUNRISE, "farm_field_slant.png")
    palette_png(field_png, field_px)
    field_webp = os.path.join(SUNRISE, "farm_field_slant.webp")
    h_, w_ = field_px.shape[:2]
    im = bpy.data.images.new("farm_field_slant", w_, h_, alpha=True)
    im.pixels.foreach_set(field_px[::-1].ravel())
    im.filepath_raw = field_webp
    im.file_format = "WEBP"
    im.save()  # (as it is: save_render would put the view transform on pixels that already have it)
    keep = field_webp if os.path.getsize(field_webp) < os.path.getsize(field_png) else field_png
    for f_ in (field_png, field_webp):
        if f_ != keep:
            os.remove(f_)
    field_png = keep
    field = dict(field_view, file=os.path.basename(keep), px=[w_, h_], check=check)
    # (stage 4e: the big bed's picture and its giants')
    bed_px, bed_view, giants = render_bigbed(tmp)
    bigbed = dict(bed_view, file="farm_bigbed_slant.webp", px=save_webp("farm_bigbed_slant.webp", bed_px), giants={})
    for gid, px in giants.items():
        name = "farm_" + gid.split(".")[1] + "_slant.webp"
        save_webp(name, px)
        bigbed["giants"][gid] = name
    # (stage 5a1: the paddock's pictures: its hay full, half and none; stage 2c2: the big paddock's too)
    pads = {}
    for size, prefix in (("small", "farm_paddock_"), ("big", "farm_paddock_big_")):
        pad_px, pad_view, room_px, deco_px = render_paddock(tmp, size)
        paddock = dict(pad_view, files={}, rooms={}, decos={}, deco_order=DECO_ORDER)
        for level, px in pad_px.items():
            name = prefix + level + ".webp"
            save_webp(name, px)
            paddock["files"][level] = name
        for n, px in room_px.items():
            name = prefix + "room%d.webp" % n
            save_webp(name, px)
            paddock["rooms"][str(n)] = name
        paddock["deco_boxes"] = {}
        for key, px in deco_px.items():
            name = prefix + "deco_%s.webp" % key
            save_webp(name, px)
            paddock["decos"][key] = name
            # (where it shows in the picture, in pixels: the Merchant tab's card shows that part)
            ys, xs = np.nonzero(px[..., 3] > 0.5)
            paddock["deco_boxes"][key] = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
            paddock["px"] = [int(px.shape[1]), int(px.shape[0])]
        pads[size] = paddock
    paddock = pads["small"]
    # (stage 5a2: the bubble atlas)
    bub = bubble_atlas(goods)
    bubbles = {"file": "farm_bubbles.webp", "px": save_webp("farm_bubbles.webp", bub), "slot": BUBBLE_PX, "slots": {g: i for i, g in enumerate(BUBBLES)}}
    # (stage 6b2: the second sheet kept as it is (its own run: `-- sheet2`), so a run of this one never drops it)
    old_js = os.path.join(SUNRISE, "farm_sprites.json")
    keep2 = keepd = keepm = None
    if os.path.exists(old_js):
        with open(old_js, encoding="utf-8") as f:
            old_map = json.load(f)
        keep2, keepd = old_map.get("sheet2"), old_map.get("field_decos")  # (stage 7c2b: the field decorations' pieces too: their own run)
        keepm = old_map.get("more")  # (the farm rework, stage 3a1: the growing stages' sheets: their own run, `-- more`)
    out = {"file": sheet_name, "cell": CELL, "cols": COLS, "cells": cells, "metres": metres, "feet": feet, "boxes": boxes, "field": field, "bigbed": bigbed, "paddock": paddock,
           "paddock_big": pads["big"], "paddock_layout": SHIFT_BIG, "bubbles": bubbles}
    if keep2:
        out["sheet2"] = keep2
    if keepd:
        out["field_decos"] = keepd
    if keepm:
        out["more"] = keepm
    with open(os.path.join(SUNRISE, "farm_sprites.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(out, f, indent=1)
        f.write("\n")
    print("SUNRISE-SPRITE wrote", png, os.path.getsize(png) // 1024, "KB;", field_png, os.path.getsize(field_png) // 1024, "KB")
    print("SUNRISE-SPRITE field", json.dumps(field_view))


def tidy_sheets(pattern, prev, new):
    """Stage 7h: the sheets older than the one being replaced deleted (`pattern` a regular expression for the family's
    files). The new one and the one it replaces are kept: a page already open loads its sheet by the name it read when
    it opened."""
    import re
    for f in os.listdir(SUNRISE):
        if re.fullmatch(pattern, f) and f not in (prev, new):
            os.remove(os.path.join(SUNRISE, f))
            print("SUNRISE-SPRITE deleted the old", f)


def sheet2():
    """Stage 6b2: the second sheet (CELLS2): farm_sprites_2_<cells>.webp (a PNG before stage 2b), its cells, metres, feet and boxes as "sheet2" in the JSON;
    the first sheet, the field's and the rest untouched."""
    js = os.path.join(SUNRISE, "farm_sprites.json")
    with open(js, encoding="utf-8") as f:
        data = json.load(f)
    rows = math.ceil(len(CELLS2) / COLS)
    sheet = np.zeros((rows * CELL, COLS * CELL, 4), np.float32)
    tmp = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "farm_cell.png")
    cells, metres, feet, boxes = {}, {}, {}, {}
    for i, (name, file, *more) in enumerate(CELLS2):
        px, scale, foot = render_cell(os.path.join(SUNRISE, file), tmp, bool(more and more[0]), more[1] if len(more) > 1 else False)  # (stage 7g3: a coat's slot too)
        r, c = divmod(i, COLS)
        sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = px
        cells[name] = i
        metres[name] = round(scale, 4)
        feet[name] = [round(foot[0], 4), round(foot[1], 4)]
        seen = np.argwhere(px[:, :, 3] > 0.5)
        if len(seen):
            (y0, x0), (y1, x1) = seen.min(0), seen.max(0)
            boxes[name] = [round(x0 / CELL, 4), round(y0 / CELL, 4), round((x1 + 1) / CELL, 4), round((y1 + 1) / CELL, 4)]
        print("SUNRISE-SPRITE sheet2", name, "cell", i)
    # (stage 6d: its file named by its cell count, so a page holding an older layout never reads a newer picture with it;
    # stage 7h: the one it replaces kept, older ones deleted)
    name = "farm_sprites_2_%d.webp" % len(CELLS2)  # (the farm rework, stage 2b: WebP)
    png = os.path.join(SUNRISE, name)
    save_webp(name, sheet, SHEET_Q)
    tidy_sheets(r"farm_sprites_2(_\d+)?\.(png|webp)", (data.get("sheet2") or {}).get("file"), name)
    data["sheet2"] = {"file": name, "cols": COLS, "cells": cells, "metres": metres, "feet": feet, "boxes": boxes}
    with open(js, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=1)
        f.write("\n")
    print("SUNRISE-SPRITE wrote", png, os.path.getsize(png) // 1024, "KB")


# ----- Stage 7b: the field's decorations, as pieces with their feet (as the plants are), from the field picture's own
# camera with the field held out: each piece cropped to its box on a sheet of its own (farm_field_decos_<n>.webp), its
# place over the field's picture (shares of it) and its foot (the field's metres, the game's x and z) in the JSON's
# "field_decos"; the field's picture untouched. A piece never covers a plot's foot (checked here) -----
FIELD_DECO_FILES = ["fielddeco_path_gravel", "fielddeco_arch_wood", "fielddeco_caps_acorn", "fielddeco_border_marigold",
                    "fielddeco_path_shell", "fielddeco_path_brick", "fielddeco_arch_wisteria", "fielddeco_arch_lantern",
                    "fielddeco_caps_copper", "fielddeco_caps_lantern", "fielddeco_border_lavender", "fielddeco_border_tulip",
                    "fielddeco_border_redlantern", "fielddeco_arch_moongate", "fielddeco_border_osmanthus", "fielddeco_caps_rabbit"]  # (7b1's four, 7b2's eight, 7c1's event border, 7c2a's moon gate, 7g2's osmanthus border)


def field_camera():
    """render_field's camera: the target and the picture's width in metres, and its pixel size."""
    _, right, down = view()
    hx, hy = 4.32 / 2, 5.92 / 2
    pts = [(sx * (hx + ROOM), sy * (hy + ROOM), 0) for sx in (-1, 1) for sy in (-1, 1)] + [(sx * hx, sy * hy, 0.27) for sx in (-1, 1) for sy in (-1, 1)]
    rs = [right(q) for q in pts]
    ds = [down(q) for q in pts]
    W, H = max(rs) - min(rs), max(ds) - min(ds)
    mid_r, mid_d = (max(rs) + min(rs)) / 2, (max(ds) + min(ds)) / 2
    a = math.radians(AZ)
    e = math.radians(EL)
    P = mid_d / math.sin(e)
    target = Vector((math.cos(a) * mid_r + math.sin(a) * P, math.sin(a) * mid_r - math.cos(a) * P, 0))
    return target, W, (FIELD_PX, round(FIELD_PX * H / W))


def piece_of(name, c):
    """Which piece of a decoration a loose part belongs to (its middle c, Blender's x and y: the front is -y)."""
    hx, hy = 4.32 / 2, 5.92 / 2
    if "caps" in name:
        return ("l" if c.x < 0 else "r") + ("f" if c.y < 0 else "b")
    if "border" in name:
        if abs(c.x) > hx:
            return ("l" if c.x < 0 else "r") + ("f" if c.y < 0 else "b")  # (a side, its front or back run)
        return ("f" if c.y < 0 else "b") + ("l" if c.x < 0 else "r")
    return "all"


EXTRA_TOP = 320  # (pixels of room above the field's picture: a tall piece at the back rises above it, as the plants may)


def field_cam(s, target, W, size):
    """The field's camera, moved up by half the extra room: the field's picture is the canvas's lower part."""
    cam = camera(s, target, W)
    cam.data.sensor_fit = "HORIZONTAL"  # (the scale is the width's, whatever the canvas's height)
    bpy.context.view_layer.update()
    up = cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
    cam.location += up * (EXTRA_TOP / 2 * W / size[0])
    bpy.context.view_layer.update()
    return cam


def field_decos():
    target, W, size0 = field_camera()
    size = (size0[0], size0[1] + EXTRA_TOP)
    tmp = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "farm_deco.png")
    js = os.path.join(SUNRISE, "farm_sprites.json")
    with open(js, encoding="utf-8") as f:
        data = json.load(f)
    # (every plot's foot in the picture: the soil's middle of each plot, by grow.js's layout (2 x 3 a bed))
    s = setup(*size)
    cam = field_cam(s, target, W, size0)
    feet_px = []
    for plot in range(24):
        bed, spot = divmod(plot, 6)
        bx = 1.28 * (1 if bed % 2 else -1)
        by = 1.68 * (-1 if bed // 2 else 1)  # (beds 2 and 3 are the front ones: the game's +z, Blender's -y)
        col, row = spot % 2, spot // 2
        x = bx + (col - 0.5) * 0.8
        y = by + (1 - row) * 0.8
        v = world_to_camera_view(s, cam, Vector((x, y, SOIL)))
        feet_px.append((v.x * size[0], (1 - v.y) * size[1]))
    pieces = []
    for name in FIELD_DECO_FILES:
        s = setup(*size)
        bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, "farm_field.glb"))
        for o in [o for o in s.objects if o.name.startswith("COL_")]:
            bpy.data.objects.remove(o, do_unlink=True)
        for o in bpy.context.selected_objects:
            o.is_holdout = True
        bpy.ops.import_scene.gltf(filepath=os.path.join(SUNRISE, name + ".glb"))
        deco = [o for o in bpy.context.selected_objects if o.type == "MESH" and not o.name.startswith("COL_")]
        for o in [o for o in s.objects if o.name.startswith("COL_")]:
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.ops.object.select_all(action="DESELECT")
        for o in deco:
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
        bpy.ops.mesh.separate(type="LOOSE")
        parts = [o for o in s.objects if o.type == "MESH" and not o.is_holdout]
        groups = {}
        for o in parts:
            pts = [o.matrix_world @ v.co for v in o.data.vertices]
            c = sum(pts, Vector()) / max(1, len(pts))
            groups.setdefault(piece_of(name, c), []).append((o, c))
        cam = field_cam(s, target, W, size0)
        light(s)
        for key, members in sorted(groups.items()):
            for o in parts:
                o.hide_render = all(o is not m for m, _ in members)
            px = rendered(s, tmp)
            seen = np.argwhere(px[:, :, 3] > 0.02)
            if not len(seen):
                continue
            (y0, x0), (y1, x1) = seen.min(0), seen.max(0)
            x0, y0, x1, y1 = max(0, x0 - 2), max(0, y0 - 2), min(size[0] - 1, x1 + 2), min(size[1] - 1, y1 + 2)
            crop = px[y0:y1 + 1, x0:x1 + 1]
            # (its foot: the middle of its parts on the ground, the game's x and z (Blender's x and -y))
            c = sum((c for _, c in members), Vector()) / len(members)
            covered = [i for i, (fx, fy) in enumerate(feet_px) if "path" not in name and x0 <= fx <= x1 and y0 <= fy <= y1 and px[int(fy), int(fx), 3] > 0.5]
            if covered:
                raise SystemExit("SUNRISE-SPRITE ERROR: the %s (%s) covers plot %s's foot in the window" % (name, key, covered))
            pieces.append({"deco": name.replace("fielddeco_", ""), "key": key, "px": crop, "box": [x0, y0, x1 + 1, y1 + 1], "foot": [round(c.x, 3), round(-c.y, 3)]})
            print("SUNRISE-SPRITE field decoration", name, key, "box", [int(x0), int(y0), int(x1), int(y1)])
    # (the sheet: the pieces side by side in rows up to the field picture's width)
    rows, x, y, row_h, at = [], 0, 0, 0, []
    for p in pieces:
        h, w = p["px"].shape[:2]
        if x + w > size[0]:
            x, y, row_h = 0, y + row_h, 0
        at.append((x, y))
        x += w
        row_h = max(row_h, h)
    sheet = np.zeros((y + row_h, size[0], 4), np.float32)
    out = {}
    for p, (sx, sy) in zip(pieces, at):
        h, w = p["px"].shape[:2]
        sheet[sy:sy + h, sx:sx + w] = p["px"]
        x0, y0, x1, y1 = p["box"]
        out.setdefault(p["deco"], []).append({"key": p["key"], "cell": [int(sx), int(sy), int(w), int(h)], "at": [round(x0 / size0[0], 5), round((y0 - EXTRA_TOP) / size0[1], 5), round((x1 - x0) / size0[0], 5), round((y1 - y0) / size0[1], 5)], "foot": p["foot"]})
    fname = "farm_field_decos_%d.webp" % len(pieces)  # (the farm rework, stage 2b: WebP)
    png = os.path.join(SUNRISE, fname)
    save_webp(fname, sheet, SHEET_Q)
    tidy_sheets(r"farm_field_decos_\d+\.(png|webp)", (data.get("field_decos") or {}).get("file"), fname)  # (stage 7h)
    data["field_decos"] = {"file": fname, "px": [int(sheet.shape[1]), int(sheet.shape[0])], "pieces": out}
    with open(js, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=1)
        f.write("\n")
    print("SUNRISE-SPRITE wrote", png, os.path.getsize(png) // 1024, "KB,", len(pieces), "pieces")


# ----- The farm rework, stage 3a1: each growing stage's own look (PRD R9: young the leafy plant, growing its buds): their
# cells ("<crop>:leafy", "<crop>:bloom") on sheets of their own, one a crop batch (farm_sprites_<3 + i>_<cells>.webp, the
# JSON's "more" list, in order); each cell as the field draws it (a crop's own mound held out, the shared one under it)
MORE = [
    # (stage 3a1: grade 1)
    [(crop + ":" + st, model + "_" + st + ".glb", on) for crop, model, on in (
        ("veg.radish", "crop_radish", False), ("veg.potato", "crop_potato", False), ("veg.cress", "crop_cress", False),
        ("veg.carrot", "farm_carrots", True), ("flower.sunflower", "crop_sunflower", False), ("veg.spring_onion", "crop_spring_onion", False),
        ("veg.cabbage", "farm_cabbage", True), ("veg.pumpkin", "crop_pumpkin", False), ("veg.lettuce", "farm_lettuce", True),
        ("fruit.tomato", "farm_tomato_tripod", True), ("fruit.strawberry", "crop_strawberry", False), ("flower.tulip", "plant_tulip", False))
     for st in ("leafy", "bloom")],
    # (stage 3a2: grade 2, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("veg.corn", "crop_corn"),
        ("flower.rose", "crop_roses"),
        ("fruit.watermelon", "crop_watermelon"),
        ("veg.squash", "crop_squash"),
        ("veg.onion", "crop_onion"),
        ("fruit.blueberry", "crop_blueberries"),
        ("veg.beans", "crop_beans"),
        ("veg.peas", "crop_peas"),
    ) for st in ("leafy", "bloom")],
    # (stage 3b: grades 3 and 4, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("veg.garlic", "crop_garlic"),
        ("flower.lily", "crop_lilies"),
        ("fruit.melon", "crop_melon"),
        ("veg.sugar_cane", "crop_sugar_cane"),
        ("veg.pepper", "crop_peppers"),
        ("fruit.raspberry", "crop_raspberries"),
        ("veg.cucumber", "crop_cucumber"),
        ("veg.wheat", "crop_wheat"),
        ("veg.sweet_potato", "crop_sweet_potato"),
        ("veg.rice", "crop_rice"),
        ("flower.cotton", "crop_cotton"),
        ("fruit.pineapple", "crop_pineapple"),
        ("fruit.avocado", "crop_avocado"),
        ("veg.eggplant", "crop_eggplant"),
        ("flower.lavender", "crop_lavender"),
        ("veg.leek", "crop_leeks"),
        ("veg.asparagus", "crop_asparagus"),
    ) for st in ("leafy", "bloom")],
    # (stage 3c: grade 5, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("veg.ginger", "crop_ginger"),
        ("fruit.peach", "crop_peaches"),
        ("fruit.pomegranate", "crop_pomegranate"),
        ("fruit.fig", "crop_figs"),
        ("fruit.kiwi", "crop_kiwi"),
        ("fruit.cherry", "crop_cherries"),
        ("flower.orchid", "crop_orchids"),
        ("veg.taro", "crop_taro"),
        ("fruit.mango", "crop_mango"),
    ) for st in ("leafy", "bloom")],
    # (stage 3d: grades 6 and 7, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("fruit.coconut", "crop_coconut"),
        ("flower.peony", "crop_peonies"),
        ("fruit.papaya", "crop_papaya"),
        ("fruit.macadamia", "crop_macadamia"),
        ("fruit.lychee", "crop_lychee"),
        ("veg.tea", "crop_tea"),
        ("veg.bamboo", "crop_bamboo"),
        ("veg.artichoke", "crop_artichoke"),
        ("flower.lotus", "crop_lotus"),
        ("veg.coffee", "crop_coffee"),
        ("veg.vanilla", "crop_vanilla"),
        ("veg.ginseng", "crop_ginseng"),
        ("veg.yam", "crop_yam"),
        ("fruit.cocoa", "crop_cocoa"),
        ("flower.cherry_blossom", "crop_cherry_blossom"),
        ("flower.saffron", "crop_saffron"),
        ("fruit.starfruit", "crop_starfruit"),
        ("fruit.olive", "crop_olives"),
        ("flower.moonflower", "crop_moonflowers"),
    ) for st in ("leafy", "bloom")],
    # (stage 3e1: the special, precious and guard plants, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("fruit.grape", "crop_grapes"),
        ("flower.honey_bush", "crop_honey_bush"),
        ("flower.marigold", "crop_marigolds"),
        ("flower.clover", "crop_clover"),
        ("fruit.lantern_tree", "crop_lantern_tree"),
        ("fruit.dusk_melon", "crop_dusk_melon"),
        ("flower.glass_rose", "crop_glass_roses"),
        ("fruit.wishing_berry", "crop_wishing_berries"),
        ("fruit.guard_berry", "crop_guard_berry"),
    ) for st in ("leafy", "bloom")],
    # (stage 3e2: the event plants, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("fruit.mandarin", "crop_mandarins"),
        ("flower.plum_blossom", "crop_plum_blossom"),
        ("fruit.dragon_fruit", "crop_dragon_fruit"),
        ("flower.moon_cake_blossom", "crop_moon_cake_blossom"),
        ("fruit.pomelo", "crop_pomelos"),
        ("flower.osmanthus", "crop_osmanthus"),
        ("fruit.moonlit_pomelo", "crop_moonlit_pomelo"),
        ("flower.moon_palace_osmanthus", "crop_moon_palace_osmanthus"),
    ) for st in ("leafy", "bloom")],
    # (stage 3e3: the travel crops, on the shared mound)
    [(crop + ":" + st, model + "_" + st + ".glb", True) for crop, model in (
        ("veg.sea_kale", "crop_sea_kale"),
        ("fruit.cloudberry", "crop_cloudberries"),
        ("flower.bluebell", "crop_bluebells"),
        ("fruit.cape_gooseberry", "crop_cape_gooseberry"),
        ("veg.wasabi", "crop_wasabi"),
        ("flower.flax", "crop_flax"),
        ("fruit.passion_fruit", "crop_passion_fruit"),
        ("fruit.prickly_pear", "crop_prickly_pear"),
        ("fruit.travel_berry", "crop_travel_berry"),
    ) for st in ("leafy", "bloom")],
]


def more():
    js = os.path.join(SUNRISE, "farm_sprites.json")
    with open(js, encoding="utf-8") as f:
        data = json.load(f)
    tmp = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "farm_cell.png")
    old = data.get("more") or []
    out = []
    for i, batch in enumerate(MORE):
        rows = math.ceil(len(batch) / COLS)
        sheet = np.zeros((rows * CELL, COLS * CELL, 4), np.float32)
        cells, metres, feet, boxes = {}, {}, {}, {}
        for j, (name, file, *more_) in enumerate(batch):
            px, scale, foot = render_cell(os.path.join(SUNRISE, file), tmp, bool(more_ and more_[0]))
            r, c = divmod(j, COLS)
            sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = px
            cells[name] = j
            metres[name] = round(scale, 4)
            feet[name] = [round(foot[0], 4), round(foot[1], 4)]
            seen = np.argwhere(px[:, :, 3] > 0.5)
            if len(seen):
                (y0, x0), (y1, x1) = seen.min(0), seen.max(0)
                boxes[name] = [round(x0 / CELL, 4), round(y0 / CELL, 4), round((x1 + 1) / CELL, 4), round((y1 + 1) / CELL, 4)]
            print("SUNRISE-SPRITE more", i, name, "cell", j)
        name = "farm_sprites_%d_%d.webp" % (3 + i, len(batch))
        save_webp(name, sheet, SHEET_Q)
        tidy_sheets(r"farm_sprites_%d_\d+\.webp" % (3 + i), (old[i] if i < len(old) else {}).get("file"), name)
        out.append({"file": name, "cols": COLS, "cells": cells, "metres": metres, "feet": feet, "boxes": boxes})
        print("SUNRISE-SPRITE wrote", name, os.path.getsize(os.path.join(SUNRISE, name)) // 1024, "KB")
    data["more"] = out
    with open(js, "w", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, indent=1)
        f.write("\n")


if "--" in sys.argv and "sheet2" in sys.argv[sys.argv.index("--") + 1:]:
    sheet2()
elif "--" in sys.argv and "more" in sys.argv[sys.argv.index("--") + 1:]:
    more()
elif "--" in sys.argv and "fielddecos" in sys.argv[sys.argv.index("--") + 1:]:
    field_decos()
else:
    main()

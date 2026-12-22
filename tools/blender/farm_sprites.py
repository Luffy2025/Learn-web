"""The farm screen's pictures (docs/design/GARDEN_FARM_PRD.md, R1 and R10; js/world/features/garden/farm.js): one
sprite sheet rendered from the crops' own 3D models, so the 2D farm and the 3D garden always match. Each cell is a
model seen from one three-quarter camera, soft light, on a transparent background, 192 px (shown at 96 or less: sharp
on phones). The seed mound and the sprout are one cell each (the same for every crop); each crop has its ripe model's
cell (young and growing are that picture drawn smaller, by CSS).

  Writes assets/world/sunrise/farm_sprites.png and farm_sprites.json ({ cell, cols, cells: { name: index } }).
  Run:  & "<blender.exe>" -b --factory-startup --python-exit-code 1 --python tools/blender/farm_sprites.py
  (tools/blender/make-model.ps1 finds blender.exe: D:\\Program Files\\Blender Foundation, or SUNRISE_BLENDER)
A crop added to the farm gets its line in CELLS (its model already made by its Model Script).
"""

import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sunrise_kit as k  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
SUNRISE = os.path.join(ROOT, "assets", "world", "sunrise")
CELL = 192
COLS = 6
# (the cell's name → its model's file in assets/world/sunrise; the crops by their farm ids)
CELLS = [
    ("mound", "plant_mound.glb"),
    ("sprout", "plant_sprout.glb"),
    ("veg.radish", "crop_radish.glb"),
    ("veg.potato", "crop_potato.glb"),
    ("veg.carrot", "crop_carrots.glb"),
    ("flower.sunflower", "crop_sunflower.glb"),
    ("veg.cabbage", "crop_cabbage.glb"),
    ("veg.lettuce", "crop_lettuce.glb"),
    ("veg.pumpkin", "crop_pumpkin.glb"),
    ("fruit.tomato", "crop_tomato_tripod.glb"),
    ("flower.tulip", "plant_tulip.glb"),
]


def render_cell(path, tmp):
    """One model rendered alone into a CELL × CELL RGBA array (0 to 1, top row first)."""
    k.empty_scene()
    s = bpy.context.scene
    k._engine()
    s.render.resolution_x = CELL
    s.render.resolution_y = CELL
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    names = [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "AgX" if "AgX" in names else "Standard"
    bpy.ops.import_scene.gltf(filepath=path)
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
    centre = (lo + hi) / 2
    # (an orthographic three-quarter view, as the preview pictures look: the whole model fits, with a little room)
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = max(size.length * 0.92, 0.05)
    cam = bpy.data.objects.new("cam", cam_data)
    s.collection.objects.link(cam)
    look = Vector((0.6, -0.8, 0.55)).normalized()
    cam.location = centre + look * (size.length * 3 + 1)
    cam.rotation_euler = (centre - cam.location).to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.2
    sun = bpy.data.objects.new("sun", sun_data)
    s.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(45), 0, math.radians(30))
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.85, 0.88, 0.95, 1)
    bg.inputs["Strength"].default_value = 0.9
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(tmp)
    px = np.array(img.pixels[:], np.float32).reshape(CELL, CELL, 4)[::-1]  # (Blender's rows go bottom up)
    bpy.data.images.remove(img)
    return px


def main():
    rows = math.ceil(len(CELLS) / COLS)
    sheet = np.zeros((rows * CELL, COLS * CELL, 4), np.float32)
    tmp = os.path.join(bpy.app.tempdir or os.environ.get("TEMP", "."), "farm_cell.png")
    cells = {}
    for i, (name, file) in enumerate(CELLS):
        px = render_cell(os.path.join(SUNRISE, file), tmp)
        r, c = divmod(i, COLS)
        sheet[r * CELL:(r + 1) * CELL, c * CELL:(c + 1) * CELL] = px
        cells[name] = i
        print("SUNRISE-SPRITE", name, "cell", i)
    out = bpy.data.images.new("farm_sprites", COLS * CELL, rows * CELL, alpha=True)
    out.pixels.foreach_set(sheet[::-1].ravel())
    png = os.path.join(SUNRISE, "farm_sprites.png")
    out.filepath_raw = png
    out.file_format = "PNG"
    out.save()
    with open(os.path.join(SUNRISE, "farm_sprites.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"cell": CELL, "cols": COLS, "cells": cells}, f, indent=1)
        f.write("\n")
    print("SUNRISE-SPRITE wrote", png, os.path.getsize(png) // 1024, "KB")


main()

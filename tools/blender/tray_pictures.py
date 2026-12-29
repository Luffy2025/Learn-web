"""Build's tray pictures made once (the full review of the farm's stages 7f and 7g): each farm event thing's little
picture for Build's tray, so opening the tray shows a few-KB picture instead of loading the thing's whole model to draw
it (28 models, about 2.1 MB, on a phone's data).

The tray's own view (features/build/build.js `pictureOf`: its camera from the front right and above, 30° across, the
whole thing in view), on a clear background, as WebP: 128 pixels square (sharp at the tray's 56 on a 2× screen), a few
KB each. Its registry line names it (`thumb`); the tray shows it (features/build/index.js).

Run with Blender, after changing one of these models:
  blender -b --factory-startup --python tools/blender/tray_pictures.py            (every farm event thing)
  blender -b --factory-startup --python tools/blender/tray_pictures.py -- garden.event_lion   (just these)
"""

import json
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import sunrise_kit as k  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
WORLD = os.path.join(ROOT, "assets", "world")
OUT = os.path.join(WORLD, "sunrise", "tray")
SIZE = 128
FOV = 30.0  # (the tray's camera, across: build.js)
# (the tray's camera direction, three.js's (0.55, 0.5, 0.67) in Blender's axes: x right, y back, z up)
LOOK = Vector((0.55, -0.67, 0.5)).normalized()
FIT = 0.85  # (a little closer than the tray's own (the box's whole diagonal): the thing fills its square, clearer)


def setup():
    k.empty_scene()
    s = bpy.context.scene
    k._engine()
    s.render.resolution_x = SIZE
    s.render.resolution_y = SIZE
    s.render.film_transparent = True
    fmt = [i.identifier for i in s.render.image_settings.bl_rna.properties["file_format"].enum_items]
    assert "WEBP" in fmt, "This Blender can't save WebP: " + ", ".join(fmt)
    s.render.image_settings.file_format = "WEBP"
    s.render.image_settings.color_mode = "RGBA"
    s.render.image_settings.quality = 82
    try:  # (plain colours, as the game's own tray pictures; the list read from the RNA can differ from the real one)
        s.view_settings.view_transform = "Standard"
    except TypeError:
        s.view_settings.view_transform = "AgX"
    # (the tray's light: soft sky from above, a sun from the front left and above)
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.0
    sun = bpy.data.objects.new("sun", sun_data)
    s.collection.objects.link(sun)
    sun.rotation_euler = (-Vector((-3.0, -4.0, 6.0)).normalized()).to_track_quat("-Z", "Y").to_euler()
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.92, 0.9, 0.86, 1)
    bg.inputs["Strength"].default_value = 1.1
    return s


def picture(s, item):
    for o in list(bpy.data.objects):
        if o.type in ("MESH", "EMPTY"):
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(WORLD, item["file"]))
    meshes = []
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        if o.name.startswith("COL_"):  # (its collision shapes: never drawn in the game)
            o.hide_render = True
            continue
        meshes.append(o)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    middle = (lo + hi) / 2
    radius = max(0.2, (hi - lo).length / 2) * FIT
    d = radius / math.sin(math.radians(FOV) / 2)
    cam = s.camera
    if cam is None:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
        s.camera = cam
    cam.data.angle = math.radians(FOV)
    cam.data.clip_start = 0.01
    cam.data.clip_end = 200
    cam.location = middle + LOOK * d
    cam.rotation_euler = (-LOOK).to_track_quat("-Z", "Y").to_euler()
    os.makedirs(OUT, exist_ok=True)
    name = os.path.splitext(os.path.basename(item["file"]))[0]
    s.render.filepath = os.path.join(OUT, name + ".webp")
    bpy.ops.render.render(write_still=True)
    print("SUNRISE-TRAY", item["id"], "sunrise/tray/" + name + ".webp", os.path.getsize(s.render.filepath) // 1024, "KB")


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    with open(os.path.join(WORLD, "registry.json"), encoding="utf-8") as f:
        items = json.load(f)["items"]
    todo = [i for i in items if (i["id"] in args) or (not args and i["id"].startswith("garden.event_"))]
    s = setup()
    for item in todo:
        picture(s, item)


main()

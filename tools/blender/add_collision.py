"""Collision built into a model we didn't make (a downloaded tree): opens its GLB in Blender, adds its collision with
the kit's own helpers (docs/COLLISION.md), and saves it back in place. The way of the Model Scripts, for files with no
script of their own.

  blender --background --python tools/blender/add_collision.py -- MODEL.glb tree PART
      tree: k.collide_tree(part=PART) (PART: its trunk's material, e.g. bark, wood, brown)
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sunrise_kit as k  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
path, kind = os.path.abspath(argv[0]), argv[1]
part = argv[2] if len(argv) > 2 else "bark"
name = os.path.splitext(os.path.basename(path))[0]

k.empty_scene()
bpy.ops.import_scene.gltf(filepath=path)
# (its old collision, if any: made again)
for o in [o for o in bpy.context.scene.objects if o.name.startswith("COL_")]:
    bpy.data.objects.remove(o, do_unlink=True)
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
o = k._join(name)
for e in [e for e in bpy.context.scene.objects if e.type == "EMPTY"]:
    bpy.data.objects.remove(e, do_unlink=True)
if kind == "tree":
    k.collide_tree(part=part)
k.export_selection(o)
bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True, export_materials="EXPORT")
print(f"SUNRISE-MODEL wrote {path} with its collision")

"""Collision for the bought models (KayKit: their files untouched): each is opened in Blender and its collision made with
the kit's own helper (k.collide_parts: a box round each part between a step and your head, docs/COLLISION.md); the
shapes' corners are written as JSON (glTF's axes, y up) for tools/kaykit-collision.mjs to put in the registry.

  blender --background --python tools/blender/kaykit_collision.py -- LIST.json OUT.json
      LIST.json: [[id, path, low, high], …]  (a step's height and your head's, in the model's own units)
"""
import json
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sunrise_kit as k  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
items = json.load(open(argv[0], encoding="utf-8"))
out = {}
for item_id, path, low, high in items:
    k.empty_scene()
    try:
        bpy.ops.import_scene.gltf(filepath=path)
    except Exception as problem:  # (a file Blender can't read: left as it is)
        print(f"SUNRISE-MODEL skipped {item_id}: {problem}")
        continue
    # (from its own bottom, as the game stands it on the ground)
    bottom = min(((o.matrix_world @ v.co).z for o in bpy.context.scene.objects if o.type == "MESH" for v in o.data.vertices), default=0.0)
    made = k.collide_parts(low=bottom + low, high=bottom + high, margin=0.05 * high / 1.7, min_size=0.03 * high / 1.7, floor=bottom)  # (in its own units: a step to your head as drawn)
    parts = []
    for c in made:
        mw = c.matrix_world
        pts = []
        for v in c.data.vertices:
            p = mw @ v.co
            pts += [round(p.x, 4), round(p.z, 4), round(-p.y, 4)]  # (Blender's z up → glTF's y up)
        parts.append({"name": c.name, "points": pts})
    out[item_id] = parts
    print(f"SUNRISE-MODEL {item_id}: {len(parts)} shapes")
json.dump(out, open(argv[1], "w", encoding="utf-8"))
print(f"SUNRISE-MODEL wrote {argv[1]}")

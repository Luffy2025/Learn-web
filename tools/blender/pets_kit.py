"""Sunrise's pets in Blender, for the farm's postcards (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6": your
pet painted into each postcard, never pasted on). Built from the game's own numbers: tools/blender/pets.json, which
tools/pets-json.mjs writes from js/world/people/pet-shapes.js (the same shapes and colours pet-model.js builds the
game's pet from; a Node check keeps them the same). Not a model script: it makes nothing by itself.

  make_pet(kind, pose="stand", at=(0, 0, 0), face=0.0, size=1.0) -> the pet's root object
    kind: "cat" | "dog" | "bunny"; pose: "stand" | "sit" | "walk"; face: radians round the upright axis (0: facing
    Blender's -y, as the game's pet faces +z); size: times the game's own size.

The game's axes (y up, z forward) are Blender's (x, -z, y); a turn about the game's z is one about Blender's y, the
other way. Flat shaded, matte: as the game draws them.

Preview:  blender -b --factory-startup --python tools/blender/pets_kit.py -- --preview tools/blender/previews/pets.png
"""

import json
import math
import os
import sys

import bpy
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
_data = None


def data():
    global _data
    if _data is None:
        with open(os.path.join(HERE, "pets.json"), encoding="utf-8") as f:
            _data = json.load(f)
    return _data


def _srgb(h):
    """A #rrggbb colour as Blender's linear RGBA."""
    def lin(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    h = h.lstrip("#")
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), 1.0)


_mats = {}


def _material(kind, colour):
    key = kind + ":" + colour
    m = bpy.data.materials.get(_mats.get(key, ""))  # (by name: a scene cleared since takes its materials with it)
    if m:
        return m
    m = bpy.data.materials.new("pet_" + kind + "_" + colour)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = _srgb(data()["colours"][kind][colour])
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Metallic"].default_value = 0.0
    _mats[key] = m.name
    return m


def _g(v):
    """The game's (x, y, z) as Blender's (x, -z, y)."""
    return Vector((v[0], -v[2], v[1]))


def _shape(p):
    """The part's mesh at the origin, as the game's geometry (its own axes: the game's y up is Blender's z)."""
    z = p["size"]
    s = p["shape"]
    if s == "ball":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=z["r"])
    elif s == "cone":
        bpy.ops.mesh.primitive_cone_add(vertices=z["sides"], radius1=z["r"], radius2=0, depth=z["h"])
    elif s == "box":
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.object
        o.scale = (z["w"], z["d"], z["h"])
        bpy.ops.object.transform_apply(scale=True)
    elif s == "capsule":
        # (a cylinder its length, a half ball each end: three.js's CapsuleGeometry(r, length))
        bpy.ops.mesh.primitive_cylinder_add(vertices=z["sides"], radius=z["r"], depth=z["length"])
        body = bpy.context.object
        parts = [body]
        for end in (1, -1):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=z["sides"], ring_count=4, radius=z["r"], location=(0, 0, end * z["length"] / 2))
            parts.append(bpy.context.object)
        bpy.ops.object.select_all(action="DESELECT")
        for o in parts:
            o.select_set(True)
        bpy.context.view_layer.objects.active = body
        bpy.ops.object.join()
    else:  # cylinder: its top radius up (the game's +y)
        bpy.ops.mesh.primitive_cone_add(vertices=z["sides"], radius1=z["bottom"], radius2=z["top"], depth=z["h"])
    o = bpy.context.object
    for poly in o.data.polygons:
        poly.use_smooth = False
    return o


def make_pet(kind, pose="stand", at=(0, 0, 0), face=0.0, size=1.0, name=None):
    d = data()
    pet = d["pets"][kind]
    root = bpy.data.objects.new(name or ("pet_" + kind), None)
    bpy.context.scene.collection.objects.link(root)
    body = bpy.data.objects.new((name or kind) + "_body", None)
    bpy.context.scene.collection.objects.link(body)
    body.parent = root
    # (the poses: the game's sit (its body down 0.1 and tipped back 0.25), a walk's step (legs at ±0.6))
    if pose == "sit":
        body.location = (0, 0, -0.1)
        body.rotation_euler = (-0.25, 0, 0)
    tail = bpy.data.objects.new((name or kind) + "_tail", None)
    bpy.context.scene.collection.objects.link(tail)
    tail.parent = body
    tail.location = _g(d["tail"]["at"])
    tail.rotation_euler = (pet["tailTilt"], 0, 0)
    for i, p in enumerate(pet["parts"]):
        o = _shape(p)
        o.data.materials.append(_material(kind, p["colour"]))
        o.scale = (p["scale"][0], p["scale"][2], p["scale"][1])
        o.rotation_euler = Euler((p["turn"][0], -p["turn"][2], p["turn"][1]))
        if p["part"] == "leg":
            hip = bpy.data.objects.new((name or kind) + "_hip%d" % i, None)
            bpy.context.scene.collection.objects.link(hip)
            hip.parent = body
            hip.location = _g(p["hip"])
            if pose == "walk":
                hip.rotation_euler = ((0.6 if i % 2 else -0.6), 0, 0)
            o.parent = hip
            o.location = _g([p["at"][0] - p["hip"][0], p["at"][1] - p["hip"][1], p["at"][2] - p["hip"][2]])
        elif p["part"] == "tail":
            o.parent = tail
            o.location = _g(p["at"])
        else:
            o.parent = body
            o.location = _g(p["at"])
    root.location = at
    root.rotation_euler = (0, 0, face)
    root.scale = (d["scale"] * size,) * 3
    return root


def _preview(path):
    """The three pets in a row, standing, sitting and walking: to see them beside the game's."""
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    s = bpy.context.scene
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            s.render.engine = e
            break
        except TypeError:
            pass
    s.render.resolution_x, s.render.resolution_y = 1200, 500
    s.render.film_transparent = False
    names = [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "AgX" if "AgX" in names else "Standard"
    for row, pose in enumerate(("stand", "sit", "walk")):
        for col, kind in enumerate(("cat", "dog", "bunny")):
            make_pet(kind, pose, at=((col - 1) * 0.9 + row * 2.9 - 2.9, 0, 0), face=math.radians(-30))
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.2
    sun.rotation_euler = (math.radians(45), 0, math.radians(30))
    s.collection.objects.link(sun)
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs["Color"].default_value = (0.85, 0.88, 0.95, 1)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 8.6
    s.collection.objects.link(cam)
    target = Vector((0, 0, 0.3))
    d = Vector((0.2, -1, 0.45)).normalized()
    cam.location = target + d * 20
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("SUNRISE-PETS preview", path)


if __name__ == "__main__" and "--preview" in sys.argv:
    _preview(os.path.abspath(sys.argv[sys.argv.index("--preview") + 1]))

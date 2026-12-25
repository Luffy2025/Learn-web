"""The farm's postcards' helpers (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6", 6a1): a storybook scene
built from simple soft shapes in Sunrise's painterly colours, your pet painted into it (pets_kit.py: the game's own
shapes and colours), one camera, a soft sun and a sky, rendered small and saved as WebP. Not a model script: the
places (tools/blender/places/*.py) use it, and tools/blender/postcards.py renders them all.

  scene(sky_top, sky_low, sun_dir, sun_colour, sun_power)  a fresh scene, its light and sky
  mat(name, hex, rough=0.9, glow=0)                        a matte material (glow: it shines a little)
  box / ball / cyl / cone / plane / torus(...)             simple shapes at a place, a size, a turn, a material
  shot(path, at, look, lens=50, w=360, h=240)              the camera at `at` looking at `look`, rendered, saved

Sizes are in metres, in proportion to the pet (the game's pets: about 0.5 m long, 0.6 m to their ears).
"""

import math
import os

import bpy
from mathutils import Vector

_mats = {}


def _lin(hexs):
    h = hexs.lstrip("#")

    def lin(c):
        c = c / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), 1.0)


def scene(sky_top="#9fc8ec", sky_low="#fbe3c4", sun_dir=(50, 0, 35), sun_colour="#fff1d6", sun_power=3.0):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        bpy.data.meshes.remove(m)
    _mats.clear()
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)
    s = bpy.context.scene
    for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            s.render.engine = e
            break
        except TypeError:
            pass
    names = [i.identifier for i in s.view_settings.bl_rna.properties["view_transform"].enum_items]
    s.view_settings.view_transform = "AgX" if "AgX" in names else "Standard"
    try:
        s.eevee.taa_render_samples = 32
    except AttributeError:
        pass
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = sun_power
    sun.data.color = _lin(sun_colour)[:3]
    try:
        sun.data.angle = math.radians(8)  # (soft shadows)
    except AttributeError:
        pass
    sun.rotation_euler = tuple(math.radians(a) for a in sun_dir)
    s.collection.objects.link(sun)
    # (the sky: its colour from the horizon up, lighting the scene softly too)
    world = bpy.data.worlds.new("sky")
    world.use_nodes = True
    s.world = world
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    mapping = nt.nodes.new("ShaderNodeMapping")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = _lin(sky_low)
    ramp.color_ramp.elements[1].color = _lin(sky_top)
    ramp.color_ramp.elements[0].position = 0.5
    ramp.color_ramp.elements[1].position = 0.75
    mapping.inputs["Rotation"].default_value = (0, math.radians(-90), 0)
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], grad.inputs["Vector"])
    nt.links.new(grad.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 1.0
    return s


def mat(name, hexs, rough=0.9, glow=0.0):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new("pc_" + name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = _lin(hexs)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = 0.0
    if glow:
        for key in ("Emission Color", "Emission"):
            if key in b.inputs:
                b.inputs[key].default_value = _lin(hexs)
                break
        if "Emission Strength" in b.inputs:
            b.inputs["Emission Strength"].default_value = glow
    _mats[name] = m
    return m


def _place(o, at, turn, material, smooth):
    o.location = at
    o.rotation_euler = tuple(math.radians(a) for a in turn)
    o.data.materials.append(material)
    for p in o.data.polygons:
        p.use_smooth = smooth
    return o


def box(at, size, material, turn=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return _place(o, at, turn, material, False)


def ball(at, r, material, scale=(1, 1, 1), smooth=True, detail=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=r)
    o = bpy.context.object
    o.scale = scale
    return _place(o, at, (0, 0, 0), material, smooth)


def cyl(at, r, h, material, turn=(0, 0, 0), sides=16, top=None, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=r if top is None else top, depth=h)
    return _place(bpy.context.object, at, turn, material, smooth)


def cone(at, r, h, material, turn=(0, 0, 0), sides=12, smooth=False):
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r, radius2=0, depth=h)
    return _place(bpy.context.object, at, turn, material, smooth)


def plane(at, size, material, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.scale = (size[0], size[1], 1)
    return _place(o, at, turn, material, False)


def torus(at, r, thick, material, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick)
    return _place(bpy.context.object, at, turn, material, True)


def shot(path, at, look, lens=40, w=360, h=240):
    s = bpy.context.scene
    cam = bpy.data.objects.get("cam")
    if not cam:
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
    cam.data.lens = lens
    cam.location = at
    d = (Vector(look) - Vector(at)).normalized()
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    s.camera = cam
    s.render.resolution_x = w * 2
    s.render.resolution_y = h * 2
    s.render.film_transparent = False
    tmp = path + ".tmp.png"
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(tmp)
    img.scale(w, h)  # (rendered at twice the size, then made small: soft edges)
    img.filepath_raw = path
    img.file_format = "WEBP"
    try:
        s.render.image_settings.quality = 82
    except AttributeError:
        pass
    img.save()
    bpy.data.images.remove(img)
    os.remove(tmp)
    return os.path.getsize(path)


# ---------------------------------------------------------------------------
# For evening and night places (stage 6a2: Lantern Market, Starry Dunes): a warm lamp, a soft fill from the camera's
# side (a dark sky lights little: never a pet in silhouette), stars big enough to stay after the picture is halved

def lamp(at, power=60.0, colour="#ffb870"):
    light = bpy.data.lights.new("lamp", "POINT")
    light.energy = power
    light.color = _lin(colour)[:3]
    o = bpy.data.objects.new("lamp", light)
    o.location = at
    bpy.context.scene.collection.objects.link(o)
    return o


def fill(power=0.8, colour="#b9c8ff", turn=(65, 0, -20)):
    light = bpy.data.lights.new("fill", "SUN")
    light.energy = power
    light.color = _lin(colour)[:3]
    o = bpy.data.objects.new("fill", light)
    o.rotation_euler = tuple(math.radians(a) for a in turn)
    bpy.context.scene.collection.objects.link(o)
    return o


def stars(n=60, seed=1, y=40.0, width=60.0, low=3.0, high=22.0, r=(0.12, 0.22)):
    """Little glowing stars on the sky beyond the scene (y metres away): each at least about 3 pixels across at the
    render's size, so it survives being halved and saved small."""
    import random
    rnd = random.Random(seed)
    star = mat("star", "#fff6d8", glow=8)
    for _ in range(n):
        ball((rnd.uniform(-width / 2, width / 2), y + rnd.uniform(-4, 4), rnd.uniform(low, high)), rnd.uniform(*r), star, detail=1)

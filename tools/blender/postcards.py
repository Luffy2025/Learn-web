"""The farm's postcards (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 6", 6a1): every place's views
(tools/blender/places/<place>.py), each rendered three times, once with each pet painted in (pets_kit.py: the game's
own shapes and colours), saved small as assets/world/sunrise/postcards/<place>_<n>_<pet>.webp (360 × 240, each at most
about 20 KB); and each pet's own picture for the Trips place (assets/world/sunrise/pets/<pet>.webp). A Node check
counts them and their sizes. Run it after changing a place, its views or the pets:

  blender -b --factory-startup --python tools/blender/postcards.py              (every place)
  blender -b --factory-startup --python tools/blender/postcards.py -- snowcap   (one place)
  blender -b --factory-startup --python tools/blender/postcards.py -- pets      (only the pets' own pictures)
  blender -b --factory-startup --python tools/blender/postcards.py -- together [place]   (stage 6c2: the together
      postcards: each place's TOGETHER view with two pets, for the 6 pairs: together/<place>_<a>_<b>.webp, a and b in
      alphabetical order, as grow.js's togetherPicture)
"""

import importlib
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "places"))
import postcard_kit as pk  # noqa: E402
from pets_kit import make_pet  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "assets", "world", "sunrise", "postcards")
PETS_OUT = os.path.join(ROOT, "assets", "world", "sunrise", "pets")
PLACES = ["pebble_bay", "snowcap", "bluebell_valley", "lantern_market", "mossy_bridge", "windmill_hill", "coral_cove", "starry_dunes"]  # (stage 6a1's two; 6a2's six)
PETS = ["cat", "dog", "bunny"]
TOGETHER_OUT = os.path.join(ROOT, "assets", "world", "sunrise", "together")
PAIRS = [("bunny", "bunny"), ("bunny", "cat"), ("bunny", "dog"), ("cat", "cat"), ("cat", "dog"), ("dog", "dog")]


def together(want):
    """Stage 6c2: each place's together view: its view with the first pet as on its own postcard, the second beside it."""
    os.makedirs(TOGETHER_OUT, exist_ok=True)
    total = 0
    for place in PLACES:
        if want and place not in want:
            continue
        mod = importlib.import_module(place)
        tg = mod.TOGETHER
        for a, b in PAIRS:
            cam_at, look, lens = mod.build(tg["view"], a)
            # (the friend's pet beside yours: across the camera's view (never hidden behind it), facing as yours does,
            # a little turned toward it)
            import bpy
            from mathutils import Vector
            mine = bpy.data.objects["pet_" + a]
            view = Vector((look[0] - cam_at[0], look[1] - cam_at[1], 0)).normalized()
            across = Vector((view.y, -view.x, 0)) * tg["side"]
            gap = tg.get("gap", 0.48)
            at = mine.location + across * gap
            friend = make_pet(b, tg["pose"], at=tuple(at), face=0, name="friend_" + b)
            # (both turned toward the camera, a little toward each other: their faces in the picture (the stage review))
            def face_cam(obj, toward):
                d = Vector(cam_at) - obj.location
                obj.rotation_euler.z = math.atan2(d.x, -d.y) + toward
            face_cam(mine, -0.45 * tg["side"])
            face_cam(bpy.data.objects["friend_" + b], 0.45 * tg["side"])
            # (the camera aimed at the pair (between the view's aim and the pets) and a little further back, so both
            # are whole in the picture)
            mid = (mine.location + Vector(at)) / 2 + Vector((0, 0, 0.28))
            look_v = Vector(look).lerp(mid, tg.get("aim", 0.6)) + Vector((0, 0, tg.get("lower", 0)))
            cam_v = Vector(cam_at) + across * (gap / 2)
            cam_v = look_v + (cam_v - look_v) * tg.get("back", 1.2)
            cam_at, look = tuple(cam_v), tuple(look_v)
            path = os.path.join(TOGETHER_OUT, "%s_%s_%s.webp" % (place, a, b))
            size = pk.shot(path, cam_at, look, lens=lens)
            total += size
            print("SUNRISE-POSTCARD", os.path.basename(path), size // 1024, "KB")
    print("SUNRISE-POSTCARD together", total // 1024, "KB")


def pets_pictures():
    """Each pet sitting, three quarters on, on nothing (see-through): the Trips place's picture."""
    os.makedirs(PETS_OUT, exist_ok=True)
    import bpy
    for kind in PETS:
        pk.scene(sky_top="#ffffff", sky_low="#ffffff", sun_dir=(45, 0, 30))
        make_pet(kind, "sit", at=(0, 0, 0), face=math.radians(-35))
        s = bpy.context.scene
        s.render.film_transparent = True
        cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
        s.collection.objects.link(cam)
        path = os.path.join(PETS_OUT, kind + ".webp")
        s.render.resolution_x = s.render.resolution_y = 480
        cam.data.lens = 60
        from mathutils import Vector
        look = Vector((0, 0, 0.3))
        at = look + (Vector((0.4, -2.2, 0.9)) - look) / 1.4  # (closer: the pet fills its picture, ears and all)
        cam.location = at
        cam.rotation_euler = (look - at).normalized().to_track_quat("-Z", "Y").to_euler()
        s.camera = cam
        s.render.image_settings.file_format = "PNG"
        s.render.image_settings.color_mode = "RGBA"
        tmp = path + ".tmp.png"
        s.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(tmp)
        img.scale(240, 240)  # (shown about 74 px: sharp on a 3× phone)
        img.filepath_raw = path
        img.file_format = "WEBP"
        img.save()
        bpy.data.images.remove(img)
        os.remove(tmp)
        print("SUNRISE-POSTCARD pet", kind, os.path.getsize(path) // 1024, "KB")


def main():
    want = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if want == ["pets"]:  # (only the pets' own pictures)
        return pets_pictures()
    if want and want[0] == "together":  # (stage 6c2)
        return together(want[1:])
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for place in PLACES:
        if want and place not in want:
            continue
        mod = importlib.import_module(place)
        for n in range(1, mod.VIEWS + 1):
            for kind in PETS:
                cam_at, look, lens = mod.build(n, kind)
                path = os.path.join(OUT, "%s_%d_%s.webp" % (place, n, kind))
                size = pk.shot(path, cam_at, look, lens=lens)
                total += size
                print("SUNRISE-POSTCARD", os.path.basename(path), size // 1024, "KB")
    if not want:
        pets_pictures()
    print("SUNRISE-POSTCARD all", total // 1024, "KB")


main()

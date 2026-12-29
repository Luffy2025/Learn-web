"""The farm's events' banners (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c", 7c1): each event's picture for
the farm window's Event place, rendered from the game's own models with the postcards' kit (postcard_kit.py: a soft sun,
a sky, simple shapes), saved small as WebP (720 x 240, at most about 40 KB; a Node check).

  Lunar New Year (assets/world/sunrise/event_lunar.webp): a goat for 2027 (the ranch's sheep: the year of the goat, or
  sheep, by many calendars), its two crops (a mandarin tree, plum blossom), the red lantern post, red lanterns hung on
  a line above, on a soft green bank, a warm evening sky. No lettering.

  Stage 7f: a banner for each year's animal (assets/world/sunrise/event_lunar_<animal>.webp): the same scene with that
  year's festival lantern (tools/blender/models/zodiac_lanterns.py) big in the middle, in place of the sheep. The twelve
  come round every 12 years, so these cover every year. (event_lunar.webp stays: a page before update 83 shows it.)

  blender -b --factory-startup --python tools/blender/event_banner.py               (the twelve)
  blender -b --factory-startup --python tools/blender/event_banner.py -- old         (the first one, with the sheep)
"""

import math
import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import postcard_kit as pk  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
MODELS = os.path.join(ROOT, "assets", "world", "sunrise")


def put(name, at, turn=0.0, scale=1.0):
    """A game model (its glb), its collision shapes hidden, at a place on the ground, turned about its up."""
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + ".glb"))
    new = [o for o in bpy.context.scene.objects if o not in before]
    for o in new:
        if o.name.startswith("COL_"):
            o.hide_render = True
    for o in new:
        if o.parent is None:
            o.location = (o.location.x + at[0], o.location.y + at[1], o.location.z + at[2])
            o.rotation_euler = (o.rotation_euler.x, o.rotation_euler.y, o.rotation_euler.z + math.radians(turn))
            o.scale = (scale, scale, scale)


def lunar(animal=None):
    pk.scene(sky_top="#f6b98a", sky_low="#fde6c8", sun_dir=(58, 0, 40), sun_colour="#ffe2b8", sun_power=3.2)
    grass = pk.mat("grass", "#93d873")
    bank = pk.mat("bank", "#80cc66")
    pk.plane((0, 0, 0), (40, 40), grass)
    pk.ball((0, 7, -3.6), 5.0, bank, scale=(3.2, 1.0, 0.85))
    pk.fill(power=0.6, colour="#ffd2b0", turn=(70, 0, -30))
    if animal:
        put("event_zodiac_" + animal, (0.05, 0.1, 0), turn=0, scale=ZOOM.get(animal, 1.2))
    else:
        put("animal_sheep", (0.1, -0.4, 0), turn=-25, scale=1.15)
    put("crop_mandarins", (-1.25, 0.6, 0), turn=10, scale=1.5)
    put("crop_mandarins", (-2.05, 1.5, 0), turn=60, scale=1.3)
    put("crop_plum_blossom", (1.35, 0.6, 0), turn=-15, scale=1.6)
    put("crop_plum_blossom", (2.15, 1.6, 0), turn=40, scale=1.4)
    put("event_lantern_post", (-0.95, 2.4, 0), turn=0)
    put("event_lantern_post", (1.05, 2.4, 0), turn=0)
    # (red lanterns on a line between the posts, gold caps, glowing a little)
    red = pk.mat("lantern_red", "#c8302a", glow=0.9)
    gold = pk.mat("lantern_gold", "#e8bc48", rough=0.6)
    cord = pk.mat("cord", "#7a3b1e")
    pk.cyl((0.05, 2.4, 1.83), 0.012, 2.0, cord, turn=(0, 90, 0), sides=6)
    for i, x in enumerate((-0.6, -0.2, 0.25, 0.65)):
        sag = 0.06 * math.sin(math.pi * (x + 0.95) / 2.0)
        pk.cyl((x, 2.4, 1.76 - sag), 0.006, 0.12, cord, sides=4)
        pk.ball((x, 2.4, 1.64 - sag), 0.13, red, scale=(1, 1, 0.82))
        pk.cyl((x, 2.4, 1.745 - sag), 0.06, 0.03, gold, sides=10)
        pk.cyl((x, 2.4, 1.535 - sag), 0.06, 0.03, gold, sides=10)
    out = "event_lunar_" + animal if animal else "event_lunar"
    size = pk.shot(os.path.join(MODELS, out + ".webp"), at=(0.05, -5.4, 1.05), look=(0.05, 1.2, 0.95), lens=30, w=720, h=240)
    print("SUNRISE-BANNER", out, size // 1024, "KB")


ANIMALS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"]
ZOOM = {"dragon": 0.95, "snake": 1.3, "monkey": 1.3, "dog": 1.3, "rooster": 1.25, "horse": 1.1, "tiger": 1.1, "ox": 1.1}
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if "old" in argv:
    lunar()
else:
    for a in [x for x in argv if x in ANIMALS] or ANIMALS:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        lunar(a)

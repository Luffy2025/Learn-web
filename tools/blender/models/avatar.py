"""A Sunrise avatar: "Pastel", a cute chibi in a pastel outfit. A Model Script:
see docs/BLENDER.md.

Original: a big head with large painted eyes and rosy cheeks, soft peachy
hair (a fringe, side locks with curls, long hair down the back, a big bow),
and four outfits, all in the one file (the game shows one at a time):
  sailor    a blouse with bell sleeves, a sailor collar, a pleated skirt, leg warmers
  pinafore  a pink ruffle dress, a white apron with strawberries, puff sleeves, red shoes
  hoodie    a big hoodie with bunny ears on the hood, shorts, striped socks, sneakers
  overalls  denim overalls over a striped tee, sneakers
Each outfit is "Outfit_<id>" plus its main piece ("Skirt", "Pinafore",
"Hoodie", "Overalls"), which the colour you pick colours. The hair's material
is "hair": the game colours it with the hair colour you pick.

It's built on the KayKit people's skeleton (the same bones, the same resting
pose), so it plays the same moves file as them (assets/world/kaykit-characters/
moves.glb: walking, running, jumping, sitting, the emotes). Each part follows
its bones, blending at the joints.

Parts the game finds by name (js/world/avatar.js): the outfits (above) and
"Bow" (on and off like a hat; a shop hat's colour colours it).

Build it:  tools\\blender\\make-model.ps1 avatar
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import sunrise_kit as k  # noqa: E402

opts = k.args()
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
SKELETON = os.path.join(ROOT, "assets", "world", "kaykit-characters", "rogue.glb")

k.empty_scene()
# --- the skeleton: the KayKit people's, as it is (its meshes thrown away) ----
bpy.ops.import_scene.gltf(filepath=SKELETON)
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
for o in list(bpy.context.scene.objects):
    if o is not rig:
        bpy.data.objects.remove(o, do_unlink=True)
rig.name = "Rig"

# --- her proportions: a slim chibi (a big head, a short slim body, long slender
# legs close together, narrow shoulders, short thin arms). The bones are moved
# and made shorter or longer, never turned: every bone keeps the way it points
# and its roll, so the moves (which turn bones) still fit. The few moves that
# move a bone (the hips, the tops of the arms and legs) are shifted to her
# joints in the game (js/world/avatar.js, ownShape).
HIP_Z, SPINE_Z, CHEST_Z, NECK_Z = 0.70, 0.84, 1.02, 1.30
SH_Z, SH_X, ELB_X, WR_X, HAND_X = 1.21, 0.14, 0.33, 0.50, 0.55
LEG_X, LEG_TOP, KNEE_Z, ANKLE_Z = 0.095, 0.76, 0.42, 0.10
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
eb = rig.data.edit_bones
for b in eb:
    b.use_connect = False
shape = {"hips": ((0, 0, HIP_Z), 0.14), "spine": ((0, 0, SPINE_Z), 0.18), "chest": ((0, 0, CHEST_Z), 0.28), "head": ((0, 0, NECK_Z), 0.25)}
for side, sfx in ((1, ".l"), (-1, ".r")):
    shape.update({
        "upperarm" + sfx: ((side * SH_X, 0, SH_Z), ELB_X - SH_X),
        "lowerarm" + sfx: ((side * ELB_X, 0.008, SH_Z), WR_X - ELB_X),
        "wrist" + sfx: ((side * WR_X, 0, SH_Z), HAND_X - WR_X),
        "hand" + sfx: ((side * HAND_X, 0, SH_Z), 0.07),
        "upperleg" + sfx: ((side * LEG_X, 0, LEG_TOP), LEG_TOP - KNEE_Z),
        "lowerleg" + sfx: ((side * LEG_X, -0.012, KNEE_Z), KNEE_Z - ANKLE_Z),
        "foot" + sfx: ((side * LEG_X, 0.02, ANKLE_Z), 0.11),
        "toes" + sfx: ((side * LEG_X, -0.065, 0.02), 0.1),
    })
for name, (head_at, length) in shape.items():
    b = eb[name]
    way = (b.tail - b.head).normalized()
    roll = b.roll
    b.head = Vector(head_at)
    b.tail = b.head + way * length
    b.roll = roll
for side, sfx in ((1, ".l"), (-1, ".r")):
    # (the slot things are held in: with the hand)
    slot, hand = eb["handslot" + sfx], eb["hand" + sfx]
    off = slot.tail - slot.head
    slot.head = hand.head + Vector((side * 0.06, 0, -0.04))
    slot.tail = slot.head + off
bpy.ops.object.mode_set(mode="OBJECT")

# --- colours ---------------------------------------------------------------------
skin = k.material("skin", "#FCE6DA", "cloth", rough=0.75)
hair = k.material("hair", "#EFC2A0", "cloth", rough=0.55)
blouse = k.material("blouse", "#FBF8F3", "cloth")
sky = k.material("sky", "#9CC4EE", "cloth")
skirt_mat = k.material("skirt", "#8DB8EB", "cloth", two_sided=True)
lace = k.material("lace", "#FFFFFF", "cloth", two_sided=True)
ribbon = k.material("ribbon", "#F4A9C4", "cloth", rough=0.6)
bow_mat = k.material("bow", "#B9D4F6", "cloth", rough=0.6, two_sided=True)
shoe = k.material("shoe", "#FDFBF8", "painted")
strap = k.material("strap", "#C7B3EE", "painted")
fluff = k.material("fluff", "#FFFFFF", "cloth", rough=0.95)

# --- the face: painted ---------------------------------------------------------
HEAD = Vector((0, 0, NECK_Z + 0.41))
R = 0.4
SPAN = 0.7  # (metres across the face picture)


def paint_face():
    c = k.Canvas(512)
    S = 512
    c.fill((0.988, 0.902, 0.855))  # (the skin, exactly: the picture's edge doesn't show)
    for side in (-1, 1):
        x = S * (0.5 + side * 0.145)
        y = S * 0.42
        # rosy cheeks, soft
        c.oval(x + side * S * 0.06, y - S * 0.11, S * 0.07, S * 0.04, (0.97, 0.7, 0.7), soft=26)
        # the eye: a tall rounded iris, darker at the top, lighter below, a pupil, sparkles
        c.oval(x, y, S * 0.07, S * 0.097, (0.24, 0.2, 0.3))
        c.oval(x, y - S * 0.007, S * 0.061, S * 0.087, (0.33, 0.52, 0.78))
        c.oval(x, y - S * 0.035, S * 0.052, S * 0.055, (0.55, 0.75, 0.95), soft=6)
        c.oval(x, y + S * 0.006, S * 0.027, S * 0.041, (0.16, 0.16, 0.26))
        c.oval(x - side * S * 0.02, y + S * 0.036, S * 0.022, S * 0.025, (1, 1, 1))
        c.disc(x + side * S * 0.025, y - S * 0.045, S * 0.01, (1, 1, 1))
        # the upper lashes: a thick curve with a little flick at the outer corner
        for k_ in range(9):
            t0, t1 = k_ / 9, (k_ + 1) / 9
            # (hugging the top of the eye, thickest in the middle)
            ax = x + (t0 - 0.5) * S * 0.152
            bx = x + (t1 - 0.5) * S * 0.152
            ay = y + S * 0.07 + math.sin(t0 * math.pi) * S * 0.03
            by = y + S * 0.07 + math.sin(t1 * math.pi) * S * 0.03
            w = S * (0.008 + 0.01 * math.sin((t0 + t1) / 2 * math.pi))
            c.stroke(ax, ay, bx, by, w, w, (0.3, 0.22, 0.27))
        # a little lash at the outer corner, down and out
        corner = x + side * S * 0.074
        c.stroke(corner, y + S * 0.072, corner + side * S * 0.022, y + S * 0.06, S * 0.009, S * 0.003, (0.3, 0.22, 0.27))
    # a small happy mouth
    for k_ in range(6):
        t0, t1 = k_ / 6, (k_ + 1) / 6
        c.stroke(S * (0.47 + 0.06 * t0), S * (0.27 - math.sin(t0 * math.pi) * 0.012), S * (0.47 + 0.06 * t1), S * (0.27 - math.sin(t1 * math.pi) * 0.012), S * 0.009, S * 0.009, (0.78, 0.42, 0.45))
    return c.image("pastel_face")


face_mat = k.picture_material("face", paint_face(), cutout=False, rough=0.75)

# the head: a soft round head, a little wide; the front shows the face picture
bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, radius=R)
head = bpy.context.object
head.data.materials.append(skin)
head.data.materials.append(face_mat)
for v in head.data.vertices:
    v.co.x *= 1.07
    v.co.z *= 0.95
uv = head.data.uv_layers.active.data
for poly in head.data.polygons:
    centre = poly.center
    if centre.y < -R * 0.45 and abs(centre.x) < R * 0.9:
        poly.material_index = 1
        for li in poly.loop_indices:
            co = head.data.vertices[head.data.loops[li].vertex_index].co
            uv[li].uv = (0.5 + co.x / SPAN, 0.5 + co.z / SPAN)
head.location = HEAD

neck = k.cylinder(0.042, 0.14, skin, at=(0, 0.01, NECK_Z), sides=10)
ears = [k.sphere(0.05, skin, at=(s * R * 1.04, 0.02, HEAD.z - 0.04), segments=8, rings=6, scale=(0.5, 0.8, 1.0)) for s in (-1, 1)]

# --- the hair ------------------------------------------------------------------------
# a cap over the top and back, open in front for the face
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=18, radius=R * 1.08)
cap = bpy.context.object
bm = bmesh.new()
bm.from_mesh(cap.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < -R * 0.2 and f.calc_center_median().z < R * 0.32], context="FACES")
bm.to_mesh(cap.data)
bm.free()
for v in cap.data.vertices:
    v.co.x *= 1.06
cap.location = HEAD + Vector((0, 0.015, 0.03))
cap.data.materials.append(hair)


def on_head(angle, height, out=1.1):
    """A point on the hair's surface: angle round from the front (0) to the
    right side (pi/2), height up from the middle of the head (-1 to 1)."""
    r = R * out * math.sqrt(max(0.0, 1 - height * height))
    return HEAD + Vector((math.sin(angle) * r * 1.06, -math.cos(angle) * r, height * R * out))


locks = []
# the fringe: locks from the top of the forehead, curving down over it (above the eyes)
for n in range(7):
    a = (n - 3) / 3 * 0.95
    top = on_head(a * 0.6, 0.8)
    mid = on_head(a * 0.85, 0.48, 1.15)
    low = on_head(a * 0.95, 0.24 + abs(a) * 0.1, 1.12)
    end = on_head(a * 0.98, 0.17 + abs(a) * 0.12, 1.08)
    out = (mid - HEAD).normalized()
    locks.append(k.tube([top, mid, low, end], [0.09, 0.095, 0.06, 0.0], hair, sides=8, flatten=0.5, up=tuple(out)))
# side locks: down past the cheeks, curling at the end
for s in (-1, 1):
    for j, lean in enumerate((1.25, 1.55)):
        a = s * lean
        p0 = on_head(a, 0.55)
        p1 = on_head(a * 1.02, -0.2, 1.12)
        p2 = Vector((p1.x * 1.06, p1.y - 0.02, 1.36 - j * 0.04))
        p3 = Vector((p1.x * 0.98, p1.y - 0.04, 1.22 - j * 0.04))
        p4 = Vector((p1.x * 1.04, p1.y - 0.05, 1.1 - j * 0.04))
        p5 = Vector((p1.x * 0.9, p1.y - 0.03, 1.04 - j * 0.04))
        out = Vector((s, -0.2, 0)).normalized()
        locks.append(k.tube([p0, p1, p2, p3, p4, p5], [0.09, 0.095, 0.09, 0.08, 0.06, 0.0], hair, sides=8, flatten=0.6, up=tuple(out)))
# long hair down the back, a little wavy
for n in range(8):
    a = math.pi + (n - 3.5) / 3.5 * 1.15
    p0 = on_head(a, 0.6)
    p1 = on_head(a, -0.1, 1.14)
    sway = math.sin(n * 1.7) * 0.03
    p2 = Vector((p1.x * 0.95 + sway, max(p1.y, 0.2), HEAD.z - 0.4))
    p3 = Vector((p1.x * 0.9 - sway, max(p1.y, 0.19), HEAD.z - 0.58))
    p4 = Vector((p1.x * 0.85, max(p1.y, 0.16), HEAD.z - 0.7 + abs(n - 3.5) * 0.015))
    out = Vector((math.sin(a), -math.cos(a), 0)).normalized()
    locks.append(k.tube([p0, p1, p2, p3, p4], [0.09, 0.1, 0.095, 0.07, 0.0], hair, sides=8, flatten=0.55, up=tuple(out)))
# a little cowlick on top
top = HEAD + Vector((0.02, -0.04, R * 1.1))
locks.append(k.tube([top, top + Vector((0.03, -0.02, 0.07)), top + Vector((0.08, -0.06, 0.08)), top + Vector((0.1, -0.08, 0.04))], [0.03, 0.026, 0.018, 0.0], hair, sides=6, flatten=0.6))

# --- the bow (a "hat": on or off, its colour) ---------------------------------------
BOW = HEAD + Vector((R * 0.62, 0.0, R * 0.92))
bow_parts = []
for s in (-1, 1):
    bow_parts.append(k.sphere(0.1, bow_mat, at=BOW + Vector((s * 0.105, 0, 0.015)), segments=14, rings=10, scale=(1.3, 0.5, 0.85), rot=(0, s * 0.35, 0)))
bow_parts.append(k.sphere(0.042, bow_mat, at=BOW, segments=10, rings=8, scale=(1.0, 0.85, 1.1)))
for s in (-1, 1):
    bow_parts.append(k.ribbon([BOW + Vector((0, 0.01, -0.015)), BOW + Vector((s * 0.05, 0.03, -0.11)), BOW + Vector((s * 0.07, 0.04, -0.2))], [0.055, 0.06, 0.07], bow_mat, side=(1, 0, 0)))

# --- which bones move what ---------------------------------------------------------
def body_rule(x, y, z):
    if z >= 1.08:
        return {"chest": 1.0}
    if z >= 0.96:
        return k.blend("spine", "chest", (z - 0.96) / 0.12)
    if z >= 0.84:
        return {"spine": 1.0}
    if z >= 0.74:
        return k.blend("hips", "spine", (z - 0.74) / 0.1)
    return {"hips": 1.0}


def arm_rule(side):
    sfx = ".l" if side > 0 else ".r"

    def rule(x, y, z):
        d = abs(x)
        if d < 0.19:
            return k.blend("chest", "upperarm" + sfx, (d - 0.12) / 0.07)
        if d < 0.29:
            return {"upperarm" + sfx: 1.0}
        if d < 0.36:
            return k.blend("upperarm" + sfx, "lowerarm" + sfx, (d - 0.29) / 0.07)
        if d < 0.47:
            return {"lowerarm" + sfx: 1.0}
        if d < 0.52:
            return k.blend("lowerarm" + sfx, "wrist" + sfx, (d - 0.47) / 0.05)
        return {"hand" + sfx: 1.0}
    return rule


def leg_rule(side):
    sfx = ".l" if side > 0 else ".r"

    def rule(x, y, z):
        if z > 0.72:
            return k.blend("upperleg" + sfx, "hips", (z - 0.72) / 0.08)
        if z > 0.47:
            return {"upperleg" + sfx: 1.0}
        if z > 0.38:
            return k.blend("lowerleg" + sfx, "upperleg" + sfx, (z - 0.38) / 0.09)
        if z > 0.14:
            return {"lowerleg" + sfx: 1.0}
        if z > 0.09:
            return k.blend("foot" + sfx, "lowerleg" + sfx, (z - 0.09) / 0.05)
        return {"foot" + sfx: 1.0}
    return rule


# --- the base: slim skin arms, small hands, long slender legs ----------------------
base = []
for s in (-1, 1):
    base.append((k.tube([(s * 0.12, 0, SH_Z), (s * ELB_X, 0.004, SH_Z), (s * 0.53, 0, SH_Z)], [0.036, 0.032, 0.029], skin, sides=10), arm_rule(s)))
    base.append((k.sphere(0.042, skin, at=(s * 0.575, -0.004, SH_Z), segments=12, rings=8, scale=(1.15, 0.85, 0.9)), arm_rule(s)))
    base.append((k.sphere(0.016, skin, at=(s * 0.565, -0.036, SH_Z + 0.012), segments=8, rings=5), arm_rule(s)))  # (a thumb)
    x = s * LEG_X
    base.append((k.tube([(x, 0.0, 0.8), (x, -0.004, 0.6), (x, -0.01, KNEE_Z), (x, 0.004, 0.25), (x, 0.012, 0.09)], [0.058, 0.052, 0.043, 0.039, 0.035], skin, sides=10), leg_rule(s)))


# --- shared pieces of clothing ------------------------------------------------------
def sleeve(s, mat, profile, wave=None):
    """A sleeve: a lathe profile (radius, distance out along the arm from the middle)."""
    return (k.lathe(profile, mat, at=(0, 0, SH_Z), sides=14 if not wave else 20, wave=wave, rot=(0, s * math.pi / 2, 0)), arm_rule(s))


def shoes(s, upper, sole, strap_mat=None, sneaker=False):
    x = s * LEG_X
    out = [k.box((0.09, 0.19, 0.085), upper, at=(x, -0.04, 0.046), bevel=0.034, segments=3),
           k.box((0.095, 0.195, 0.02), sole, at=(x, -0.04, 0.01), bevel=0.008, segments=2)]
    if strap_mat:
        out.append(k.box((0.097, 0.022, 0.016), strap_mat, at=(x, -0.06, 0.088), bevel=0.006, segments=2))
    if sneaker:
        for n in range(3):
            out.append(k.box((0.05, 0.009, 0.008), sole, at=(x, -0.04 - n * 0.026, 0.09 - n * 0.005), bevel=0.003, segments=1))
        out.append(k.box((0.088, 0.045, 0.04), sole, at=(x, -0.115, 0.028), bevel=0.016, segments=2))  # (a toe cap)
    return [(o, leg_rule(s)) for o in out]


def sock(s, mat, top, fluffy=False):
    x = s * LEG_X
    prof = [(0.036, 0.07), (0.042, 0.08), (0.042, top * 0.6), (0.044, top - 0.02), (0.05, top), (0.038, top + 0.005)]
    return (k.lathe(prof, mat, at=(x, 0.01, 0), sides=14, wave=(10, 0.1) if fluffy else None), leg_rule(s))


def stripes(name, a, b, bands):
    """A striped fabric picture (horizontal stripes on a lathe: v goes up it)."""
    c = k.Canvas(64)
    for y in range(64):
        c.img[y, :] = (*(a if (y * bands // 64) % 2 == 0 else b), 1.0)
    return k.picture_material(name, c.image(name), cutout=False, rough=0.9)


# (a slim body: a little waist, a small chest, narrow shoulders)
TORSO = [(0, 0.7), (0.13, 0.7), (0.148, 0.78), (0.132, 0.92), (0.148, 1.05), (0.152, 1.15), (0.118, 1.25), (0.05, 1.31), (0, 1.32)]


def torso(mat, grow=1.0):
    o = k.lathe([(r * grow, z) for r, z in TORSO], mat, sides=24)
    o.scale = (1, 0.8, 1)
    return (o, body_rule)


def chest_bow(mat, at, size=1.0):
    at = Vector(at)
    out = [k.sphere(0.034 * size, mat, at=at + Vector((s * 0.034 * size, 0, 0)), segments=10, rings=6, scale=(1.2, 0.5, 0.75), rot=(0, s * 0.3, 0)) for s in (-1, 1)]
    out.append(k.sphere(0.015 * size, mat, at=at, segments=8, rings=6))
    for s in (-1, 1):
        out.append(k.ribbon([at + Vector((0, -0.004, -0.008)), at + Vector((s * 0.019 * size, -0.009, -0.045 * size)), at + Vector((s * 0.023 * size, -0.009, -0.075 * size))], [0.019 * size, 0.023 * size, 0.025 * size], mat, side=(1, 0, 0)))
    return [(o, "chest") for o in out]


FRONT = (-150, -30)  # (an arc round the front: the front is -y, -90 degrees)


# --- outfit 1: the sailor dress ------------------------------------------------------
def outfit_sailor():
    rest = [torso(blouse)]
    collar = k.lathe([(0.065, 1.305), (0.15, 1.275), (0.205, 1.19), (0.218, 1.15)], sky, sides=28, arc=(-55, 235))
    collar.scale = (1, 0.84, 1)
    stripe = k.lathe([(0.2, 1.195), (0.21, 1.172)], k.material("stripe", "#FFFFFF", "cloth"), sides=28, arc=(-55, 235))
    stripe.scale = (1, 0.86, 1)
    waist = k.lathe([(0.138, 0.9), (0.142, 0.93), (0.138, 0.96)], ribbon, sides=28)
    waist.scale = (1, 0.82, 1)
    rest += [(collar, "chest"), (stripe, "chest"), (waist, body_rule)] + chest_bow(ribbon, (0, -0.14, 1.16), size=0.85)
    for s in (-1, 1):
        rest.append(sleeve(s, blouse, [(0, 0.11), (0.07, 0.12), (0.092, 0.19), (0.086, 0.27), (0.064, 0.33), (0, 0.34)]))
        rest.append(sleeve(s, blouse, [(0.05, 0.32), (0.058, 0.34), (0.068, 0.42), (0.092, 0.5), (0.102, 0.54), (0.092, 0.55), (0.074, 0.548)]))
        rest.append(sleeve(s, lace, [(0.1, 0.535), (0.112, 0.558)], wave=(14, 0.08)))
        rest.append(sock(s, fluff, 0.3, fluffy=True))
        rest += shoes(s, shoe, strap, strap_mat=strap)
    # (the skirt: from the hem up, so its faces point out and a colour you pick shows)
    skirt = k.lathe([(0.29, 0.6), (0.25, 0.67), (0.2, 0.78), (0.16, 0.89), (0.142, 0.95)], skirt_mat, sides=40, wave=(18, 0.05))
    skirt.scale = (1, 0.86, 1)
    frill = k.lathe([(0.31, 0.575), (0.283, 0.61)], lace, sides=48, wave=(30, 0.07))
    frill.scale = (1, 0.86, 1)
    return rest, [(skirt, body_rule), (frill, "hips")]


# --- outfit 2: the strawberry pinafore ---------------------------------------------
def outfit_pinafore():
    pink = k.material("pinafore", "#F6A7BF", "cloth", two_sided=True)
    white = k.material("apron", "#FFFDFB", "cloth", two_sided=True)
    berry = k.material("berry", "#E5505E", "ceramic", rough=0.5)
    berry_leaf = k.material("berry_leaf", "#6CBF5A", "cloth")
    red_shoe = k.material("shoe_red", "#D94A5C", "painted", rough=0.45)
    main = [torso(pink)]
    for prof, rule in (([(0.24, 0.72), (0.2, 0.8), (0.165, 0.9), (0.145, 0.95)], body_rule), ([(0.31, 0.58), (0.27, 0.64), (0.235, 0.72), (0.215, 0.76)], "hips")):
        tier = k.lathe(prof, pink, sides=40, wave=(18, 0.07))
        tier.scale = (1, 0.86, 1)
        main.append((tier, rule))
    rest = []
    apron = k.lathe([(0.255, 0.62), (0.215, 0.72), (0.172, 0.86), (0.158, 0.93)], white, sides=24, arc=FRONT)
    apron.scale = (1, 0.9, 1)
    edge = k.lathe([(0.27, 0.6), (0.255, 0.63)], white, sides=24, arc=FRONT, wave=(16, 0.1))
    edge.scale = (1, 0.9, 1)
    bib = k.box((0.14, 0.014, 0.15), white, at=(0, -0.128, 1.04), bevel=0.014, segments=2)
    rest += [(apron, body_rule), (edge, "hips"), (bib, "chest")]
    for s in (-1, 1):
        rest.append((k.tube([(s * 0.06, -0.13, 1.11), (s * 0.085, -0.08, 1.27), (s * 0.085, 0.06, 1.26), (s * 0.06, 0.125, 1.0)], [0.011, 0.011, 0.011, 0.011], white, sides=6, flatten=0.4), "chest"))
        rest.append(sleeve(s, white, [(0, 0.11), (0.072, 0.12), (0.092, 0.18), (0.082, 0.24), (0.056, 0.255), (0, 0.26)]))
        rest.append(sleeve(s, white, [(0.078, 0.24), (0.088, 0.262)], wave=(12, 0.1)))
        rest.append((k.sphere(0.05, white, at=(s * 0.045, -0.105, 1.29), segments=10, rings=6, scale=(1.2, 0.55, 0.35), rot=(0, 0, s * 0.3)), "chest"))
        rest.append(sock(s, white, 0.2, fluffy=True))
        rest += shoes(s, red_shoe, red_shoe, strap_mat=red_shoe)
        bx = s * 0.085
        rest.append((k.sphere(0.024, berry, at=(bx, -0.205, 0.69), segments=10, rings=8, scale=(1, 0.55, 1.15)), body_rule))
        rest.append((k.sphere(0.014, berry_leaf, at=(bx, -0.208, 0.718), segments=6, rings=4, scale=(1.4, 0.4, 0.6)), body_rule))
    rest += chest_bow(berry, (0, -0.13, 1.25), size=0.75)
    return rest, main


# --- outfit 3: the cosy hoodie (bunny ears on the hood) -----------------------------
def outfit_hoodie():
    mint = k.material("hoodie", "#A9E2CF", "cloth")
    cord = k.material("cord", "#FFFFFF", "cloth")
    shorts_mat = k.material("shorts", "#F1E9DB", "cloth")
    sock_mat = stripes("sock_stripes", (0.8, 0.74, 0.95), (1.0, 1.0, 1.0), 10)
    sole = k.material("sole_lilac", "#C9B6EF", "painted")
    white_shoe = k.material("shoe", "#FDFBF8", "painted")
    big = [(0, 0.655), (0.16, 0.655), (0.182, 0.72), (0.178, 0.88), (0.186, 1.02), (0.182, 1.14), (0.142, 1.25), (0.06, 1.32), (0, 1.33)]
    body = k.lathe(big, mint, sides=24)
    body.scale = (1, 0.84, 1)
    band = k.lathe([(0.166, 0.64), (0.186, 0.655), (0.186, 0.71), (0.176, 0.72)], mint, sides=24)
    band.scale = (1, 0.84, 1)
    hood = k.sphere(0.15, mint, at=(0, 0.13, 1.27), segments=16, rings=10, scale=(1.15, 0.55, 0.62))
    main = [(body, body_rule), (band, "hips"), (hood, "chest")]
    for s in (-1, 1):
        main.append(sleeve(s, mint, [(0, 0.11), (0.08, 0.12), (0.095, 0.22), (0.088, 0.36), (0.086, 0.48), (0.076, 0.52), (0.072, 0.545), (0.052, 0.545)]))
        main.append(sleeve(s, mint, [(0.072, 0.51), (0.081, 0.52), (0.081, 0.545), (0.072, 0.55)]))
        # bunny ears on the hood, standing up behind the head
        ear = [Vector((s * 0.065, 0.17, 1.33)), Vector((s * 0.085, 0.22, 1.48)), Vector((s * 0.09, 0.235, 1.62)), Vector((s * 0.088, 0.23, 1.68))]
        main.append((k.tube(ear, [0.035, 0.04, 0.032, 0.0], mint, sides=8, flatten=0.45, up=(0, 1, 0)), "chest"))
    pocket = k.box((0.19, 0.018, 0.09), mint, at=(0, -0.155, 0.79), bevel=0.015, segments=2)
    main.append((pocket, body_rule))
    rest = []
    for s in (-1, 1):
        rest.append((k.tube([(s * 0.032, -0.145, 1.26), (s * 0.036, -0.158, 1.16), (s * 0.037, -0.16, 1.09)], [0.007, 0.007, 0.007], cord, sides=5), "chest"))
        rest.append((k.sphere(0.011, cord, at=(s * 0.037, -0.16, 1.082), segments=6, rings=4), "chest"))
        rest.append(sock(s, sock_mat, 0.44))
        rest += shoes(s, white_shoe, sole, sneaker=True)
    shorts = k.lathe([(0.19, 0.6), (0.18, 0.66), (0.17, 0.7)], shorts_mat, sides=24)
    shorts.scale = (1, 0.82, 1)
    rest.append((shorts, "hips"))
    return rest, main


# --- outfit 4: overalls over a striped tee -----------------------------------------
def outfit_overalls():
    denim = k.material("overalls", "#8DB2E2", "cloth", two_sided=True)
    button = k.material("button", "#F5C842", "metal")
    tee = stripes("tee_stripes", (1.0, 0.86, 0.45), (1.0, 0.99, 0.95), 12)
    yellow = k.material("tee_yellow", "#FFD977", "cloth")
    sole = k.material("sole_yellow", "#F7C948", "painted")
    white_shoe = k.material("shoe", "#FDFBF8", "painted")
    rest = [torso(tee)]
    for s in (-1, 1):
        rest.append(sleeve(s, yellow, [(0, 0.11), (0.07, 0.12), (0.086, 0.18), (0.078, 0.24), (0.064, 0.255), (0, 0.26)]))
        rest.append(sock(s, k.material("sock", "#FFFFFF", "cloth"), 0.15))
        rest += shoes(s, white_shoe, sole, sneaker=True)
    shorts = k.lathe([(0.2, 0.6), (0.185, 0.68), (0.162, 0.8), (0.156, 0.86)], denim, sides=24)
    shorts.scale = (1, 0.82, 1)
    bib = k.box((0.15, 0.016, 0.17), denim, at=(0, -0.132, 0.95), bevel=0.014, segments=2)
    pocket = k.box((0.07, 0.008, 0.05), denim, at=(0, -0.142, 0.95), bevel=0.007, segments=1)
    main = [(shorts, body_rule), (bib, body_rule), (pocket, body_rule)]
    for s in (-1, 1):
        main.append((k.tube([(s * 0.06, -0.138, 1.03), (s * 0.085, -0.09, 1.26), (s * 0.085, 0.06, 1.26), (s * 0.06, 0.13, 0.86)], [0.016, 0.016, 0.016, 0.016], denim, sides=6, flatten=0.4), "chest"))
        rest.append((k.sphere(0.015, button, at=(s * 0.06, -0.143, 1.02), segments=8, rings=6, scale=(1, 0.5, 1)), "chest"))
    return rest, main


OUTFITS = [("sailor", "Skirt", outfit_sailor), ("pinafore", "Pinafore", outfit_pinafore), ("hoodie", "Hoodie", outfit_hoodie), ("overalls", "Overalls", outfit_overalls)]
nodes = {
    "Pastel_Body": [(head, "head"), (cap, "head"), (neck, lambda x, y, z: k.blend("chest", "head", (z - NECK_Z + 0.02) / 0.06))]
    + [(e, "head") for e in ears]
    + [(lock, "head") for lock in locks]
    + base,
    "Bow": [(p, "head") for p in bow_parts],
}
looks = {}
for oid, main_name, make in OUTFITS:
    rest, main = make()
    nodes["Outfit_" + oid] = rest
    nodes[main_name] = main
    looks[oid] = {"Pastel_Body", "Bow", "Outfit_" + oid, main_name}
k.finish_rigged("avatar_pastel", opts, rig, nodes, budget=40000, smooth_angle=50, looks=looks)

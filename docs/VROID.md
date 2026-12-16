# Making Sunrise people in VRoid Studio

VRoid Studio is a free program for making anime-style 3D characters: you
shape the face, eyes, hair, body and clothes with sliders and brushes, no 3D
skills needed. Sunrise World can use the characters you make: they walk, run,
jump, sit and do the emotes like everyone else, drawn in VRoid's toon style
(soft bands of light and shade, outlines), with hair and skirts that swing as
they move, and they blink.

**Can we use them?** VRoid Studio's guidelines allow characters made with it
in games, also to make money, unless a preset item (a hairstyle, a piece of
clothing) says otherwise in its own licence. Things from VRoid's own presets
are fine. If you use something from someone else (VRoid Hub, BOOTH), check
its licence first.

## 1. Get VRoid Studio

Free, for Windows: from Steam (search "VRoid Studio") or
https://vroid.com/en/studio.

## 2. Make a character

Start a **New** character (pick a base: you can change everything). The tabs
along the top:

- **Face:** big round eyes (eye size, and the eyes' colour and highlights),
  a small mouth, blush on the cheeks. The cute look in the pictures is mostly
  the eyes: large, bright, with a couple of sparkles.
- **Hairstyle:** start from a preset and change it: a fringe, long locks,
  buns, twin tails. Hair colour and its shading are here too. Clips and bows
  are under Accessories.
- **Body:** for the chibi look, a **bigger head**, a **shorter body**,
  shorter arms and legs, small hands and feet. Try a few: the head about a
  third of her height is close to the pictures.
- **Outfit:** tops, bottoms, one-pieces, socks, shoes, accessories, each in
  any colour (and you can paint on the textures). Pastel colours: soft blue,
  pink, mint, lavender, cream.
- **Look:** how it's shaded. Keep the toon style; **outlines** (their
  thickness) are set here too.

Save your project often (File → Save).

## 3. Export it for Sunrise

**Camera/Exporter → Export** (the button at the top right), then:

1. **VRM 1.0** (not 0.0).
2. **Reduce it**, so phones can draw it (the art guide: 10,000 to 30,000
   triangles for a person and their outfit):
   - Reduce polygons: turn it on (hair and clothes).
   - Texture atlas resolution: **1024** (2048 only if it looks blurry).
   - Reduce bones (hair, clothes): on.
   - Fewer materials: on, as few as looks right (about 8).
   - Aim for a file under about **5 MB** (smaller is better: 2 to 3 MB).
3. **Information:** a title (her name) and you as the author. Under the
   permissions: **allow** others to use it as an avatar, and commercial use
   if you might ever sell things.
4. Save it as `assets/world/people/<her-name>.vrm` in the Sunrise folder
   (make the `people` folder), with a simple name: small letters, no spaces,
   like `mochi.vrm`.

**More outfits:** change her outfit in VRoid and export again with another
name (`mochi-hoodie.vrm`, `mochi-dress.vrm`). Each outfit is its own file.

## 4. Tell Claude

Say which file and what she's called. Claude adds her to the people in
Your look (`looks` in `js/world/avatar.js`):

```js
{ id: "mochi", name: "Mochi", vrm: "people/mochi.vrm" },
```

…checks her in the game (standing, walking, sitting, the emotes), and adds
her to the tests. If a pose looks wrong (an arm through the skirt), the
answer is usually in VRoid (a shorter skirt, slimmer sleeves) or a small fix
in how the moves are fitted to her.

## How it works (for whoever changes the code)

- `js/vendor/three/three-vrm.module.js`: three-vrm 3.6.1 (MIT, pixiv), loads
  VRM files with their toon material (MToon) and swinging hair (spring
  bones). Its `import "three"` lines are changed to `./three.module.js`, so
  it uses Sunrise's own three.js.
- `js/world/vrm.js`: loads a VRM, turns the KayKit people's moves
  (`moves.glb`) into the VRM's bones (once for each file), and each frame
  updates the swinging and blinking. Only loaded when someone is a VRM
  person.
- `js/world/avatar.js`: a person with `vrm:` is made by `makeVrmAvatar`,
  with the same controls as the others (moves, sitting height, Your look).
- Tried with three-vrm's own sample character (VRM 1.0, pixiv, commercial
  use and changes allowed, no credit needed): it stands, runs and faces the
  right way in the game. It's 10 MB, so it isn't part of Sunrise.

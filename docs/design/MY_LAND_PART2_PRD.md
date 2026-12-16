# My Land redesign: Part 2 PRD (colours and lighting)

From [SUNRISE_MY_LAND_VISUAL_REDESIGN.md](SUNRISE_MY_LAND_VISUAL_REDESIGN.md), Part 2, "Immediate first task". Status: built for approval (December 2026).

**Reference images**: `images/target-overhead.png` (Target A) and `images/palette.png` (the colour table), added by the product owner. Target B and the two "current" pictures aren't in the project.

## 1. Problem

My Land looks too bright, too green, too saturated and too flat (brief, Part 2). Causes found in the code:

| # | Where | What it does now | Why it looks wrong |
|---|---|---|---|
| D1 | `themes.meadow` (engine3d.js) | Grass 0x93d873, 0x80cc66, 0xa6e283; crowns 0x6cc35a and others; water 0x56cfe4 | Lime greens and cyan water: the "fluorescent" look |
| D2 | `makeSmoothGround`, and `makeGround` with `deep` (engine3d.js) | Grass gets `offsetHSL(0.01, +0.16, -0.12)`: more saturation | Pushes lime further, towards neon |
| D3 | Lights (engine3d.js `times.day`) | Sky light (hemisphere) 1.8 × 0.92, sun 2.2 | The sky light is almost as strong as the sun: little difference between sunlit and shaded, so it looks flat and washed out |
| D4 | Tone mapping | ACES Filmic, exposure 1.05 to 1.08 | ACES lifts and shifts bright greens (towards yellow and cyan) and desaturates highlights unevenly |
| D5 | Ground colours (engine3d.js `colourOf`) | Path 0xe3c193 or 0xc9a27c, stone 0xc4beb7, sand 0xf8e2b0: fixed | Not tied to a palette: warm orange paths and pale sand fight the greens |
| D6 | Grass tufts (nature.js `grassGreens`) | 0x6cbf55 and others, on dark-based blade pictures | Dark, saturated spikes against a bright ground (the "hundreds of dark spikes"). The tuft models are Part 1 work; their colours are part of this |
| D7 | Sky | Blue top 0x4f97ec, warm white horizon; round 3D puff clouds | Puffs look like plastic balls |

The colour pipeline itself is correct: the output is sRGB, colour pictures are marked sRGB, and the ground's detail pictures are marked linear. Nothing to fix there.

## 2. Goal

Three selectable presets for My Land, each fixing D1 to D7 in its own way, plus the current look ("Classic") for the before-and-after:

- **A. Soft natural daylight**: neutral, clear, gentle contrast. Neutral tone mapping; a balanced sun and sky light.
- **B. Warm storybook sunlight**: a warmer, stronger sun; soft warm shadows; the brief's palette at its warmest. AgX tone mapping.
- **C. Muted painterly afternoon**: lower, golden light; more muted, sage-leaning colours; softer contrast; a touch more haze. AgX tone mapping.

All three use the brief's colour table as the base: meadow grass #899B64, sunlit #A8B77C, shaded #65764D, sage #9DAF8A, olive foliage #788451, forest green #3D6045, bark #70543D, stone #A8A294, path stone #C6B9A3, cream #EEE4D2, terracotta #B67D61, dusty pink #D4A1A5, lavender #A39AC1, pond #648E91, soft yellow #E3D9AC, warm gold #C5A16B. Each preset nudges it by its light.

## 3. Requirements

- **R1** Each preset sets, on its own: the materials' colours (grass, tufts, foliage, blossoms, flowers, water, path, stone, sand), the lights (sun colour and strength, sky light colour and strength), the tone mapping and exposure, the sky's colours, the fog colour, and whether the round puff clouds show. No global colour filter.
- **R2** No extra saturation boost (D2) in a preset; grass colours are used as given.
- **R3** Picking: World ⋮ → "Colour and light: …", with A, B, C and Classic. Kept on this device, so it's easy to compare without changing anyone's saved world. Starts as Classic until approved.
- **R4** Applies to **My Land** (your island and the islands you visit), not the shared world, the Nature preview or rooms indoors.
- **R5** Unchanged: map size, layout, terrain shape, gameplay, saved objects, the UI and avatar colours. The themes (Meadow, Autumn, Snow, Tropical, Seasons) still work with Classic.
- **R6** Before and after: browser screenshots from the same camera position on My Land, for Classic, A, B and C.
- **R7** Speed: no new rendering passes. Tone mapping, colours and light strengths cost nothing extra.

## 4. Out of scope (Part 1, after approval)

New tree, grass, flower, path, cottage or water models; the benchmark garden; terrain texture changes beyond colour; the whole world.

## 5. Tasks

1. **T1** In engine3d.js `themes`, add the presets `preset_a`, `preset_b` and `preset_c`. Each has grass, sand, water, crowns, pine, blossoms, blooms and tufts from the palette; `ground` (path, stone, soil, sand); `light` (hemi, sun, exposure, sunColour, skyColour, top, horizon, tone); `puffs: false`; `natural: true` (no saturation boost); `story` (the soft storybook ground shading, B and C).
2. **T2** In engine3d.js `setLook`: when the theme has `light.tone`, set `renderer.toneMapping` (Neutral or AgX; ACES otherwise). Apply the sun and sky colours, and the sky top, horizon and fog colours. Set `storyGround` from `theme.story` as well as from the storybook theme.
3. **T3** `makeGround` and `makeSmoothGround`: use `theme.ground` colours for path, stone, soil and sand when given, and skip the saturation boost when `theme.natural`.
4. **T4** world-home.js `worldLookNow`: on My Land (not shared, not bench, not inside), if the device's preset is A, B or C, return that preset as the theme (time and weather unchanged).
5. **T5** world.js ⋮ menu: "Colour and light: Classic | A … | B … | C …" opens a small chooser (four buttons, 44px tall), stores `sunrise-world-preset` and shows the world again.
6. **T6** Screenshots from the same camera on My Land: Classic, A, B, C (screenshot tool: `PresetOff`, `PresetA`, `PresetB`, `PresetC`).
7. **T7** Tests: a new check in `steps76` (pick a preset → the theme and tone mapping change, then back to Classic); steps74 and steps61 still pass.
8. **T8** Docs: WORLD-PLAN section 63; PROJECT.md; the version stamp.

## 6. Task review

- **T1, T5 (risk: themes listed in the Island look dialog).** If the Island look dialog lists every theme, the presets would show there too. Check: the dialog has its own list of theme ids, so presets don't appear. *(Checked in code before building.)*
- **T2 (tone mapping change at run time).** three.js recompiles a material when the renderer's tone mapping changes. The Nature preview and the big world keep ACES, because they don't use a preset theme.
- **T3 (paths are a fixed colour today).** Changing them only in the preset themes keeps Classic exactly as it was (R5).
- **T4 (visiting friends).** The preset is a device preference, so a visitor sees a friend's island in their own preset. That's fine for review; the decision is the product owner's after approval.
- **T5 (UI rules).** A small dialog like "How far you see", with buttons 44px tall, text 13px or more, and icons from icons.js.
- **Order.** T1, T2 and T3 first (they're independent of the UI); then T4 and T5; then T6 screenshots and T7 tests; then T8.
- **Not doing now:** removing the puff clouds in Classic (R5: Classic stays the "before").

## 7. Result (for approval)

Pick a preset in World ⋮ → **Colour and light** (on your own land; kept on this device). Same-camera screenshots, from the test computer (no graphics card, so softer and without the soft-shadow effects a real computer adds):

| | Overhead | Gameplay |
|---|---|---|
| Classic (before) | `images/part2-classic-overhead.png` | `images/part2-classic-gameplay.png` |
| A. Soft natural daylight | `images/part2-a-overhead.png` | `images/part2-a-gameplay.png` |
| B. Warm storybook sunlight | `images/part2-b-overhead.png` | `images/part2-b-gameplay.png` |
| C. Muted painterly afternoon | `images/part2-c-overhead.png` | `images/part2-c-gameplay.png` |

What was tuned after the first shots:
- B and C were too grey with AgX. B now uses Neutral tone mapping with a stronger warm sun; C stays AgX with a little more colour and less haze.
- The grass picture's contrast is gentler in the presets: no blotches.
- Lighter blossom colours.

**Limits, for Part 1 (models)**:
- The cottage's roof is a bright orange in the model itself, not from the theme.
- The blossom trees darken their own leaf pictures, so they read deep rose, not dusty pink.
- The grass tufts are still the dark spiky models.
- The round puff clouds are gone in the presets, and are still there in Classic.

*Checks*: `steps76` (20, including choosing A and back to Classic), `steps74` and `steps61` pass.

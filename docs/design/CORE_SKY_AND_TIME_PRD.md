# Sky, time of day and distant scenery: core PRD

Status: For approval (reviewed: design and industry; open questions answered by the product owner, 20 December 2026)
Track: Core (`js/world/render/engine3d.js` and `view.js` draw every outdoor map; `island-look`, the lamps and the windows depend on them)
Decision record: docs/decisions/0008-sky-and-time-of-day.md (written once the design is approved)
Asked for by: the product owner (20 December 2026: "the view beyond the map looks empty"; "no sun, no day and night")

## 1. Problem

Past the edge of an island there's nothing to see: flat sea, then a pale sky
(picture: [lantern-cove/section-11/11B-arrival.png](lantern-cove/section-11/11B-arrival.png), Lantern Cove's arrival).
The art rules ask for depth there ([SUNRISE_NATURE_ART.md](../SUNRISE_NATURE_ART.md):
"distant mountains and forests become gradually softer";
[SUNRISE_NATURE_RENDERING.md](../SUNRISE_NATURE_RENDERING.md) §12 "distant
mountain silhouettes", §13 "background: forests, mountains, distant scenery").

Time of day exists but doesn't feel alive. What's there today
([engine3d.js](../../js/world/render/engine3d.js), `times` and `setLook`):

| Have | Missing |
|---|---|
| A sun (one directional light, soft shadows that follow you) | The sun itself in the sky: only a glow, no disc; no moon |
| A painted sky dome (gradient, sun glow, drifting procedural clouds), stars | Anything on an island's sea horizon |
| Three fixed looks: Day, Sunset, Night; "the real time" picks one of the three by the device's clock, every minute | Change between them: it **jumps**; the sun never moves; no dawn |
| Weather (sunny, cloudy, rain, snow), fog, water that takes the sky's colours | |
| Lamps (on at night) and warm windows (a little at sunset, more at night) ([view.js](../../js/world/render/view.js) `shown.setLook`) | |

Who it affects: everyone outdoors (My Land, Explore, the previews).

## 2. Goals

- An island's sea horizon is never empty: soft, pale scenery sits out at sea on the maps whose description has it.
- Time of day changes **smoothly**: the sun moves across the sky, and the light, shadows, sky, clouds, fog and water change with it. Dawn, day, dusk and night, with no jumps.
- The sun and the moon can be seen in the sky, where the light comes from.
- Night is beautiful and still easy to play in (children use Sunrise).
- Nothing gets slower: within [PERFORMANCE.md](../PERFORMANCE.md) on phones.
- Everything that works today keeps working: the fixed choices, old saved worlds, presets A/B/C, the lamps and windows.

## 3. Non-goals

- **A photo HDRI sky** or a physically based atmosphere (Unreal's Sky Atmosphere): it doesn't fit Painterly Storybook, it's heavy, and a photo can't change with the time.
- Volumetric (3D) clouds, god rays, lens flare, bloom changes, cascaded shadows.
- Moon phases, seasons in the sky, the stars' real positions.
- New weather, or changes to how weather works.
- Inside your home (stays as it is); Model Maker's and the Look/Build previews' own lights.
- Changing any land's generation (a backdrop is not land you can walk on).
- A backdrop in Explore: its own far-off land already fills its horizon (see the design review).
- Lighting Explore's lamp posts (`kit.lamp_post` never lit there): a separate small change.

## 4. Requirements

- **R1 (Must) Smooth time:** the look (sky, sun and sky light colour and strength, fog, water, clouds, exposure, stars, shadow strength) is worked out from **one number, the hour**, blending between key times with wide bands (dawn 5:00–7:00, day 7:00–17:00, dusk 17:00–19:30, night 19:30–5:00), so a minute of game time never jumps.
- **R2 (Must) The sun moves:** it rises in the east, crosses, sets in the west, never lower than a set height while it lights the land (no long, cut-off shadows). At night the moon gives the light (pale blue, weaker). The handover happens **below the horizon**: the light and its shadows fade to nearly nothing, turn, and fade back in.
- **R3 (Must) Sun and moon in the sky:** a soft painted sun disc and a moon, where the light comes from; hidden by thick weather cloud.
- **R4 (Must) Same time for everyone in one place:** two people on the same island, or in Explore, see the same time of day, **whatever their devices' clocks or time zones say**.
- **R5 (Must) Today's choices keep working:** Island look's Day / Sunset / Night stay **fixed** looks (today's colours), and **Dawn** is added as a fourth (Q5); "The real time" becomes the smooth version of itself; old saved worlds open the same; presets A, B, C and themes keep their own daytime look, and **their tone mapping never switches while you play** (no jump, no hitch).
- **R6 (Must) Night things follow the light:** by how dark it is, not by a name: lamps come on at dusk and go off at dawn (one switch, a short fade, no flicker); warm windows brighten smoothly with the dark (today's levels: a little at sunset, full at night).
- **R7 (Must) Distant scenery at sea:** an island map's description can name its backdrop (for Lantern Cove: far islands, sea stacks, a far coast with hills, a far-off lighthouse (Q3)), shown out at sea, paler and bluer with distance, never reachable, no edge or gap visible from anywhere you can stand. **Lantern Cove first** (the picture's island: the benchmark); My Land only after the product owner approves it.
- **R8 (Must) Night stays playable, a soft blue storybook night** (Q4), never near black: a measured floor: paths, people and buildings at night at least a set brightness (worked out by the Node check from the night key's light), and a picture on Low (phone) the product owner checks.
- **R9 (Must) The day's length is the island template's:** each island template (a map's description) says how long its day is: the real clock, or a game day of so many minutes (product owner, Q1). A template that doesn't say: the real clock.
- **R10 (Should) Shiny things reflect the sky:** gold and metal take the sky's colour at sunset and night (today they always reflect a white room); not on phones.
- **R11 (Could)** Stars fade in and out; clouds turn pink at dawn and dusk; a shooting star now and then.
- **Always Must:** nothing else the player can see changes; old saved worlds open; within the budgets; every feature keeps working.

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| `render/engine3d.js` | `times`, `timeNow` (device clock), `setLook`, `makeSky`, sun/hemi/fog/water, `makeStars`, `makeWeather.set(how, night, …)` (stars = night), tone mapping by preset (l. 441) | yes: the heart of it |
| `render/view.js` | `shown.setLook` and its `night` flag (l. 1668); `warmWindows` (`glowFor` by name, l. 1681); `shown.isNight`; `resetActors` (l. 1731); `setDistance` re-sends `view.look` (l. 2130) | yes: by darkness; keep the asked-for time when re-sent |
| `render/actors.js` | `glowsAtNight`, `actor.light(night)` | yes: a lamp's fade |
| `features/island-look/` | `times`, `timeNow`, the minute timer, saves `settings.time` | yes: hands the core a time setting, no longer works out the hour; its timer stays only for changing weather |
| `maps/*.js` | `look:` (bigWorld, myLand, home) | the island maps gain `backdrop` (R7); the others no |
| Themes and presets (`themes[…].light`) | daytime-only overrides of sun, sky, horizon, tone mapping | yes: their own key times |
| `features/model-maker`, `look`, `build` | their own preview lights | no |
| Tests | `steps67` (l. 39 `stars.visible`; l. 47 `look.time === engine.timeNow()`; the hours), `steps76` (warm windows at night, presets), `steps74`/`steps78` (Explore: must not change), `tests/node/world-core.mjs` (saving `time`) | yes: steps67's two checks change with the smooth time; the rest pass unchanged |
| WORLD-ARCHITECTURE.md | the events table | yes: the new `time` event |

## 6. Acceptance

- **R1:** a Node check walks 0:00 to 24:00 in one-minute steps: no colour, strength or exposure changes by more than a small amount between two steps; noon = today's Day exactly, the middle of dusk = today's Sunset, midnight = today's Night.
- **R2:** Node: the sun's direction rises in the east and sets in the west, never below the set height while it lights; across dusk and dawn the light's strength is near zero at the moment its direction turns. Browser (steps67): at 9:00 and 15:00 the shadows point opposite ways. On a real phone, a sped-up day: no visible shadow crawl (the product owner looks).
- **R3:** steps67: the sun and moon are drawn where the light comes from; with rain, neither shows.
- **R4:** Node: the same server time with two different device clocks and time zones gives the same look.
- **R5:** steps76 passes unchanged for A/B/C; steps67's Day / Sunset / Night pass; an old saved world with `time: "night"` opens to night; Node: no tone mapping change between any two times of one preset.
- **R6:** steps67/76: at 22:00 lamps are lit and windows full; at noon neither; walking the time across dusk, each lamp switches once, windows rise smoothly.
- **R7:** a check of Lantern Cove: its backdrop is there; from its highest point and every shore no gap or edge shows (one screenshot batch at the end); the backdrop adds at most **3 draw calls** and **20,000 triangles**, casts no shadow.
- **R8:** Node: the night key's light on a mid-grey path ≥ the floor; the product owner checks a night picture on Low.
- **Budgets:** steps67 (the phone budget) and steps74 pass; on a real phone, frame time unchanged within 1 ms, no hitch at any time of day.

## Design

### Context

`setLook(look)` in engine3d sets everything at once from `times[look.time]`,
then a theme's daytime light (and its tone mapping), then weather.
`island-look` turns "real" into a name by the device's clock and calls it
every minute. `view.js` wraps it and switches lamps and windows by the name
`"night"`; `setDistance` re-sends `view.look`. The sky is one shader dome; the
sun one directional light at a fixed `sunAt` per look, its shadow box ±18 m
following you.

### The contract (what features call or receive)

- `view.setLook({ theme, time, weather, … })`: `time` stays a **setting**:
  `"day" | "sunset" | "night" | "real"` (as saved today), or a number of hours
  (previews, tests). **The core owns the clock**: for `"real"` it works out
  the hour itself, each moment, from the shared time (below).
- `view.look` keeps what was asked for (`time`: the setting) plus, read-only,
  `hours` (now) and `dark` (0 full day to 1 full night). Re-sending
  `view.look` (`setDistance`) keeps "real" live.
- `view.look.dark` replaces the name checks for lamps, windows, stars and
  weather's night.
- Event **`time`** `{ dark: boolean }`, sent when it crosses the lamps'
  threshold (added to WORLD-ARCHITECTURE.md's events table).
- An island map's description may have **`backdrop`** (what's out at sea) and **`day`** (its day's length: `"real"` or minutes; R9).

### The design

1. **The shared clock:** the hour comes from **UTC corrected by the server's
   time** (one request when World opens, as multiplayer games do), never the
   device's own clock. "The real time" on someone's island uses **the
   owner's time zone**, saved with the island (open question 2); a game day
   (R9, the template's `day`) runs from the same shared time, so everyone
   sees the same.
2. **One function from time to look:** `skyAt(hours, theme)` in `render/`,
   plain JavaScript (checked in Node). The key times are each a full look
   (today's `times` plus dawn); in between, blended. Each preset or theme
   has its own key times, so B and C keep their daytime look and **their own
   tone mapping all day**; sunset and night are re-tuned for that tone
   mapping (no switch, no shader rebuild).
3. **The sun:** its direction from the hour: an arc east to west, tilted so
   noon shadows aren't straight down, never below a set height while it
   lights. Below the horizon the light fades to near zero, turns to the
   moon, and fades back. The shadow box snaps to whole texels as it
   follows you (new: today it follows smoothly); for the turning, soft shadows (already PCF soft, radius 4)
   and a little more bias, and the direction moved in steps only too small to
   see.
4. **Updating:** the look is worked out **a few times a second**, not every
   frame (uniforms and light values only: no new objects, no shaders
   rebuilt).
5. **The sky shader:** a sun disc and a moon disc added to the existing dome
   (no new draw call); stars and cloud colours by `dark`.
6. **Backdrop (Lantern Cove first):** layered, like Valve's 3D skybox:
   near layers (far islands, sea stacks) **fixed in the world**, out at sea
   past where you can go, so they shift as you move; only the farthest layer
   (a far coast's hills) follows the camera like the sky. One merged mesh
   per layer, one shared material taking the fog colour at its own distance,
   no shadows, inside the camera's far plane. Made with Model Scripts in
   Blender ([BLENDER.md](../BLENDER.md)), Painterly palette.
7. **Reflections (R10):** the sky dome drawn into one small reused
   environment map (64 px a face) **only on loading and when the time
   reaches a new key time**, measured (one blocking job: PERFORMANCE.md
   §3), not on Low.

### Alternatives considered

- **A photo HDRI per time of day** (what many Unreal and Unity scenes do):
  one picture gives sky and light. No: photoreal, not Painterly; 4–30 MB
  each; doesn't move; blending pictures looks muddy.
- **A physical sky** (three.js `Sky`, Unreal's Sky Atmosphere): correct
  colours from the sun's angle. No: realistic and hard to art-direct;
  hand-picked key colours are what stylised games do (industry review).
- **One painted panorama on a ring** (a matte painting): the cheapest. But
  everything on it moves with you, so near islands look painted on;
  modelled near layers have parallax. Kept for the farthest layer if
  modelled hills don't look right.
- **Two lights, sun and moon** (Unreal's Day Sequence): no; one
  shadow-casting light only (PERFORMANCE.md).
- **The device's clock** (Animal Crossing): simplest, but two people on one
  island would see different times (R4).
- **Blending every frame:** smoother, but costs every frame for a change you
  can't see.

### Moving over

`times` stays (as the key times) until every caller uses `skyAt`;
`view.look.time` keeps its meaning (the setting). The last task removes the
per-name checks (`"night"`, `glowFor`, `time.stars`) and island-look's
"real" timer.

### Cross-cutting

- **Performance:** no new draw calls for sun and moon; backdrop ≤ 3 draw
  calls and 20k triangles, no shadows; reflection refresh measured, not on
  Low; no tone mapping switch.
- **Saving:** `settings.time` keeps its values; the owner's time zone added
  for "real" (an old world without it: the owner's device sets it the next
  time they open it; until then, Sydney's).
- **Safety:** night isn't scary or too dark (R8).
- **Tests:** Node checks of `skyAt` and the shared clock; steps67, steps76,
  a Lantern Cove check; steps74/78 unchanged.

### Risks

- **Presets tuned by day only:** their sunset and night need new colours
  under their own tone mapping → the product owner checks pictures at 4
  times in stage 1.
- **Shadow crawl as the sun turns:** may still show on some devices → soft
  shadows and bias first; if not enough, the sun turns only while you move
  or the camera turns.
- **The server's time** unreachable → the device's UTC, corrected next time.

## Stages

- **Stage 1 (riskiest first): smooth time.** The shared clock, `skyAt`, the
  moving sun with its handover, sun and moon in the sky, lamps and windows by
  darkness, "the real time" smooth, each template's day length (R9), Dawn
  added to Island look, the fixed choices and presets unchanged.
  Product owner checks pictures at dawn, noon, dusk, night.
- **Stage 2: distant scenery.** Lantern Cove's backdrop (the benchmark).
  Then, if approved, My Land.
- **Stage 3: polish.** Sky reflections (R10), R11.

## 9. Open questions: answered by the product owner (20 December 2026)

1. **How long is a day?** A setting for each island template (R9).
2. **Whose time zone** for "the real time" on someone's island? The owner's.
3. **What's out at sea round Lantern Cove?** Far islands, sea stacks, a far coast with hills, a far-off lighthouse.
4. **How dark is night?** A soft blue storybook night.
5. **Island look:** keep Day / Sunset / Night, and add Dawn.

## PRD review

Two fresh reviewers, 20 December 2026 (REVIEWS.md).

**Design review** (architecture, simplest design, budgets, the code):
- *Blocker:* a backdrop "past the fog" in Explore would sit inside Explore's
  own far-off land (`far-land.js` reaches the fog's end) → **changed**: the
  backdrop is for islands with a sea horizon; Lantern Cove first; Explore a non-goal.
- *Major:* presets B and C switch tone mapping by day (engine3d l. 441):
  can't blend, and on Low it rebuilds shaders → **changed**: each preset keeps
  its tone mapping all day (R5, design 2).
- *Major:* R4 broken by the device's clock and time zones → **changed**: the
  shared clock from the server's time; the owner's time zone (design 1, Q2).
- *Major:* `setDistance` re-sends `view.look`, so a name would freeze "real"
  → **changed**: `view.look.time` keeps the setting; `hours`, `dark` read-only.
- *Major:* who owns the clock was unclear → **changed**: the core.
- *Major:* the sun→moon handover flips shadows; low sun cut off by the ±18 m
  shadow box → **changed**: handover below the horizon, a minimum height (R2).
- *Minor:* the panorama's rejection didn't separate it from a following ring
  → **changed** (alternatives). *Minor:* missing dependants (`actors.js`,
  weather's night, `resetActors`, steps67 l. 39/47) → **added**; Explore's
  unlit lamp posts → a non-goal. *Minor:* windows have two levels → **R6
  changed** (they fade). *Minor:* the `time` event in the events table →
  **added**. *Nit:* PMREM is one blocking job → **changed**: on loading and
  new key times only, measured.

**Industry review** (how studios do it, sources below):
- *Major:* shared time from device clocks fails (clocks changed, time
  zones); games use a server clock and an offset → **changed** (design 1).
- *Major:* texel snapping fixes a moving shadow box, not a turning sun
  (crawl in Unreal and Godot day cycles) → **changed** (design 3, R2's
  phone check, a risk).
- *Major:* sun→moon handover → **changed** (as above).
- *Major:* a camera-following ring has no parallax → **changed**: near
  layers fixed in the world, only the farthest follows (Valve's 3D skybox).
- *Minor:* PMREM refresh costly on phones; reuse one small target →
  **changed**. *Minor:* night needs a measurable floor → **R8 changed**.
- *Nit:* dawn and dusk too short → **wider bands** (R1). *Nit:* cite the
  day lengths → done (Q1, sources).
- In line with practice: key-time gradients from one number; no physical
  sky or HDRI for a stylised look; sun and moon discs in the dome shader;
  throttled updates; modelled far scenery over flat skyboxes; budgets.

**Sources:**
- Shadow depth maps and texel snapping (Microsoft): https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps
- Flickering shadows in day-night cycles:
  - Unreal: https://forums.unrealengine.com/t/flickering-wobbly-shadows-issue-due-to-day-night-cycle/1965998
  - Godot: https://forum.godotengine.org/t/jittery-shadows-from-day-and-night-cycle/80450
- Unreal's Day Sequence (sun and moon): https://dev.epicgames.com/documentation/en-us/unreal-engine/day-sequence-time-of-day-plugin-for-unreal-engine
- Valve's 3D skybox: https://developer.valvesoftware.com/wiki/3D_Skybox
- Lacklustre far-off scenery: https://www.gamedeveloper.com/design/a-study-of-lackluster-far-off-scenery-in-games
- Network clock sync: https://medium.com/@invicticide/accurately-syncing-unreals-network-clock-87a3f9262594
- The cost of animating PMREM in three.js: https://discourse.threejs.org/t/bad-performances-when-animating-a-pmremgenerator-environment/48043
- Sky: Children of the Light's dynamic environment lighting: https://gamedev.net/news/994-dynamic-environment-lighting-in-sky-children-of-the-light-gdcrewind-gdc2026/
- Day-night colour gradients:
  - https://outscal.com/blog/how-to-create-day-night-cycle-in-unity
  - https://www.indiedb.com/tutorials/daynight-cycle
- Sun and moon in a sky shader: https://godotshaders.com/?p=5154
- Genshin Impact's times of day: https://www.hoyolab.com/article/1920907
- Minecraft's day length: https://minecraft.fandom.com/wiki/Daylight_cycle
- Animal Crossing's clock: https://shacknews.com/article/117080/how-does-time-work-in-animal-crossing-new-horizons

Tasks: CORE_SKY_AND_TIME_TASKS.md (after approval)

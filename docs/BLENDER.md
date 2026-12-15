# Making Sunrise's own 3D models with Blender

Blender (free, version 5.2) is on this computer, so Sunrise isn't limited
to free model packs: we can make our own. There are two ways, each with a
name. Tell Claude which one to use ("make the bench with **Model
Scripts**", "let's try ideas in **Live Blender**").

| | **Model Scripts** | **Live Blender** |
|---|---|---|
| What it is | Each model is a Python script in `tools/blender/models/`. Blender builds it in the background (no window) and saves a `.glb` | Claude works in your open Blender window while you watch, and you can change things by hand too |
| Good for | Models that go in the game: you can rebuild them any time, change one number ("bigger roof"), and every model shares the same colours | Trying ideas, sculpting by eye, tidying a downloaded model, getting free Poly Haven models and textures |
| Blender open? | No | Yes, with the add-on connected |
| What you get | `assets/world/sunrise/<name>.glb`, and day and night pictures to look at | A `.blend` file in Blender (export a `.glb` when it's ready) |
| Saved in git | The script and the `.glb` | Nothing, unless you export it, or turn it into a Model Script |

Use them together: try an idea in **Live Blender**, then turn it into a
**Model Script** so it's kept and can be rebuilt.

Every official model follows the
[art style guide](SUNRISE_ART_STYLE_GUIDE.md): its colours, materials and
triangle budgets.

---

## Model Scripts

### Build a model

```powershell
tools\blender\make-model.ps1 lantern          # one model
tools\blender\make-model.ps1                  # every model
tools\blender\make-model.ps1 lantern -NoPreview
```

It prints the triangles, the size in metres and the materials, and warns
if a model is over its triangle budget:

```
SUNRISE-MODEL name=lantern tris=2080 size_m=(0.29, 0.29, 1.57) materials=['ivory_paint', 'gold', 'glow', 'candle', 'flame']
SUNRISE-MODEL wrote ...\assets\world\sunrise\lantern.glb (75 KB)
```

- The model: `assets/world/sunrise/<name>.glb`
- The pictures: `tools/blender/previews/<name>-day.png` and
  `<name>-night.png` (not saved in git; build again to make them).

It finds Blender in `D:\Program Files\Blender Foundation` (or
`C:\Program Files\…`). If it's somewhere else, set `SUNRISE_BLENDER` to the
full path of `blender.exe`. It starts Blender with `--factory-startup`, so
your own Blender settings and add-ons don't change what it builds.

### The files

| File | What it is |
|---|---|
| `tools/blender/make-model.ps1` | Builds models (above) |
| `tools/blender/sunrise_kit.py` | The kit every model script uses: the palette, materials, shapes with rounded edges, and `finish()` |
| `tools/blender/models/<name>.py` | One model each |
| `tools/blender/previews/` | Preview pictures (not in git) |

### Make a new model

Copy `tools/blender/models/lantern.py` and change it. The pattern:

```python
import sunrise_kit as k
opts = k.args()
k.empty_scene()

wood = k.material("oak", "oak", "wood")       # name in the .glb, colour, kind
k.box((1.2, 0.4, 0.05), wood, at=(0, 0, 0.45), bevel=0.01)
k.cylinder(0.03, 0.45, wood, at=(0.5, 0, 0.225))

k.finish("bench", opts, budget=3000)
```

- **Sizes are in metres**, and in the script Z is up (the `.glb` comes out
  Y-up, which is what the game uses). Make it the same size as the thing
  it replaces (the code models are in `js/world/actors.js`, `kits.js`,
  `nature.js` and `cottage.js`).
- **Colours:** a palette name (`forest`, `leaf`, `fresh`, `lavender`,
  `pink`, `ivory`, `gold`, `oak`, `sand`, `water`) or a `#hex` colour.
- **Kinds** set the roughness and metalness from the style guide:
  `leaves`, `wood`, `cloth`, `painted`, `stone`, `ceramic`, `metal`,
  `glass`. (`metal` is 0.6, not the guide's 0.8 to 1.0: tuned in the
  game, where more turns gold dark brown on Low quality.)
- **Shapes:** `box`, `cylinder` (a cone if you give `radius_top`), `sphere`
  (`scale=` stretches it: petals, cushions), `torus`, `pyramid`. Give
  `bevel=` for softly rounded edges (the style guide wants them on
  furniture, not on rocks or roof tiles).
- **`lathe`** spins a side profile round the middle: basins, bowls, vases,
  columns, posts. List `(radius, height)` points up the outside and back
  down the inside. `wave=(10, 0.05)` gives a scalloped edge (10 lobes),
  `arc=(start, end)` in degrees makes part of a turn (a lily pad with a
  notch, one stream of water). `fountain.py` shows all of these.
- **Moving water (effects):** give a material `fx=` and the game makes it
  move on the graphics card (`js/world/waterfx.js`), with nothing to do each
  frame, even for many copies:
  - `{"fx": "pool", "ripple_r": 0.69, "ripple_n": 10}`: still water that
    shimmers and glints, with ripples and foam spreading from where the
    water lands (`ripple_n` spots round a circle `ripple_r` metres out; 0
    spots: bubbling up in the middle). Make the surface with `lathe(...,
    uv="flat")`.
  - `{"fx": "stream"}`: falling water with streaks flowing down, soft edges
    and foam at its foot. A `lathe` with `arc=` (its texture coordinates
    go across and down it).
  - `{"fx": "foam"}`: a churning crown where a stream lands.
  - `{"fx": "droplets"}`: splashes that jump up and fall back. See
    `droplets()` in `fountain.py`: each droplet carries its own timing.
  The water only moves in the game, not in the preview pictures.
- **Material extras:** `rough=` and `metal=` change the kind's numbers;
  `alpha=` makes it see-through; `two_sided=True` is for thin sheets seen
  from both sides (falling water, leaf cards). Everything else is
  one-sided, which is cheaper to draw.
- **Material names end up in the `.glb`,** so the game can find a part by
  its material. A part that lights up at night uses a material called
  `glow` (give it the glow colour with `emit_strength=1`; the game turns
  it up and down).
- `finish()` joins the parts into one model (fewer things to draw), puts
  the pivot at the bottom middle (where it stands on the ground), smooths
  the shading, saves the `.glb` and makes the pictures.
- **Triangle budgets** (style guide, section 13): small prop 100 to 1,000,
  furniture 500 to 3,000, a feature piece 3,000 to 10,000, a small
  building 3,000 to 15,000.

Anything `sunrise_kit` can't do, a script can do with Blender's own
Python (`bpy`) directly: it's all just Blender.

### Check a model

1. Look at the day and night pictures.
2. A model only shows in the game once something uses it. For nature
   (pines, flowers, grass, ferns, the forest things), add it to `kinds` in
   `js/world/nature.js` with how tall it's drawn: parts whose material is
   `leaves` take the island's colours, and `feel` says how a kind sways.
   For a building
   kit piece (`kit.…`), add it to `blenderModels` in `js/world/kits.js`:
   the piece keeps its id, so saved islands stay the same, and where you
   can't walk and where you sit still come from the code piece. Ask the
   product owner before a model replaces one in the game.
   **After rebuilding a model that's in the game, change the version date
   (`?v=…`) in `hello.html`** (every line, like any change: UI.md). The
   offline helper (`sw.js`) keeps its saved copy of a file for good, so
   without a new date, browsers keep showing the old model. (The model's
   address gets the same `?v=` as `kits.js`.)
3. Look at it in the real game, near and at playing distance (style
   guide, section 4).

### Models so far

| Model | Script | Replaces | In the game yet? |
|---|---|---|---|
| Garden lantern | `models/lantern.py` | `sunrise.lantern` (code, `actors.js`) | No: the first test of Model Scripts |
| Flowers: daisy, tulip (pink, yellow), lavender, hydrangea | `models/flowers.py` | the flowers made in code (in the grass, and Build's Flowers) | **Yes** (`nature.js`). 56 to 152 triangles each; they nod in the wind |
| Grass tufts (short, tall) and a fern | `models/grass.py` | the grass made in code; the fern is new (`nature.fern`) | **Yes**. 18 and 20 triangles (thousands are drawn); fern 175; the island's colours |
| Pines: tall, full, and a light one for phones | `models/pines.py` | `nature.pine` (the CC0 pine on computers, cones on phones) | **Yes**. Built like the leafy trees: cards with a painted picture of needle sprays (painted by the script), in whorls. About 1,000 triangles; the phone one 390 with a smaller picture. Drawn as solid cut-outs (`feel.pine` in `nature.js`) |
| Mushrooms, fallen log, tree stump, reeds | `models/forest.py` | new: `nature.mushrooms`, `nature.log`, `nature.stump`, `nature.reeds` | **Yes**: in Build → Nature, and on forest floors (reeds by lakes and rivers) in newly worked-out land |
| Fountain | `models/fountain.py` | `kit.fountain` (code, `kits.js`; also the one in the town square) | **Yes** (`kitLook` in `kits.js`; the code one if it can't load). 9,568 triangles (feature budget 3,000 to 10,000); moving water: pools, streams, foam, droplets |

---

## Live Blender

Claude talks to your open Blender through the **MCP for Blender** add-on
(it's already installed in Blender). It can see the scene, add and change
things, run Blender Python, take a picture of the view, and (once you tick
it in the panel) get free CC0 models, textures and skies from Poly Haven.

### Turn it on

1. Open Blender.
2. In the 3D view, press **N** to open the side panel, pick the **MCP for
   Blender** tab and press **Connect to MCP server** (port 9876). It says
   "Connected on port 9876".
3. In Claude Code (this project), the `blender` tools work while that's
   connected. The first time, Claude Code asks whether to use the
   `blender` server from `.mcp.json`: say yes. If the tools aren't there,
   restart Claude Code (or run `/mcp` to check it).
4. Tell Claude "use **Live Blender**" and what to make.

To stop: **Disconnect** in the same panel, or close Blender.

### How it's set up

- **Claude Code (this project):** `.mcp.json` in the project folder starts
  the server with `D:\uv\bin\uvx.exe mcp-for-blender` (its downloads go in
  `D:\uv\cache`). These are this computer's paths: on another computer,
  change them, or run `uvx mcp-for-blender setup` there.
- **Claude Desktop** has the same server
  (`%APPDATA%\Claude\claude_desktop_config.json`), so Live Blender works
  there too.
- **Blender:** its settings and add-ons live in
  `I:\Ryan learning\blender\UserResources` (the `BLENDER_USER_RESOURCES`
  setting). The add-on is `scripts\addons\blender_mcp.py` (MCP for
  Blender 1.8). To update the add-on and server together:
  `uvx mcp-for-blender update`.
- Blender's own official **MCP** add-on (Blender Lab, 1.0.3) is also
  installed. It's a different server; Sunrise uses MCP for Blender.

### Keeping what you made

Live Blender's work lives in Blender until it's saved. For the game,
either export it (**File → Export → glTF 2.0**, `.glb`, Y-up, into
`assets/world/sunrise/`), or ask Claude to write it down as a Model
Script, which is better.

### Careful

- Live Blender can run any Python inside Blender. Save your own `.blend`
  work before you connect.
- Every download source in the add-on starts switched off; each is a
  tick box in the same panel.
  - **Poly Haven** (models, textures, skies) is all CC0 (free, no credit
    needed): fine to tick. Add each thing used to the asset list in
    [WORLD-ASSETS.md](WORLD-ASSETS.md) like any other download.
  - **Poly Pizza:** only models marked CC0 on their own page
    (WORLD-ASSETS.md, section 2).
  - **Sketchfab** and the AI model makers (**Hyper3D**, **Hunyuan3D**,
    **Tripo**) need accounts or keys: only with the product owner's OK
    (licences vary, and some cost money).

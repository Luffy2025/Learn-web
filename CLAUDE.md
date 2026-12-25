# Sunrise

Follow the rules in [docs/RULES.md](docs/RULES.md). Work fast: [docs/WORKING_FAST.md](docs/WORKING_FAST.md)
(set by the product owner: no slow screenshot loops, one test run at the end, ask instead of guessing).
Any 3D work keeps to the performance budgets ([docs/PERFORMANCE.md](docs/PERFORMANCE.md)) and the sizes ([docs/SIZES.md](docs/SIZES.md): everything in proportion to the avatar).

**Check background work every 10 minutes** (set by the product owner, 26 December 2026, after a page test sat stuck
overnight): every subagent, test run or Blender job left running is looked at at least every 10 minutes (its output so
far, or how long it's run against how long it usually takes). One stuck or far past its usual time is stopped and its
cause found, never left waiting. Give long commands a time limit, so a hang ends on its own.

**How work is done** ([docs/PROCESS.md](docs/PROCESS.md), set by the product owner):
PRD → PRD review → tasks → task review → code → test → stage review → result
(PRD: design + industry review; tasks: one review; no review per task;
one code review per stage; the full set of reviews at the end of the PRD:
the review standard for all work, [docs/REVIEWS.md](docs/REVIEWS.md));
big work in stages. Templates: [docs/templates/](docs/templates/). Decisions:
[docs/decisions/](docs/decisions/).

**Sunrise World's layout** ([docs/WORLD-ARCHITECTURE.md](docs/WORLD-ARCHITECTURE.md)):
a core, features that plug in, maps as descriptions; read "Where does it go?"
before adding anything to World. The redesign in progress:
[docs/design/WORLD_REDESIGN_TASKS.md](docs/design/WORLD_REDESIGN_TASKS.md) (its board).

Database updates run by themselves: Supabase's GitHub link runs `supabase/migrations/` on every push to `main`
(since update 59). After writing an update, add it to `supabase/setup.sql` and run `node tools/migrations.mjs`; never ask
the product owner to paste SQL ([docs/SETUP-ONLINE.md](docs/SETUP-ONLINE.md), "Updates by themselves").

Collision (models' shapes, walking's rules, checking a map): [docs/COLLISION.md](docs/COLLISION.md): built into
each model in its Blender script (never guessed from its look), checked for every model at once (`node tools/collide.mjs
--report`) and every map (`npm run walkmap`), seen in Build mode on a selected thing; never spot by spot.

Before changing anything you can see (a screen, a button, a window), read
[docs/UI.md](docs/UI.md). How to test: [docs/TESTING.md](docs/TESTING.md).

Making 3D models with Blender (the two ways, **Model Scripts** and
**Live Blender**): [docs/BLENDER.md](docs/BLENDER.md). How a model must look, cost and get simpler
with distance, and how it's checked in the game before it's done: [docs/ASSET_GUIDELINES.md](docs/ASSET_GUIDELINES.md). People made in
VRoid Studio (VRM files): [docs/VROID.md](docs/VROID.md).

Before any nature, landscape, plant, terrain or outdoor-building work in Sunrise
World, read [docs/SUNRISE_NATURE_ART.md](docs/SUNRISE_NATURE_ART.md) (Painterly
Storybook Nature: set by the product owner; don't change it without asking),
[docs/SUNRISE_NATURE_RENDERING.md](docs/SUNRISE_NATURE_RENDERING.md) (the visual
quality overhaul) and the generation rules for the map you are working on:

- **The Explore world (where Explore takes you):** the product owner's map, [docs/design/EXPLORE_WORLD_PRD.md](docs/design/EXPLORE_WORLD_PRD.md), with My Land's generation rules below (decision [0007](docs/decisions/0007-the-explore-world.md)). [docs/SUNRISE_NATURE_GENERATION.md](docs/SUNRISE_NATURE_GENERATION.md) was the old 1 km big world's.
- **My Land (each person's own island):** [docs/SUNRISE_MY_LAND_GENERATION_RULES.md](docs/SUNRISE_MY_LAND_GENERATION_RULES.md).
  Set by the product owner. Any change to how My Land is generated must follow it.

Don't mix the two sets of rules. The benchmark comes first: nothing spreads to
the whole world until the product owner approves it.

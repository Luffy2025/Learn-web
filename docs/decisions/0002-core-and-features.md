# 0002. World is a core with features plugged in (not ECS)

Status: Accepted

## Context
World's screen is nine scripts sharing about 70 names; `world.js` starts and
stops every feature by name. Game studios and engines solve this with
plug-in features: Unreal Engine 5's Game Features (the core doesn't know they
exist), Bevy's plugins (one per file, the game a list of plugins), and
layers that only depend downward, checked by a tool.

## Decision
- A **core** (`js/world/core/`) owns state, the lifecycle (open, close,
  tick, mode), the map manager, events and the screen's slots.
- Every **feature** is a folder `js/world/features/NAME/` with one shape.
  The core never imports a feature; features never import each other; only
  `js/world/main.js` lists them.
- **Layers** depend downward only, checked by `npm run check`.
- **Events only for broadcast news**; anything in order goes through the
  lifecycle; listeners removed automatically on close.
- **Not ECS**: World's things are mostly still and drawn in batches; ECS is
  for thousands of moving things and would mean a full rewrite. Three.js's
  scene graph stays.

## Consequences
- Easier: adding a feature touches only its folder and one line; features
  can be checked and tested on their own; the tool stops the tangle coming back.
- Harder: a small amount of ceremony (the feature shape, slots, the event list);
  two features that want to share something must move it down to the core
  or a world system.
- The core changes rarely, and only with a new decision record.

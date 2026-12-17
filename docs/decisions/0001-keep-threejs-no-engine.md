# 0001. World keeps Three.js; no game engine

Status: Accepted

## Context
World has grown to about 18 700 lines and needs a better layout
([design/WORLD_REDESIGN_PRD.md](../design/WORLD_REDESIGN_PRD.md)). The
question came up: do we need a game engine (Babylon.js, PlayCanvas, Godot)?

## Decision
No. World keeps Three.js for drawing, and gets its own small core (the main
control: state, lifecycle, maps, events, screen slots;
[WORLD-ARCHITECTURE.md](../WORLD-ARCHITECTURE.md)).

- What's missing is a main control, not an engine. Three.js already draws,
  loads models (glTF from Blender) and runs the frame loop (`onTick`).
- An engine means rewriting about 18 700 lines; only the models carry over.
- World is one screen of a web app (chat, Maker, accounts, Supabase), loaded
  only when it opens. A separate engine build (Godot's web export) would be
  a large extra download, which hurts the phone budget.

## Consequences
- Easier: no rewrite; the Blender pipeline, tests and budgets all stay.
- Harder: things an engine gives for free (a visual level editor, physics,
  an animation editor) we'd build or add as libraries if ever needed.
- Look again if World becomes a separate game, or needs real physics or a
  level editor.

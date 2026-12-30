# 0009. A model's part can be an editable mesh (Model Maker's Edit Mode)

Status: Accepted (the product owner, 21 December 2026; docs/design/CORE_MODEL_EDIT_MODE_PRD.md)

## Context
A Model Maker model was a list of ready-made shapes, each moved, turned and sized whole. The product owner asked for
Blender-style editing (pick points, edges and faces; extrude, loop cut, bevel…), keeping everything Model Maker
already does. Models are saved on the server (`custom_models`, update 32) and shown to visitors (update 33), so the
saved form must stay plain, checked numbers.

## Decision
- A new part kind, `s: "mesh"`: its points (`mv`) and faces (`mf`) as 16-bit whole millimetres and face lists, in
  base64; its smooth angle (`ma`, Blender's "smooth by angle"); everything else a part has stays the same.
- At most 4,000 points and 8,000 triangles across a model's edited parts; faces of 3 to 32 corners; every value
  checked in `cleanModel` on every load (`mesh.js` `decode`), a bad mesh part dropped, never drawn half.
- Any shape becomes a mesh part when you press Edit shape (Tab): the same look, its size folded into its points; its
  textures laid by each face's direction (as Unity's ProBuilder), not stored.
- The editable mesh is plain data (`features/model-maker/mesh.js`: half-edges, as Blender's BMesh), tested in Node;
  Edit Mode's screen is `edit-mode.js`.
- The server's limit on a model's parts: 250,000 bytes (update 36). The model list no longer carries every model's
  parts (`myModels` brings their kind and tags; `modelParts(ids)` loads parts when needed, one request a moment).

## Consequences
- An old page can't read mesh parts (it drops them); a page that can't read parts it opened refuses to save when a
  newer Sunrise exists ("Reload to save"). Tabs left open from before this release have no such guard: they'd drop
  mesh parts if they saved such a model (the version bump makes a reload likely first).
- New tools (Stage 2, 3) keep the saved form as it is. (As built: mostly `mesh.js` and `edit-mode.js`; stage 3 also
  changed `modelmaker.js`: the Smooth angle slider, how faces are drawn, snapping, and the CSS for the phone layout.)
- Placed models still have no collision (as before).

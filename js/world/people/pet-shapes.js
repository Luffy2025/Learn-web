// Sunrise World: the pets' shapes and colours, as plain numbers (no 3D here): pet-model.js builds the cat, dog and
// bunny from them, and the farm's postcards (stage 6a1: the pet painted into each, in Blender) read the same numbers
// (tools/pets-json.mjs writes them for Blender; a Node check keeps the two the same).
//   PET_COLOURS[kind]: [fur, light]; petParts(kind): the parts, each
//   { shape: "ball" | "cone" | "box" | "capsule" | "cylinder", colour: "fur" | "light" | "black" | "pink",
//     at: [x, y, z], size: … (ball: r; cone: r, h, sides; box: w, h, d; capsule: r, length; cylinder: top, bottom, h),
//     scale: [sx, sy, sz], turn: [rx, ry, rz], part: "body" | "leg" | "tail", sides }
// The whole pet is scaled by PET_SCALE.

export const PET_COLOURS = { cat: [0xf08c00, 0xfff4e6], dog: [0xa0632d, 0xf3d9b1], bunny: [0xf8f9fa, 0xffc9de] };
export const PET_FIXED = { black: 0x222222, pink: 0xff8fab };
export const PET_SCALE = 0.9;
export const PET_LEGS = [[-0.1, 0.15], [0.1, 0.15], [-0.1, -0.15], [0.1, -0.15]];
export const PET_TAIL = { at: [0, 0.36, -0.27] };

export function petParts(kind) {
  const parts = [];
  const ball = (r, colour, x, y, z, sx, sy, sz) => parts.push({ shape: "ball", colour, size: { r }, at: [x, y, z], scale: [sx || 1, sy || 1, sz || 1], turn: [0, 0, 0], part: "body" });
  // body and head
  ball(0.2, "fur", 0, 0.3, 0, 1, 0.85, kind === "bunny" ? 1.1 : 1.45);
  ball(0.15, "fur", 0, 0.5, 0.25);
  ball(0.025, "black", -0.06, 0.54, 0.38);
  ball(0.025, "black", 0.06, 0.54, 0.38);
  ball(0.022, "pink", 0, 0.49, 0.4);
  if (kind === "dog") ball(0.08, "light", 0, 0.46, 0.37, 1, 0.8, 1.2); // (a snout)
  // ears
  for (const s of [-1, 1]) {
    if (kind === "cat") parts.push({ shape: "cone", colour: "fur", size: { r: 0.05, h: 0.11, sides: 4 }, at: [s * 0.08, 0.65, 0.23], scale: [1, 1, 1], turn: [0, 0, 0], part: "body" });
    if (kind === "dog") parts.push({ shape: "box", colour: "light", size: { w: 0.06, h: 0.14, d: 0.03 }, at: [s * 0.14, 0.5, 0.24], scale: [1, 1, 1], turn: [0, 0, s * 0.3], part: "body" });
    if (kind === "bunny") {
      parts.push({ shape: "capsule", colour: "fur", size: { r: 0.035, length: 0.18, sides: 8 }, at: [s * 0.06, 0.74, 0.22], scale: [1, 1, 1], turn: [0, 0, s * 0.15], part: "body" });
      parts.push({ shape: "capsule", colour: "pink", size: { r: 0.018, length: 0.13, sides: 6 }, at: [s * 0.06, 0.74, 0.245], scale: [1, 1, 1], turn: [0, 0, s * 0.15], part: "body" });
    }
  }
  // legs (each from its hip at y 0.2, the leg hanging 0.1 below it)
  for (const [x, z] of PET_LEGS) parts.push({ shape: "cylinder", colour: "fur", size: { top: 0.035, bottom: 0.03, h: 0.2, sides: 6 }, at: [x, 0.1, z], scale: [1, 1, 1], turn: [0, 0, 0], part: "leg", hip: [x, 0.2, z] });
  // tail (from its root, tilted back)
  if (kind === "bunny") parts.push({ shape: "ball", colour: "light", size: { r: 0.07 }, at: [0, 0, 0], scale: [1, 1, 1], turn: [0, 0, 0], part: "tail" });
  else parts.push({ shape: "cylinder", colour: "fur", size: { top: 0.025, bottom: 0.035, h: kind === "cat" ? 0.3 : 0.18, sides: 6 }, at: [0, 0.12, 0], scale: [1, 1, 1], turn: [0, 0, 0], part: "tail" });
  return parts;
}
export const petTailTilt = (kind) => (kind === "bunny" ? 0 : -0.5);
export const petColour = (kind, colour) => (colour === "fur" || colour === "light" ? (PET_COLOURS[kind] || [0xf08c00, 0xffffff])[colour === "fur" ? 0 : 1] : PET_FIXED[colour]);

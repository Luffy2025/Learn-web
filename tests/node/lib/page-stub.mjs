// The little a page gives that render/kits.js (and the cottage's textures it reads) touch when a kit is made: a canvas
// that draws nothing. Only for Node's checks (tests/node/lib/world.mjs), so the game's own kit code makes the kits'
// shapes there too; nothing drawn is looked at.
const nothing = () => {};
const ctx = new Proxy({}, {
  get: (t, k) => (k === "createLinearGradient" || k === "createRadialGradient" || k === "createPattern" ? () => ({ addColorStop: nothing }) : k === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : k === "measureText" ? () => ({ width: 1 }) : typeof k === "string" && /^[a-z]/.test(k) ? nothing : undefined),
  set: () => true,
});
const canvas = () => ({ getContext: () => ctx, width: 0, height: 0, style: {} });
if (typeof globalThis.document === "undefined") globalThis.document = { createElement: canvas, createElementNS: canvas };
if (typeof globalThis.window === "undefined") globalThis.window = globalThis;
if (typeof globalThis.self === "undefined") globalThis.self = globalThis;
if (typeof globalThis.localStorage === "undefined") globalThis.localStorage = { getItem: () => null, setItem: nothing };

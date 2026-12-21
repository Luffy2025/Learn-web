// Sunrise World: the 3D view (Three.js), and the Sunrise look
// (docs/WORLD-PLAN.md: phase 0, the art direction)
//
// An ES module: loaded only when World opens (with import()), so nothing
// gets slower for anyone who doesn't use World.
//   const view = await createWorldView(canvas, { quality: "high" })
//   view.scene, view.camera … view.stats() …
// The look: a warm sky that fades to peach at the horizon, a soft
// sunrise-coloured sun with soft shadows, sky-and-ground light, gentle fog,
// low-poly water that moves. Low quality keeps the same look, just cheaper
// (no real shadows, a smaller picture, fewer little things).

import * as THREE from "../../vendor/three/three.module.js";
import { OrbitControls } from "../../vendor/three/OrbitControls.js";
import { EffectComposer } from "../../vendor/three/EffectComposer.js";
import { RenderPass } from "../../vendor/three/RenderPass.js";
import { GTAOPass } from "../../vendor/three/GTAOPass.js";
import { UnrealBloomPass } from "../../vendor/three/UnrealBloomPass.js";
import { OutputPass } from "../../vendor/three/OutputPass.js";
import { RoomEnvironment } from "../../vendor/three/RoomEnvironment.js";
import { paintShader, softHaze, storyGround, softGround, coveGround } from "./paint.js";
import { LEVEL, groundHeight } from "../land/ground.js";

export { THREE };

export const qualities = {
  low: { pixelRatio: 1, shadows: false, shadowSize: 0, waterDetail: 24, extras: 0.4, effects: "none", sheen: false },
  medium: { pixelRatio: 1.5, shadows: true, shadowSize: 1024, waterDetail: 40, extras: 0.7, effects: "half", sheen: true },
  high: { pixelRatio: 1.5, shadows: true, shadowSize: 2048, waterDetail: 64, extras: 1, effects: "full", sheen: true }, // (1.5, not 2: twice the screen's pixels cost four times as much, for little to see (docs/PERFORMANCE.md))
};
// (a device drawing without a graphics card, in software: the effects would make it crawl)
function softwareGraphics(renderer) {
  try {
    const gl = renderer.getContext();
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return /swiftshader|llvmpipe|software|basic render/i.test(String(name));
  } catch (problem) {
    return false;
  }
}
// The picture's finish (computers and tablets): soft shadows where things
// meet (in corners, under trees, where walls meet the ground: "ambient
// occlusion", from the picture's depth, so the scene isn't drawn twice), a
// soft glow round bright things (lamps at night; computers only), and the
// final colour. Tablets: the soft shadows at half size, no glow. Phones and
// software drawing: none (the picture is drawn straight). Forced on or off
// with localStorage "sunrise-world-effects" ("on" / "off"; for tests).
function makeEffects(renderer, scene, camera, q) {
  let level = q.effects || "none";
  const forced = localStorage.getItem("sunrise-world-effects");
  if (forced === "off") level = "none";
  else if (forced === "on") level = level === "none" ? "half" : level;
  else if (softwareGraphics(renderer)) level = "none";
  if (level === "none") return null;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, size.x, size.y, { depthTexture: composer.readBuffer.depthTexture });
  ao.updateGtaoMaterial({ radius: 1.0, distanceExponent: 1.3, thickness: 1.4, scale: 1.35, samples: level === "full" ? 16 : 8 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: level === "full" ? 16 : 8 });
  ao.blendIntensity = 0.9;
  {
    // (the soft shadows at half size, on every device: a quarter of the cost, and they're soft anyway (docs/PERFORMANCE.md))
    const own = ao.setSize.bind(ao);
    ao.setSize = (w, h) => own(Math.ceil(w / 2), Math.ceil(h / 2));
  }
  composer.addPass(ao);
  let bloom = null;
  if (level === "full") {
    bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.12, 0.4, 1.0); // (only what's brighter than white: lamps, glowing things)
    composer.addPass(bloom);
  }
  composer.addPass(new OutputPass());
  return {
    level,
    passes: () => composer.passes.map((p) => p.constructor.name),
    render(dt) {
      // (the soft shadows read the depth of the picture just drawn: the composer swaps its two pictures)
      const depth = composer.readBuffer.depthTexture;
      if (ao.depthTexture !== depth) ao.setGBuffer(depth);
      composer.render(dt);
    },
    setSize(w, h, ratio) {
      composer.setPixelRatio(ratio);
      composer.setSize(w, h);
    },
    dispose() {
      composer.dispose();
      ao.dispose();
      if (bloom) bloom.dispose();
    },
  };
}
// Sunrise's palette for the world (warm, soft, never harsh)
export const palette = {
  skyTop: 0x7cc8f5,
  skyHorizon: 0xffe2c6,
  sun: 0xfff0d6,
  ground: 0xf3d9b1,
  grass: [0x8ed46b, 0x7fca62, 0x9bdc76],
  sand: 0xf4dca6,
  soil: 0xb98a5e,
  water: 0x4fc0e0,
  deepWater: 0x2f93c7,
};

// Island themes (phase 9): the colours of the grass, sand, water and trees
export const themes = {
  meadow: { name: "Meadow", grass: [0x93d873, 0x80cc66, 0xa6e283], sand: 0xf8e2b0, water: 0x56cfe4, crowns: [0x6cc35a, 0x7fd068, 0x5cb455, 0x8fd672], pine: 0x48a872, blossoms: [0xffb7d5, 0xf9a3c6, 0xd6b8f7], blooms: [0xa9c6ff, 0xc3a6f2, 0xffb3d1, 0xfff0f6] },
  autumn: { name: "Autumn", grass: [0xc2b25a, 0xb5a54f, 0xcfbd66], sand: 0xe9cf9a, water: 0x4aa8c9, crowns: [0xe8590c, 0xf08c00, 0xd9480f, 0xfab005], pine: 0x2f7a52 },
  snow: { name: "Snow", grass: [0xf3f6f9, 0xe8eef3, 0xfafcfe], sand: 0xe4e8ee, water: 0x3b8fc1, crowns: [0xdfe9e4, 0xcfe0d8, 0xe8f0ec, 0xd5e6dd], pine: 0x2b6b4f },
  // (the nature preview's look, docs/SUNRISE_NATURE_ART.md: natural forest and
  // olive greens, not lime; a strong warm sun and a weak sky light, so there
  // are real sunlit and shaded sides; the painted sky's clouds, no round puffs)
  storybook: { name: "Storybook", grass: [0x7aa652, 0x668f45, 0x92b860], sand: 0xe2cfa3, water: 0x4aa9c2, crowns: [0x5f9946, 0x6fa651, 0x4e8540, 0x86b35a], pine: 0x3d7452, blossoms: [0xf4a6c0, 0xffd1dc, 0xc9b3ec], blooms: [0xb8c9ff, 0xc9b1f0, 0xffc2d4, 0xfffaf0, 0xffe08a], tufts: [0x6f9b48, 0x79a650, 0x668e42, 0x84ab56], light: { hemi: 0.45, sun: 1.5, exposure: 0.92 }, puffs: false },
  // (My Land's colour and light presets, docs/design/MY_LAND_PART2_PRD.md: the
  // brief's muted palette (meadow #899B64, sunlit #A8B77C, shaded #65764D, olive
  // foliage #788451, forest #3D6045, stone #A8A294, path stone #C6B9A3, dusty pink
  // #D4A1A5, lavender #A39AC1, pond #648E91, soft yellow #E3D9AC), each under its
  // own light. natural: the colours as given (no extra saturation); story: the
  // soft storybook ground shading; light: the sun and sky, tone mapping, exposure)
  preset_a: {
    name: "A. Soft natural daylight",
    grass: [0x899b64, 0x8f9f6a, 0xa8b77c], sand: 0xdccdae, water: 0x648e91,
    crowns: [0x788451, 0x6f864e, 0x84935c, 0x617a4a], pine: 0x68845c, blossomShare: 0,
    blossoms: [0xf4cfd1, 0xf9e2df, 0xd0c8e6], blooms: [0xd4a1a5, 0xa39ac1, 0xeee4d2, 0xe3d9ac],
    tufts: [0x8a9b62, 0x96a76d, 0x7c8d58, 0x9daf8a],
    ground: { path: 0xc6b9a3, stone: 0xa8a294, soil: 0x7d6249, pavers: [0xd2c6b0, 0xc6b9a3, 0xbcb2a2, 0xdbd1be, 0xb6ac9a, 0xcdb894], joint: 0x9a8f7c },
    light: { hemi: 0.62, sun: 1.2, exposure: 1.0, tone: "Neutral", sunColour: 0xfff1df, skyColour: 0xdce6ee, top: 0x7ea7d1, horizon: 0xe8ebe5 },
    house: { roof_tiles: [0.62, 0.98, 1.3], roof_ridge: 0xa8634c, frame_white: 0xeee4d2, bloom_pink: 0xd4a1a5, bloom_yellow: 0xe3d9ac, bloom_lilac: 0xa39ac1, pot_clay: 0xb67d61 },
    puffs: false, natural: true,
  },
  preset_b: {
    name: "B. Warm storybook sunlight",
    grass: [0x8e9c61, 0x93a265, 0xb0b978], sand: 0xe3d2ac, water: 0x648e91,
    crowns: [0x7d8752, 0x738a50, 0x8c985e, 0x637b49], pine: 0x6b875e, blossomShare: 0,
    blossoms: [0xf6d2d3, 0xfae4e0, 0xd3cbe8], blooms: [0xd4a1a5, 0xa39ac1, 0xeee4d2, 0xe3d9ac, 0xc5a16b],
    tufts: [0x8f9d61, 0x9aa96a, 0x82905a, 0xa3ae7c],
    ground: { path: 0xcbbca2, stone: 0xaca393, soil: 0x80634a, pavers: [0xd6c7aa, 0xcbbca2, 0xc0b4a0, 0xe0d3b9, 0xb9ad97, 0xd0b98f], joint: 0x9b8e78 },
    light: { hemi: 0.5, sun: 1.5, exposure: 0.98, tone: "Neutral", sunColour: 0xffe0b8, skyColour: 0xe2e6e2, top: 0x76a2d6, horizon: 0xeae8de },
    house: { roof_tiles: [0.62, 0.98, 1.3], roof_ridge: 0xa8634c, frame_white: 0xeee4d2, bloom_pink: 0xd4a1a5, bloom_yellow: 0xe3d9ac, bloom_lilac: 0xa39ac1, pot_clay: 0xb67d61 },
    puffs: false, natural: true, story: true,
  },
  preset_c: {
    name: "C. Muted painterly afternoon",
    grass: [0x8a9a66, 0x8e9d6b, 0xa8b37e], sand: 0xddcfb0, water: 0x5f8a8b,
    crowns: [0x7c8a5c, 0x8f9d72, 0x6a7b54, 0x9daf8a], pine: 0x6c8562, blossomShare: 0,
    blossoms: [0xefcdce, 0xf6e0dc, 0xccc5e2], blooms: [0xd4a1a5, 0xa39ac1, 0xe9dfcd, 0xdcd3a8],
    tufts: [0x87956a, 0x919f72, 0x7a8862, 0x9daf8a],
    ground: { path: 0xc4b8a2, stone: 0xa49f93, soil: 0x7a624c, pavers: [0xcdc2ac, 0xc4b8a2, 0xb9b0a0, 0xd6ccb9, 0xb2a998, 0xc8b48e], joint: 0x978d7b },
    light: { hemi: 0.56, sun: 1.25, exposure: 1.02, tone: "AgX", sunColour: 0xffd8a6, skyColour: 0xdfe0d8, top: 0x86a8cc, horizon: 0xe6e2d6, sunAt: [-22, 13, 12] },
    house: { roof_tiles: [0.62, 0.98, 1.3], roof_ridge: 0xa8634c, frame_white: 0xeee4d2, bloom_pink: 0xd4a1a5, bloom_yellow: 0xe3d9ac, bloom_lilac: 0xa39ac1, pot_clay: 0xb67d61 },
    puffs: false, natural: true, story: true,
  },
  tropical: { name: "Tropical", grass: [0x7ed957, 0x6fcf4b, 0x8fe063], sand: 0xffe8a3, water: 0x38d9c9, crowns: [0x40c057, 0x2f9e44, 0x51cf66, 0x37b24d], pine: 0x2b8a3e, blossoms: [0xff8fab, 0xffc078], blooms: [0xff6b9a, 0xffd43b, 0xff922b] },
};
// (Lantern Cove's ground, its brief's section 02 (docs/design/lantern-cove/section-02/brief.md): look B's light, fog and water,
// its own grass: an olive lawn (#919F60) with cooler sage patches (#879C70) and lighter tips (#ADBA72), a deeper
// green at the woods' edges (#738657), drier grass by the sand (#B9B67D), warm earth in little bites at the lawn's
// edges (#B49A75); low-contrast brush marks, no dark specks. Only on Lantern Cove, for the product owner's review)
themes.lantern = Object.assign({}, themes.preset_b, {
  name: "Lantern Cove",
  grass: [0x919f60, 0x879c70, 0xadba72],
  sand: 0xe8c99d, // (section 03: pale biscuit)
  crowns: [0x8a9c58, 0x95a660, 0x82954f, 0x9cab64], // (section 04: its trees' greens, brighter (the plan's full sunny crowns), related to each other; the shade under them forest green)
  pine: 0x506747,
  tufts: [0xa3b06a, 0xadba72, 0x9cab6a, 0xa8b47a], // (light tips: small tufts seen from above read as soft light marks, not dark specks)
  cove: { woods: 0x738657, dry: 0xb9b67d, earth: 0xb49a75 },
  ground: Object.assign({}, themes.preset_b.ground, { soil: 0xc9ae88 }), // (section 13: its earth walks pale biscuit (13A, 13B), not look B's dark soil)
  // (section 14: one morning light (docs/design/lantern-cove/section-14/): the sun a little south of east, 105° clockwise
  // from north and 24° up (a 1 m post's shadow 2.25 m long, falling west-north-west); light honey sunlight, the shade
  // softened by a pale blue sky above and the grass's green from below; a blue-grey haze far off, not milky. The low sun
  // lights flat ground less than look B's high one: a little more of it, the colours kept)
  light: Object.assign({}, themes.preset_b.light, { sun: 2.1, hemi: 0.56, sunColour: 0xffe6bc, skyColour: 0xd9e4ee, groundColour: 0x9ba56f, top: 0x7ea7d4, horizon: 0xd5dde1, sunAt: [24.2, 11.1, 6.5], glint: 0.2, hazeLift: true }),
});
// "Follow the seasons" (the southern half of the world, like Sydney: summer at Christmas)
export function seasonTheme(date) {
  const m = (date || new Date()).getMonth();
  return m >= 2 && m <= 4 ? "autumn" : m >= 5 && m <= 7 ? "snow" : m === 11 || m <= 1 ? "tropical" : "meadow";
}
// Times of day: the sky, the light, the fog
export const times = {
  day: { name: "Day", top: 0x4f97ec, horizon: 0xeef0ea, sky: 0xe2f0ff, hemi: 1.8, sun: 0xffeccc, sunPower: 2.2, sunAt: [-14, 22, 10], exposure: 1.08, stars: false, clouds: [0xffffff, 0xc4c2ec], glow: 0xfff4d8 }, // (a clear blue, big white clouds with lavender shade: like a painted game sky)
  sunset: { name: "Sunset", top: 0x6c7ee1, horizon: 0xffb38a, sky: 0xffd8c2, hemi: 1.1, sun: 0xff9f6b, sunPower: 1.9, sunAt: [-24, 7, 8], exposure: 1.0, stars: false, clouds: [0xffd6bc, 0xa996c8], glow: 0xffa070 },
  night: { name: "Night", top: 0x0b1d3a, horizon: 0x2b3a67, sky: 0x6f84c7, hemi: 0.55, sun: 0xb8c7ff, sunPower: 0.45, sunAt: [12, 20, -10], exposure: 1.15, stars: true, clouds: [0x4b5784, 0x26304f], glow: 0x1c2440 },
};
// "The real time": what it looks like outside right now
export function timeNow(date) {
  const h = (date || new Date()).getHours();
  return h >= 7 && h < 17 ? "day" : (h >= 17 && h < 19) || (h >= 5 && h < 7) ? "sunset" : "night";
}

export async function createWorldView(canvas, options) {
  const q = qualities[(options && options.quality) || "high"] || qualities.high;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = q.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const indoor = Boolean(options && options.indoor); // (inside your home: no sky, no sea, a warm room)
  softHaze(); // (the fog starts softly close by: before anything is drawn)
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(palette.skyHorizon, 40, 95); // (kept: inside your home, scene.fog is taken away)
  scene.fog = fog;
  // (the clouds: fewer layers on phones; none where the picture is drawn without a graphics card,
  // too slow, unless localStorage "sunrise-world-clouds" is "on": for pictures of it)
  const noClouds = softwareGraphics(renderer) && localStorage.getItem("sunrise-world-clouds") !== "on";
  const sky = makeSky(noClouds ? 0 : q.effects === "none" ? 3 : 5);
  const stars = makeStars();
  if (indoor) {
    scene.background = new THREE.Color(0x3d2f2b);
    scene.fog = null;
  } else {
    scene.add(sky);
    scene.add(stars);
  }

  // Light: the sky and the ground, and a warm low sun
  const hemi = new THREE.HemisphereLight(0xd6ecff, palette.ground, 1.6);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(palette.sun, 2.4);
  sun.position.set(-14, 22, 10);
  scene.add(sun.target);
  if (q.shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    const s = sun.shadow.camera;
    s.left = -18;
    s.right = 18;
    s.top = 18;
    s.bottom = -18;
    s.near = 1;
    s.far = 70;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    sun.shadow.radius = 4;
  }
  scene.add(sun);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 700);
  camera.position.set(18, 16, 22);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.44; // (never under the ground)
  controls.minDistance = 6;
  controls.maxDistance = 60;
  // (phones: the camera listens to the whole page while a finger turns it, so the
  // finger on the move stick, or a tap on Jump, was read as turning the camera too
  // and the view jumped between the two fingers. Only fingers that started on the
  // picture count. Set before any finger is down: the camera adds these on touch)
  const inner = /** @type {any} */ (controls); // (the camera's own insides: these aren't in its public list)
  const ownMove = inner._onPointerMove;
  const ownUp = inner._onPointerUp;
  inner._onPointerMove = (e) => inner._pointers.includes(e.pointerId) && ownMove(e);
  inner._onPointerUp = (e) => inner._pointers.includes(e.pointerId) && ownUp(e);

  // (options.waterSize: the sea's sheet, metres across (160); a bigger island a bigger one, so its far coast has sea too)
  const waterSize = (options && options.waterSize) || 160;
  const water = makeWater(Math.round((q.waterDetail * Math.sqrt(waterSize / 160)) / 2) * 2, waterSize);
  const weather = makeWeather(q);
  if (!indoor) {
    scene.add(water.mesh);
    scene.add(weather.group);
  } else {
    // (a warm, cosy room light)
    hemi.color.setHex(0xfff1e0);
    hemi.groundColor.setHex(0x8d6748);
    hemi.intensity = 1.7;
    sun.color.setHex(0xffe8cc);
    sun.intensity = 1.6;
    if (q.shadows) {
      const s = sun.shadow.camera;
      s.left = s.bottom = -10;
      s.right = s.top = 10;
    }
  }

  // (soft lighting from all round, like a bright room: shiny things, gold and metal look it; not on phones)
  let pmrem = null;
  if (q.sheen) {
    pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.12; // (a touch: more and the whole picture goes pale)
  }
  let effects = makeEffects(renderer, scene, camera, q);
  renderer.info.autoReset = false; // (counted for the whole picture, effects and all: reset each picture)
  const resize = function () {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (effects) effects.setSize(w, h, renderer.getPixelRatio());
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

  // Frames per second, measured (for the performance budget)
  let frames = 0;
  let since = performance.now();
  let fps = 0;
  let lighter = 0; // (how many steps lighter it's gone, to stay smooth)
  let running = true;
  let paused = false; // (something covers the island, like Model Maker: no need to draw it)
  const clock = new THREE.Clock();
  // (the sun and its shadows come with you: a big island, still sharp shadows where you are)
  let sunAt = [-14, 22, 10];
  // (Lantern Cove (its section 14): the haze's start and end, pushed out as the camera rises over 30 m, so a whole-island
  // view from high up isn't under a blanket of it; where you play (the camera under 30 m), as set)
  let hazeFrom = null;
  const follow = function () {
    const t = controls.target;
    if (hazeFrom && scene.fog instanceof THREE.Fog) {
      const lift = Math.max(0, camera.position.y - 30) * 1.6;
      scene.fog.near = hazeFrom[0] + lift;
      scene.fog.far = hazeFrom[1] + lift;
    }
    sun.position.set(t.x + sunAt[0], sunAt[1], t.z + sunAt[2]);
    sun.target.position.set(t.x, 0, t.z);
    water.mesh.position.x = Math.round(t.x / 4) * 4;
    water.mesh.position.z = Math.round(t.z / 4) * 4;
    // (the sky and the stars round the camera: never an edge to see, even from high up)
    sky.position.copy(camera.position);
    stars.position.set(camera.position.x, 0, camera.position.z);
  };
  // (a device that can't keep up: a slightly smaller picture, until it can)
  let slow = 0;
  let ratio = renderer.getPixelRatio();
  // (the frame-time budget (docs/PERFORMANCE.md): 60 frames a second on computers and tablets, 30 on phones (Low);
  // under it for 3 seconds: a step lighter)
  const target = q.effects === "none" && q.pixelRatio === 1 ? 28 : 50;
  // (how long frames take: the worst in the last second, and hitches (a frame over 50 ms) since the start;
  // the slowest job in the last second (view.job: what took the time))
  let last = performance.now();
  let worst = 0;
  let worstShown = 0;
  let hitches = 0;
  let job = null;
  let jobShown = null;
  // (follow first: the water sheet moves with you before its waves are worked out where it now is)
  const tickers = [follow, water.tick, (t, dt) => weather.tick(t, dt, controls.target)];
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (document.hidden || paused) {
      last = performance.now();
      return; // (a hidden tab, or covered: nothing to draw)
    }
    const started = performance.now();
    const gap = started - last;
    last = started;
    if (gap > worst) worst = gap;
    if (gap > 50) hitches++;
    const dt = Math.min(clock.getDelta(), 0.1); // (seconds since the last picture)
    const t = clock.elapsedTime;
    for (const tick of tickers) tick(t, dt);
    controls.update();
    wind.value = t; // (grass and leaves sway)
    sky.material.uniforms.time.value = t; // (the clouds drift)
    renderer.info.reset();
    if (effects) effects.render(dt);
    else renderer.render(scene, camera);
    frames++;
    const now = performance.now();
    if (now - since >= 1000) {
      fps = Math.round((frames * 1000) / (now - since));
      frames = 0;
      since = now;
      worstShown = Math.round(worst);
      worst = 0;
      jobShown = job;
      job = null;
      slow = fps < target ? slow + 1 : 0;
      // (too slow for 3 seconds: one step lighter, the costly things first: the
      // soft-shadow and glow effects, then fewer pixels (down to 80%), then the
      // sun's shadows. It keeps the look, and keeps you moving smoothly)
      if (slow >= 3 && localStorage.getItem("sunrise-world-steady") !== "on") { // (steady: for screenshots and tests, never lighter)
        slow = 0;
        if (effects) {
          effects.dispose();
          effects = null;
        } else if (ratio > 0.8) {
          ratio = Math.max(0.8, ratio - 0.25);
          renderer.setPixelRatio(ratio);
          resize();
        } else if (sun.castShadow) sun.castShadow = false;
        lighter++;
      }
    }
  }
  requestAnimationFrame(frame);

  const view = {
    THREE,
    renderer,
    scene,
    camera,
    controls,
    sun,
    quality: q,
    onTick: (fn) => tickers.push(fn),
    pause: (on) => (paused = Boolean(on)),
    // Phase 9: the island's look: { theme, time, weather, size }
    setLook(look) {
      const l = look || {};
      if (indoor) {
        storyGround.value = 0; // (the ground's shading switches are shared: back to normal indoors)
        softGround.value = 0;
        coveGround.value = 0;
        sunAt = [4, 12, 8];
        view.look = { theme: "home", time: l.time || "day", weather: "sunny" };
        return;
      }
      const time = times[l.time] || times.day;
      const u = sky.material.uniforms;
      u.top.value.setHex(time.top);
      u.horizon.value.setHex(time.horizon);
      u.cloudLit.value.setHex(time.clouds[0]);
      u.cloudShade.value.setHex(time.clouds[1]);
      u.glow.value.setHex(time.glow);
      u.sunDir.value.set(time.sunAt[0], time.sunAt[1], time.sunAt[2]).normalize();
      u.cover.value = 0.5; // (plenty of soft white cloud)
      scene.fog.color.setHex(time.horizon);
      hemi.color.setHex(time.sky);
      hemi.groundColor.setHex(palette.ground);
      hemi.intensity = time.hemi * (scene.environment ? 0.92 : 1); // (the soft room light adds a little)
      sun.color.setHex(time.sun);
      sun.intensity = time.sunPower;
      sunAt = time.sunAt;
      renderer.toneMappingExposure = time.exposure;
      stars.visible = time.stars;
      const theme = themes[l.theme] || themes.meadow;
      water.mesh.material.color.setHex(theme.water);
      storyGround.value = l.theme === "storybook" ? 1 : 0; // (the storybook ground: only in the Nature preview, for now)
      // (the storybook water: less glossy, little of the white room light in it (it
      // made the water milky); the shader's own soft sky reflection instead)
      water.mesh.material.roughness = l.theme === "storybook" ? 0.6 : theme.cove ? (theme.light && theme.light.glint) || 0.42 : 0.3; // (Lantern Cove: its own (section 14: its low morning sun ahead of you, a narrow trail, not a broad milky patch))
      water.mesh.material.envMapIntensity = l.theme === "storybook" ? 0.15 : theme.cove ? 0.25 : 1; // (Lantern Cove: a narrow, broken sun glint, no glassy mirror)
      water.cove(Boolean(theme.cove));
      water.sky(time.horizon, time.top);
      weather.set(l.weather || "sunny", time.stars, theme.puffs === false);
      if (theme.light) {
        hemi.intensity *= theme.light.hemi;
        sun.intensity *= theme.light.sun;
        renderer.toneMappingExposure *= theme.light.exposure;
      }
      // (a preset's own light: its tone mapping always; its sun, sky and haze colours by day)
      const L = theme.light || {};
      // (by day only: sunset and night keep their own colours, made for ACES)
      renderer.toneMapping = time !== times.day ? THREE.ACESFilmicToneMapping : L.tone === "AgX" ? THREE.AgXToneMapping : L.tone === "Neutral" ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping;
      if (time === times.day) {
        if (L.sunColour) sun.color.setHex(L.sunColour);
        if (L.skyColour) hemi.color.setHex(L.skyColour);
        if (L.groundColour) hemi.groundColor.setHex(L.groundColour); // (the light from below: Lantern Cove's grass)
        if (L.top) u.top.value.setHex(L.top);
        if (L.horizon) {
          u.horizon.value.setHex(L.horizon);
          scene.fog.color.setHex(L.horizon);
          water.sky(L.horizon, L.top || time.top);
        }
        if (L.sunAt) {
          sunAt = L.sunAt;
          u.sunDir.value.set(L.sunAt[0], L.sunAt[1], L.sunAt[2]).normalize();
        }
      }
      if (theme.story) storyGround.value = 1;
      softGround.value = theme.natural ? 1 : 0; // (a preset: the grass picture's contrast gentler)
      coveGround.value = theme.cove ? 1 : 0; // (Lantern Cove's own grass)
      // (cloudy, rain, snow: a greyer, dimmer day)
      if (weather.grey) {
        hemi.intensity *= 0.8;
        sun.intensity *= 0.55;
        sky.material.uniforms.top.value.lerp(new THREE.Color(0x9aa8b5), 0.6);
        sky.material.uniforms.horizon.value.lerp(new THREE.Color(0xc9cfd6), 0.5);
        scene.fog.color.copy(sky.material.uniforms.horizon.value);
        u.cover.value = 0.78; // (a sky full of grey cloud)
        u.cloudLit.value.lerp(new THREE.Color(0xdde1e6), 0.7);
        u.cloudShade.value.lerp(new THREE.Color(0x98a1ad), 0.7);
        u.glow.value.multiplyScalar(0.2);
      }
      if (l.size) {
        fog.far = Math.max(95, l.size * 1.9);
        fog.near = Math.max(40, l.size * 0.8);
        camera.far = Math.max(700, l.size * 5);
        camera.updateProjectionMatrix();
      }
      // (the big world: the fog starts past the land near you and ends at the far-off land's edge)
      if (l.fog) {
        fog.near = l.fog[0];
        fog.far = l.fog[1];
        camera.far = Math.max(camera.far, l.fog[1] + 60);
        camera.updateProjectionMatrix();
      }
      hazeFrom = theme.light && theme.light.hazeLift ? [fog.near, fog.far] : null;
      view.look = { theme: l.theme || "meadow", time: l.time || "day", weather: l.weather || "sunny" };
    },
    waterDepth: (heights, x, z, size, per) => water.depth(heights, x, z, size, per), // (the view: the ground under the water near you)
    waterWade: (x, z) => water.wade(x, z), // (walking: rings round you in the water)
    waterCalm: (x, z, r) => water.calm(x, z, r), // (Lantern Cove: its harbour's calm water)
    waterPond: (x, z, rx, rz, sx, sz) => water.pond(x, z, rx, rz, sx, sz), // (Lantern Cove: its still pond, Lily Falls)
    // (a big job just done (its name, how long, ms): the slowest in each second is shown with the speed)
    job(name, ms) {
      if (!job || ms > job.ms) job = { name, ms: Math.round(ms) };
    },
    stats: () => ({ lighter, fps, worst: worstShown, hitches, job: jobShown, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    stop() {
      running = false;
      controls.dispose();
      if (effects) effects.dispose();
      if (pmrem) pmrem.dispose();
      renderer.dispose();
    },
    effects: () => (effects ? { level: effects.level, passes: effects.passes() } : null),
    pixelRatio: () => ratio,
    weather,
    stars,
  };
  return view;
}

// Stars (at night)
function makeStars() {
  const n = 500;
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const up = 0.15 + Math.random() * 0.85;
    const r = 140;
    p[i * 3] = Math.cos(a) * Math.sqrt(1 - up * up) * r;
    p[i * 3 + 1] = up * r;
    p[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - up * up) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const points = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: true, fog: false, depthWrite: false }));
  points.visible = false;
  return points;
}
// Weather: rain or snow falling round you, clouds drifting over
function makeWeather(q) {
  const group = new THREE.Group();
  const n = q.shadows ? 900 : 400;
  const box = { w: 28, h: 14 };
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p[i * 3] = (Math.random() - 0.5) * box.w;
    p[i * 3 + 1] = Math.random() * box.h;
    p[i * 3 + 2] = (Math.random() - 0.5) * box.w;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false });
  const drops = new THREE.Points(g, material);
  drops.frustumCulled = false;
  drops.visible = false;
  group.add(drops);
  const clouds = new THREE.Group();
  const puff = new THREE.IcosahedronGeometry(1, 1);
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
  for (let c = 0; c < 8; c++) {
    const cloud = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(puff, white);
      m.position.set(k * 1.6 - 3.2, Math.sin(k) * 0.4, (k % 2) * 0.8);
      m.scale.setScalar(1.6 + (k % 3) * 0.5);
      cloud.add(m);
    }
    cloud.position.set((c % 4) * 22 - 33, 20 + (c % 3) * 2, Math.floor(c / 4) * 30 - 15);
    clouds.add(cloud);
  }
  clouds.visible = false;
  group.add(clouds);
  // (a sunny day: a few big soft clouds out over the sea, slowly going round)
  const fair = new THREE.Group();
  const soft = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const round = new THREE.IcosahedronGeometry(1, 2);
  for (let c = 0; c < 9; c++) {
    const cloud = new THREE.Group();
    for (let k = 0; k < 6; k++) {
      const m = new THREE.Mesh(round, soft);
      m.position.set(k * 1.7 - 4.2, k % 2 ? 0.9 : 0, (k % 3) * 0.7 - 0.7);
      m.scale.setScalar(k % 2 ? 2.2 : 1.6);
      cloud.add(m);
    }
    const a = (c / 9) * Math.PI * 2;
    cloud.position.set(Math.sin(a) * 72, 9 + (c % 3) * 3, Math.cos(a) * 72);
    cloud.rotation.y = a;
    fair.add(cloud);
  }
  group.add(fair);
  let kind = "sunny";
  const w = {
    group,
    grey: false,
    kind: () => kind,
    set(how, night, noPuffs) {
      kind = how;
      drops.visible = how === "rainy" || how === "snowy";
      clouds.visible = how !== "sunny" && !noPuffs;
      fair.visible = how === "sunny" && !night && !noPuffs;
      w.grey = how !== "sunny";
      material.size = how === "snowy" ? 0.16 : 0.07;
      material.color.setHex(how === "snowy" ? 0xffffff : 0xa5c8e8);
      white.color.setHex(night ? 0x56607a : how === "sunny" ? 0xffffff : 0xdde3ea);
    },
    tick(t, dt, target) {
      fair.rotation.y += dt * 0.006;
      if (clouds.visible) for (const c of clouds.children) {
        c.position.x += dt * 0.8;
        if (c.position.x > 50) c.position.x = -50;
      }
      if (!drops.visible) return;
      drops.position.set(target.x, 0, target.z);
      const fall = kind === "snowy" ? 1.2 : 9;
      for (let i = 0; i < n; i++) {
        p[i * 3 + 1] -= fall * dt;
        if (kind === "snowy") p[i * 3] += Math.sin(t + i) * dt * 0.3;
        if (p[i * 3 + 1] < 0) p[i * 3 + 1] += box.h;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
  return w;
}

// The sky: a big dome, blue at the top, peach at the horizon, a warm glow
// round the sun, and soft painted clouds drifting (worked out on the graphics
// card; fewer layers of cloud on phones)
function makeSky(steps) {
  const geometry = new THREE.SphereGeometry(150, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color(palette.skyTop) },
      horizon: { value: new THREE.Color(palette.skyHorizon) },
      cloudLit: { value: new THREE.Color(0xffffff) },
      cloudShade: { value: new THREE.Color(0xd4d2ee) },
      glow: { value: new THREE.Color(0xfff0c8) },
      sunDir: { value: new THREE.Vector3(-0.5, 0.75, 0.4).normalize() },
      cover: { value: 0.42 },
      time: { value: 0 },
    },
    vertexShader: "varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 cloudLit; uniform vec3 cloudShade; uniform vec3 glow; uniform vec3 sunDir; uniform float cover; uniform float time;
varying vec3 p;
float skyHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float skyNoise(vec2 q) { vec2 i = floor(q); vec2 f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x), mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float skyClouds(vec2 q) { float s = 0.0; float a = 0.5; for (int i = 0; i < ${Math.max(steps, 1)}; i++) { s += a * skyNoise(q); q = q * 2.07 + vec2(1.7, 9.2); a *= 0.5; } return s; }
void main() {
  vec3 d = normalize(p);
  float h = clamp(d.y * 1.6 + 0.05, 0.0, 1.0);
  vec3 col = mix(horizon, top, pow(h, 0.8));
  float s = max(dot(d, sunDir), 0.0);
  col += glow * (pow(s, 5.0) * 0.22 + pow(s, 60.0) * 0.45);
  if (${steps} > 0 && d.y > 0.0) {
    vec2 uv = d.xz / (d.y + 0.14) * 1.25 + vec2(time * 0.006, time * 0.002);
    float n = skyClouds(uv);
    float c = smoothstep(1.0 - cover, 1.18 - cover, n) * smoothstep(0.0, 0.22, d.y);
    // (thicker, lit tops; soft lavender undersides; brushy where they thin out)
    float lit = smoothstep(0.3, 0.9, skyClouds(uv * 1.9 + vec2(3.1, 7.7)) * 0.45 + (n - (1.0 - cover)) * 1.6 + s * 0.25);
    col = mix(col, mix(cloudShade, cloudLit, lit), c * 0.9);
  }
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  return new THREE.Mesh(geometry, material);
}

// Low-poly water that gently moves (the shape changes a little each frame)
function makeWater(detail, size = 160) {
  const geometry = new THREE.PlaneGeometry(size, size, detail, detail).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: palette.water, roughness: 0.3, metalness: 0.02, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.05;
  mesh.receiveShadow = true;
  // (how deep it is near you: a little map of the ground under the water, set
  // by the view. See-through and turquoise in the shallows, deeper blue in the
  // middle, soft foam along the shore, gentle moving ripples of light)
  const N = 256; // (two samples a tile over 128 tiles: the shore's soft edge follows the land, not tile corners)
  const depthData = new Uint8Array(N * N * 4).fill(255);
  const depthMap = new THREE.DataTexture(depthData, N, N);
  depthMap.magFilter = depthMap.minFilter = THREE.LinearFilter;
  depthMap.needsUpdate = true;
  const waterUniforms = { uDepth: { value: depthMap }, uDepthAt: { value: new THREE.Vector4(0, 0, 1, 0) }, uWaterTime: { value: 0 }, uSkyLow: { value: new THREE.Color(0xeef0ea) }, uSkyHigh: { value: new THREE.Color(0x4f97ec) }, uWader: { value: new THREE.Vector3(0, 0, 0) }, uCoveSea: { value: 0 }, uCalm: { value: new THREE.Vector3(0, 0, 0) }, uPond: { value: new THREE.Vector4(0, 0, 0, 0) }, uSplash: { value: new THREE.Vector3(0, 0, 0) } };
  patch(material, "water-depth", function (shader) {
    Object.assign(shader.uniforms, waterUniforms);
    shader.vertexShader =
      "varying vec3 vWaterAt;\nuniform float uWaterTime;\nuniform float uCoveSea;\nuniform vec3 uCalm;\nuniform vec4 uPond;\n" +
      "float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
      "float sNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  if (uCoveSea > 0.5) {
    // (Lantern Cove (its brief's section 03): each small wave washes 20 to 45 cm up a beach's gentle sand and back,
    // about every 4 to 7 seconds, its timing changing along the shore; the harbour calmer, half the height)
    vec3 w = (modelMatrix * vec4(position, 1.0)).xyz;
    float calm = uCalm.z > 0.0 ? 1.0 - 0.5 * (1.0 - smoothstep(uCalm.z * 0.6, uCalm.z, distance(w.xz, uCalm.xy))) : 1.0;
    float when = sNoise(w.xz * 0.025) * 6.2832;
    float swash = sin(uWaterTime * 1.14 + when) * 0.65 + sin(uWaterTime * 0.86 + when * 1.7 + 1.3) * 0.35;
    // (Lantern Cove's pond (section 08): still water, no washing edge; its gentle swell kept, so its lily pads rest on it)
    float still = uPond.z > 0.0 ? 1.0 - smoothstep(1.2, 1.7, length((w.xz - uPond.xy) / uPond.zw)) : 0.0;
    transformed.y = transformed.y * mix(calm, 1.0, still) + swash * 0.045 * calm * (1.0 - still); // (the shore's last metre under water falls about 1 in 4.5: ±4.5 cm is about 20 cm each way)
  }`,
      ).replace("#include <project_vertex>", "#include <project_vertex>\n  vWaterAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader =
      "varying vec3 vWaterAt;\nuniform sampler2D uDepth;\nuniform vec4 uDepthAt;\nuniform float uWaterTime;\nuniform vec3 uSkyLow;\nuniform vec3 uSkyHigh;\nuniform vec3 uWader;\nuniform float uCoveSea;\nuniform vec3 uCalm;\nuniform vec4 uPond;\nuniform vec3 uSplash;\n" +
      "float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
      "float wNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        [
          "#include <color_fragment>",
          "  vec2 dUv = (vWaterAt.xz - uDepthAt.xy) / uDepthAt.z;",
          "  float deep = 1.0;",
          "  float exact = 1.0;",
          "  float groundY = -2.0;", // (the ground's own height there (Lantern Cove's shore: where the water's edge is as it washes up and back))
          // (a few samples round the spot, averaged: the shore's soft edge a smooth line, not the ground's metre triangles)
          "  if (uDepthAt.w > 0.5 && dUv.x > 0.0 && dUv.y > 0.0 && dUv.x < 1.0 && dUv.y < 1.0) {",
          "    exact = texture2D(uDepth, dUv).r;",
          "    groundY = texture2D(uDepth, dUv).g * 1.2 - 0.6;",
          "    float o = 1.2 / uDepthAt.z;",
          "    deep = texture2D(uDepth, dUv).r * 0.4 + (texture2D(uDepth, dUv + vec2(o, 0.0)).r + texture2D(uDepth, dUv - vec2(o, 0.0)).r + texture2D(uDepth, dUv + vec2(0.0, o)).r + texture2D(uDepth, dUv - vec2(0.0, o)).r) * 0.15;",
          "  }",
          "  float ripple = wNoise(vWaterAt.xz * 0.55 + vec2(uWaterTime * 0.16, uWaterTime * 0.11)) * 0.6 + wNoise(vWaterAt.xz * 1.6 - vec2(uWaterTime * 0.21, -uWaterTime * 0.14)) * 0.4;",
          "  vec3 shallow = mix(diffuseColor.rgb, vec3(0.42, 0.85, 0.76), 0.4);",
          "  diffuseColor.rgb = mix(shallow, diffuseColor.rgb * 0.62, smoothstep(0.05, 0.5, deep));",
          "  diffuseColor.rgb += vec3(0.07) * smoothstep(0.55, 0.85, ripple);",
          // (the shore: the water fades to clear where it meets the land, so its edge is the soft line of the
          // depth, never the hard cut where the flat water crosses the ground's triangles; soft foam just off it)
          // (clear right where it meets the land (the exact depth there: nothing for the ground to cut off
          // sharply), its colour coming in over the first 30 cm (the smoothed depth: a soft line, no jogs))
          "  float edge = smoothstep(0.0, 0.06, exact) * smoothstep(0.0, 0.2, deep);",
          "  float foam = smoothstep(0.0, 0.02, exact) * smoothstep(0.03, 0.1, deep) * (1.0 - smoothstep(0.12, 0.25 + ripple * 0.08, deep));", // (a soft band just off the shore, on the smoothed depth)
          "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.98, 1.0), foam * 0.55);",
          "  diffuseColor.a = max(edge * mix(0.45, 0.93, smoothstep(0.0, 0.3, deep)), foam * 0.5);",
          // Lantern Cove's sea: its brief's colours by depth (#A4BFA5 under 0.4 m, the sand showing; #659E95 to 1.5 m;
          // #427885 beyond), see-through in the shallows; at the moving edge, a broken warm cream line of foam with gaps,
          // thinning into flecks; no fixed rings round the island
          "  if (uCoveSea > 0.5) {",
          "    float m = deep * 1.5;",
          "    vec3 sea = mix(vec3(0.3712, 0.5210, 0.3763), vec3(0.1301, 0.3419, 0.3005), smoothstep(0.15, 0.9, m));",
          "    sea = mix(sea, vec3(0.0545, 0.1878, 0.2346), smoothstep(0.8, 1.5, m));",
          "    float far = smoothstep(25.0, 70.0, length(vViewPosition));",
          "    sea += vec3(0.025) * smoothstep(0.6, 0.85, ripple) * (1.0 - far) * smoothstep(0.1, 0.6, m);", // (soft moving light, gentler further off: no flashing)
          "    float wet = vWaterAt.y - groundY;", // (how deep the water is right here, as it washes up and back)
          "    float calm = uCalm.z > 0.0 ? smoothstep(uCalm.z * 0.6, uCalm.z, distance(vWaterAt.xz, uCalm.xy)) : 1.0;",
          "    float along = wNoise(vWaterAt.xz * 0.55 + vec2(uWaterTime * 0.05, 0.0)) * 0.7 + wNoise(vWaterAt.xz * 1.9) * 0.3;",
          "    float lip = smoothstep(0.0, 0.003, wet) * (1.0 - smoothstep(0.016, 0.034, wet + (along - 0.5) * 0.012));", // (the leading edge: 5 to 15 cm on the shore's slope)
          "    float gaps = smoothstep(0.38, 0.55, along);",
          "    float flecks = (1.0 - smoothstep(0.025, 0.07, wet)) * smoothstep(0.7, 0.82, wNoise(vWaterAt.xz * 6.5 + vec2(0.0, uWaterTime * 0.3)));",
          "    float foam = (lip * gaps + flecks * 0.5) * mix(0.75, 1.0, calm) * (1.0 - smoothstep(0.08, 0.2, m));",
          "    diffuseColor.rgb = mix(sea, vec3(0.8963, 0.8308, 0.6939), foam * 0.85);",
          "    float clear = mix(0.24, 0.52, smoothstep(0.0, 0.45, m));",
          "    clear = mix(clear, 0.86, smoothstep(0.45, 1.5, m));",
          "    diffuseColor.a = max(clear * smoothstep(0.0, 0.02, wet), foam * 0.8);", // (the very edge clear: the sand shows through the first ripple)
          // Lantern Cove's pond, Lily Falls V4 (section-08/v4): calm and deep, a muted blue-green (#4E9690 to #2A5A5C in
          // the middle), warmer olive in its shallows (#86A07A), see-through at its edge; no foam on its banks; where the
          // falls land only small, slow ripples that fade within about a metre (the falls' own mist veils the foot)
          "    if (uPond.z > 0.0) {",
          "      float inPond = 1.0 - smoothstep(1.2, 1.7, length((vWaterAt.xz - uPond.xy) / uPond.zw));",
          "      float pm = deep * 1.5;",
          "      vec3 pond = mix(vec3(0.2346, 0.3515, 0.1946), vec3(0.0762, 0.2961, 0.2789), smoothstep(0.04, 0.45, pm));",
          "      pond = mix(pond, vec3(0.0231, 0.1022, 0.1070), smoothstep(0.45, 1.4, pm));",
          "      pond += vec3(0.02) * smoothstep(0.6, 0.85, ripple) * smoothstep(0.1, 0.4, pm);",
          "      float sd = distance(vWaterAt.xz, uSplash.xy);",
          "      float rings = (0.5 + 0.5 * sin(sd * 14.0 - uWaterTime * 1.6 + wNoise(vWaterAt.xz * 3.0) * 3.0)) * smoothstep(0.4, 0.7, sd) * (1.0 - smoothstep(0.8, 1.6, sd)) * uSplash.z;",
          "      pond = mix(pond, vec3(0.62, 0.74, 0.72), rings * 0.12);",
          "      float bubbles = 0.0;",
          "      float see = mix(0.62, 0.92, smoothstep(0.05, 0.6, pm)) * smoothstep(0.0, 0.05, exact * 1.5);",
          "      diffuseColor.rgb = mix(diffuseColor.rgb, pond, inPond);",
          "      diffuseColor.a = mix(diffuseColor.a, max(see, bubbles * 0.85), inPond);",
          "    }",
          "  }",
          "  float wd = distance(vWaterAt.xz, uWader.xy);",
          "  float ring = (0.5 + 0.5 * sin(wd * 9.0 - uWaterTime * 7.0)) * (1.0 - smoothstep(0.2, 2.2, wd)) * uWader.z;",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.99, 1.0), ring * 0.45);",
          "  float facing = clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0.0, 1.0);",
          "  float fresnel = pow(1.0 - facing, 3.0);",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSkyLow, uSkyHigh, 0.6), fresnel * (0.3 - 0.14 * uCoveSea));", // (Lantern Cove: less pale sky in it, its blue-green kept)
        ].join("\n"),
      );
  });
  // (and a big still sea all round it, far off in the fog: its edge is never seen)
  const far = new THREE.Mesh(new THREE.RingGeometry(size / 2 - 2, 600 + size, 48, 1), material); // (from the sheet's edge)
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.02;
  mesh.add(far);
  const pos = geometry.attributes.position;
  const base = Float32Array.from(pos.array);
  return {
    mesh,
    tick(t) {
      // (the waves where they are in the world, not on the moving sheet: they don't jump when it
      // follows you, and things floating on them (lily pads: floating()) rise and fall with them)
      const ox = mesh.position.x;
      const oz = mesh.position.z;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3] + ox;
        const z = base[i * 3 + 2] + oz;
        pos.array[i * 3 + 1] = waveAt(x, z, t);
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      waterUniforms.uWaterTime.value = t;
      waterUniforms.uWader.value.z *= 0.96; // (the rings round someone wading fade when they stop)
    },
    // The sky's colours, to see in the water (more of it the flatter you look across it)
    sky(low, high) {
      waterUniforms.uSkyLow.value.setHex(low);
      waterUniforms.uSkyHigh.value.setHex(high);
    },
    // Lantern Cove's sea (its brief's section 03): on or off; and its calm harbour (x, z in the scene, r)
    cove(on) {
      waterUniforms.uCoveSea.value = on ? 1 : 0;
    },
    calm(x, z, r) {
      waterUniforms.uCalm.value.set(x, z, r || 0);
    },
    // Lantern Cove's still pond (x, z its middle in the scene, rx, rz its half widths; sx, sz where its falls land),
    // or none (no rx)
    pond(x, z, rx, rz, sx, sz) {
      waterUniforms.uPond.value.set(x || 0, z || 0, rx || 0, rz || 1);
      waterUniforms.uSplash.value.set(sx || 0, sz || 0, rx && sx !== undefined ? 1 : 0);
    },
    // Someone wading here (the scene): rings spreading round them
    wade(x, z) {
      waterUniforms.uWader.value.set(x, z, 1);
    },
    // How deep the water is near you: heights (the ground's top, size × size
    // samples, a tile each), from a corner (x, z in the scene)
    // (per: samples a tile; size: tiles across, so heights is (size × per)² samples)
    depth(heights, x, z, size, per = 1) {
      const count = size * per;
      const n = Math.min(N, count);
      for (let b = 0; b < N; b++)
        for (let a = 0; a < N; a++) {
          const y = heights[Math.min(n - 1, b) * count + Math.min(n - 1, a)];
          depthData[(b * N + a) * 4] = Math.round(Math.max(0, Math.min(1, -(y + 0.05) / 1.5)) * 255);
          depthData[(b * N + a) * 4 + 1] = Math.round(Math.max(0, Math.min(1, (y + 0.6) / 1.2)) * 255); // (the ground's height, finely: −0.6 … 0.6 m)
        }
      depthMap.needsUpdate = true;
      waterUniforms.uDepthAt.value.set(x, z, N / per, 1); // (the whole texture's width, in tiles: fewer samples than N fill its first part, the rest is the edge's)
    },
  };
}

// A world's ground: tiles in a grid. kind(i, j) gives "grass", "sand",
// "path", "soil", "stone", "floor" or null (sea); level(i, j) how many
// steps it's raised (phase 3: 0 … 4, LEVEL each). Each tile is a little
// column, so the island has sides (soil under the grass), and every
// tile's colour varies a little
export { LEVEL, groundHeight }; // (the ground's heights: land/ground.js, plain data the land uses too)
let groundMaterial = null; // (one for every piece of ground)
// (phase 9: options { theme, from: [i, j], to: [i, j] }: only that part, e.g. one chunk)
export function makeGround(size, kind, level, options) {
  const o = options || {};
  const theme = themes[o.theme] || themes.meadow;
  const [i0, j0] = o.from || [0, 0];
  const [i1, j1] = o.to || [size, size];
  const positions = [];
  const colours = [];
  const bares = []; // (each point: 0 grass, 1 bare ground, 2 plain colour; paint.js)
  const height = groundHeight;
  const raised = (i, j) => (level ? level(i, j) * LEVEL : 0);
  const own = theme.ground || {};
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(own.path || 0xe3c193), soil: new THREE.Color(own.soil || 0x9c6b45), stone: new THREE.Color(own.stone || 0xc4beb7), floor: new THREE.Color(0xd9a066), carpet: new THREE.Color(0xf3c4cf), doormat: new THREE.Color(0x8d6748), doorway: new THREE.Color(0x4a3426), snow: new THREE.Color(0xf4f7fb) };
  const c = new THREE.Color();
  const push = (points, colour, bare) => {
    for (const p of points) {
      positions.push(p[0], p[1], p[2]);
      const k = typeof colour === "function" ? colour(p) : colour;
      colours.push(k.r, k.g, k.b);
      bares.push(bare === undefined ? 2 : bare);
    }
  };
  const bareOf = { grass: 0, sand: 1, soil: 1 };
  // (cosy: the grass's colour drifts softly across the island, no squares)
  const g0 = new THREE.Color(theme.grass[0]);
  const gLight = new THREE.Color(theme.grass[2]);
  const gDark = new THREE.Color(theme.grass[1]);
  const meadowAt = (p) => {
    if (theme.cove) return g0.clone(); // (Lantern Cove: the olive lawn, its patches painted on the graphics card (paint.js): no stripes)
    const x = p[0] + half;
    const z = p[2] + half;
    const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
    const g = g0.clone().lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
    return o.deep && !theme.natural ? g.offsetHSL(0.01, 0.16, -0.12) : g; // (deep: on the land, the same green as the land round it; a preset's colours as they are)
  };
  const foam = new THREE.Color(0xf4fbff);
  const grout = new THREE.Color((theme.ground && theme.ground.joint) || 0xbdb3b8);
  // (the paving stones' colours: the theme's, or the classic soft greys)
  const pavers = ((theme.ground && theme.ground.pavers) || [0xdcd5dc, 0xd0c8d2, 0xe6e0e6, 0xd8cfd0, 0xcac2cc]).map((h) => new THREE.Color(h));
  // (the stones' layouts in a tile: [middle x, middle z, size])
  const layouts = [
    [[0.36, 0.38, 0.28], [0.8, 0.24, 0.15], [0.78, 0.74, 0.18], [0.3, 0.84, 0.13]],
    [[0.27, 0.27, 0.2], [0.73, 0.28, 0.2], [0.26, 0.73, 0.2], [0.74, 0.74, 0.21]],
    [[0.25, 0.5, 0.23], [0.69, 0.29, 0.2], [0.71, 0.76, 0.2]],
  ];
  const isSea = (a, b) => height[kind(a, b)] === undefined;
  const half = o.half === undefined ? size / 2 : o.half;
  for (let i = i0; i < i1; i++)
    for (let j = j0; j < j1; j++) {
      const k = kind(i, j);
      if (!k) continue;
      const x0 = i - half;
      const z0 = j - half;
      const y = height[k] + raised(i, j);
      if (k !== "grass") {
        c.copy(colourOf[k]);
        if (k === "stone") c.offsetHSL(0, 0, (i + j) % 2 ? 0.025 : -0.015); // (paving: a soft checker)
        if (k === "floor") c.offsetHSL(0, 0, i % 2 ? 0.02 : -0.012); // (floorboards: stripes)
        c.offsetHSL(0, 0, ((i * 31 + j * 17) % 7) * 0.004 - 0.012);
      }
      // the top
      push([[x0, y, z0], [x0, y, z0 + 1], [x0 + 1, y, z0 + 1], [x0, y, z0], [x0 + 1, y, z0 + 1], [x0 + 1, y, z0]], k === "grass" ? meadowAt : k === "path" ? grout : c, bareOf[k]);
      // (paths: natural stone paving, My Land redesign Part 1: three to five rounded,
      // irregular stones a tile in one of three layouts (one big and three small,
      // four, or three), each a soft eight-sided shape, turned and nudged, a little
      // raised from the joints between them, in warm beiges and greys)
      if (k === "path") {
        const h = (n) => (Math.imul(i * 73 + j * 151 + n * 37, 2654435761) >>> 0) / 4294967296;
        const layout = layouts[Math.floor(h(1) * layouts.length)];
        layout.forEach(function ([cx, cz, r], s) {
          const mx = x0 + cx + (h(10 + s) - 0.5) * 0.07;
          const mz = z0 + cz + (h(20 + s) - 0.5) * 0.07;
          const turn = h(30 + s) * 6.28;
          const size = r * (1.08 + h(40 + s) * 0.14); // (big enough that the joints are narrow)
          const sy = y + 0.012 + s * 0.003; // (each stone in a tile at its own height: where they overlap, no flicker)
          const pick = h(60 + s);
          const st = pick < 0.06 ? pavers[pavers.length - 1] : pavers[Math.floor((pick - 0.06) / 0.94 * (pavers.length - 1))]; // (the last colour, a warm gold: only now and then)
          const rim = [];
          const sides = o.low ? 5 : 6; // (rounded enough, and few triangles: up to 24 a tile, phones 20)
          for (let v = 0; v < sides; v++) {
            const a = turn + (v / sides) * 6.2832;
            const rr = size * (0.84 + h(70 + s * 8 + v) * 0.2);
            rim.push([Math.max(x0 + 0.02, Math.min(x0 + 0.98, mx + Math.cos(a) * rr)), Math.max(z0 + 0.02, Math.min(z0 + 0.98, mz + Math.sin(a) * rr))]);
          }
          const tris = [];
          for (let v = 0; v < sides; v++) {
            const a = rim[v];
            const b = rim[(v + 1) % sides];
            tris.push([mx, sy + 0.004, mz], [b[0], sy, b[1]], [a[0], sy, a[1]]);
          }
          push(tris, st);
        });
      }
      // (the sea washing on the shore: a strip of foam where land meets the sea)
      if (!o.indoor && raised(i, j) === 0)
        for (const [a, b, edge] of [
          [i + 1, j, [[x0 + 1, z0], [x0 + 1, z0 + 1], [0.24, 0]]],
          [i - 1, j, [[x0, z0 + 1], [x0, z0], [-0.24, 0]]],
          [i, j + 1, [[x0 + 1, z0 + 1], [x0, z0 + 1], [0, 0.24]]],
          [i, j - 1, [[x0, z0], [x0 + 1, z0], [0, -0.24]]],
        ]) {
          if (!isSea(a, b)) continue;
          const [p, q, d] = edge;
          const fy = 0.035;
          push([[p[0], fy, p[1]], [p[0] + d[0], fy, p[1] + d[1]], [q[0] + d[0], fy, q[1] + d[1]], [p[0], fy, p[1]], [q[0] + d[0], fy, q[1] + d[1]], [q[0], fy, q[1]]], foam);
        }
      // the sides (where the next tile is lower)
      const side = k === "sand" ? new THREE.Color(0xe0b872) : k === "stone" || k === "snow" ? new THREE.Color(0xa39e98) : new THREE.Color(palette.soil);
      const nb = (a, b) => (height[kind(a, b)] === undefined ? -0.6 : height[kind(a, b)] + raised(a, b));
      const faces = [
        [nb(i + 1, j), [[x0 + 1, y, z0], [x0 + 1, y, z0 + 1]]],
        [nb(i - 1, j), [[x0, y, z0 + 1], [x0, y, z0]]],
        [nb(i, j + 1), [[x0 + 1, y, z0 + 1], [x0, y, z0 + 1]]],
        [nb(i, j - 1), [[x0, y, z0], [x0 + 1, y, z0]]],
      ];
      for (const [low, [a, b]] of faces) {
        if (low >= y) continue;
        const s = side.clone().offsetHSL(0, 0, -0.04);
        push([a, [a[0], low, a[2]], [b[0], low, b[2]], a, [b[0], low, b[2]], b], s, k === "stone" || k === "snow" || k === "floor" ? 2 : 1);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute("bare", new THREE.Float32BufferAttribute(bares, 1));
  geometry.computeVertexNormals();
  // (both sides: a tile's sides show from any direction, no gaps)
  if (!groundMaterial) {
    groundMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
    grain(groundMaterial);
    patch(groundMaterial, "paint", paintShader(false)); // (painted grass and dirt)
  }
  const mesh = new THREE.Mesh(geometry, groundMaterial);
  mesh.receiveShadow = true;
  return { mesh, height };
}
// The open land (part 3, the big world): smooth hills, not steps. One piece
// (16 × 16 tiles): corner(a, b) is the height at its corner a, b (0 … 16);
// kind(i, j) and biome(i, j) for each tile (in the piece, 0 … 15). Drawn
// round its own corner (mesh.position), so far from the middle of a 16 km
// world the graphics card still only sees small numbers: no wobble.
const biomeColours = { f: new THREE.Color(0x3f8f55), d: new THREE.Color(0xc9c36a), c: new THREE.Color(0x79b39a), a: new THREE.Color(0x8fa88a) };
export function makeSmoothGround(corner, kind, biome, options) {
  // corner(a, b): heights for a, b from -1 to 17 (one past each edge, for
  // soft shading across pieces); kind(i, j), biome(i, j): tiles from -1 to
  // 16 (null where unknown). One point per corner, shared by its four tiles:
  // smooth shading, and each corner's colour mixed from the tiles round it,
  // so grass fades into sand and forest softly, no squares.
  const o = options || {};
  const theme = themes[o.theme] || themes.meadow;
  const own = theme.ground || {};
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(own.path || 0xc9a27c) /* (a warm dirt path) */, soil: new THREE.Color(own.soil || 0x9c6b45), stone: new THREE.Color(own.stone || 0xc4beb7), floor: new THREE.Color(0xd9a066), snow: new THREE.Color(0xf4f7fb) };
  // (under the water: the sand itself, so the shore has no line where sand meets water: the water's
  // own colour shows how deep it is)
  const bed = new THREE.Color(theme.sand);
  // (o.paved(i, j): a path tile laid with stone paving, like the island's paths; its joints' colour under the stones)
  const paved = o.paved || null;
  const joint = new THREE.Color((own.joint) || 0x9a8f7c);
  const g0 = new THREE.Color(theme.grass[0]);
  const gLight = new THREE.Color(theme.grass[2]);
  const gDark = new THREE.Color(theme.grass[1]);
  const [wx, wz] = o.at || [0, 0]; // (the piece's corner, in tiles)
  // each tile's colour (-1 … 16), worked out once
  const tiles = new Array(18 * 18).fill(null);
  const bareTiles = new Float32Array(18 * 18); // (0 grass, 1 bare ground, 2 plain: paint.js)
  const bareOf = { grass: 0, sand: 1, soil: 1, path: 1, stone: 1 }; // (stone: gravel)
  for (let j = -1; j <= 16; j++)
    for (let i = -1; i <= 16; i++) {
      const k = kind(i, j);
      if (k === undefined) continue;
      const c = new THREE.Color();
      if (!k) c.copy(bed);
      else if (k === "grass" && theme.cove) {
        // (Lantern Cove: the olive lawn, no stripes; deeper green in the woods; drier next to the sand.
        // Its patches are painted on the graphics card: paint.js)
        c.copy(g0);
        if (biome(i, j) === "f") c.lerp(coveWoods || (coveWoods = new THREE.Color(theme.cove.woods)), 0.85);
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dj]) => kind(i + di, j + dj) === "sand")) c.lerp(coveDry || (coveDry = new THREE.Color(theme.cove.dry)), 0.75);
        const steep = Math.max(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)) - Math.min(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1));
        if (steep > 0.5) c.offsetHSL(0, -0.04, -Math.min(0.08, (steep - 0.5) * 0.06));
      } else if (k === "grass") {
        const x = wx + i;
        const z = wz + j;
        const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
        c.copy(g0).lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
        const b = biomeColours[biome(i, j)];
        if (b) c.lerp(b, 0.55);
        if (!theme.natural) c.offsetHSL(0.01, 0.16, -0.12); // (the open land: a deeper, richer green, like a real meadow; a preset's colours as they are)
        // (steep grass: a little darker, so hills have shape)
        const steep = Math.max(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)) - Math.min(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1));
        if (steep > 0.5) c.offsetHSL(0, -0.05, -Math.min(0.12, (steep - 0.5) * 0.08));
      } else if (k === "path" && paved && paved(i, j)) c.copy(joint);
      else c.copy(colourOf[k] || colourOf.sand);
      tiles[(j + 1) * 18 + (i + 1)] = c;
      bareTiles[(j + 1) * 18 + (i + 1)] = !k ? 1 : k in bareOf ? bareOf[k] : 2;
    }
  const positions = new Float32Array(17 * 17 * 3);
  const normals = new Float32Array(17 * 17 * 3);
  const colours = new Float32Array(17 * 17 * 3);
  const bares = new Float32Array(17 * 17);
  const n = new THREE.Vector3();
  for (let b = 0; b <= 16; b++)
    for (let a = 0; a <= 16; a++) {
      const v = (b * 17 + a) * 3;
      positions[v] = a;
      positions[v + 1] = corner(a, b);
      positions[v + 2] = b;
      n.set(corner(a - 1, b) - corner(a + 1, b), 2, corner(a, b - 1) - corner(a, b + 1)).normalize();
      normals[v] = n.x;
      normals[v + 1] = n.y;
      normals[v + 2] = n.z;
      let r = 0;
      let g = 0;
      let bl = 0;
      let count = 0;
      let bare = 0;
      // (at the water's edge: the land's own colours, not the water's bed: the shore follows the
      // water's soft edge, not tile corners; under deeper water, its sandy bed)
      const round = [[a - 1, b - 1], [a, b - 1], [a - 1, b], [a, b]];
      const dry = round.some(([i, j]) => tiles[(j + 1) * 18 + (i + 1)] && kind(i, j));
      for (const [i, j] of round) {
        const c = tiles[(j + 1) * 18 + (i + 1)];
        if (!c || (dry && !kind(i, j))) continue;
        bare += bareTiles[(j + 1) * 18 + (i + 1)];
        r += c.r;
        g += c.g;
        bl += c.b;
        count++;
      }
      colours[v] = count ? r / count : 0.6;
      colours[v + 1] = count ? g / count : 0.75;
      colours[v + 2] = count ? bl / count : 0.45;
      bares[b * 17 + a] = count ? bare / count : 0;
    }
  // (two triangles a tile, the same way round as the steps: corner 0,0 to 1,1)
  const index = [];
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const p = j * 17 + i;
      index.push(p, p + 17, p + 18, p, p + 18, p + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  geometry.setAttribute("bare", new THREE.BufferAttribute(bares, 1));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  if (!smoothMaterial) {
    smoothMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    grain(smoothMaterial);
    patch(smoothMaterial, "paint-rock", paintShader(true)); // (painted grass and dirt; rock on steep slopes)
  }
  const mesh = new THREE.Mesh(geometry, smoothMaterial);
  mesh.receiveShadow = true;
  mesh.position.set(wx - (o.half || 0), 0, wz - (o.half || 0));
  if (paved) {
    const stones = pavingOn(corner, (i, j) => kind(i, j) === "path" && paved(i, j), theme, o.low);
    if (stones) mesh.add(stones);
  }
  return { mesh };
}
let smoothMaterial = null;
let coveWoods = null;
let coveDry = null;
// Stone paving on the smooth land (the benchmark garden's paths, courtyard and
// terraces): the island's paving stones (rounded, irregular, three to five a
// tile in warm beiges and greys), each lying on the ground's own slope there.
// One mesh a piece; null if none
let pavingMaterial = null;
function pavingOn(corner, isPaved, theme, low) {
  const pavers = ((theme.ground && theme.ground.pavers) || [0xd2c6b0, 0xc6b9a3, 0xbcb2a2, 0xdbd1be, 0xb6ac9a, 0xcdb894]).map((h) => new THREE.Color(h));
  // (the ground's height in a tile, on its two triangles: as drawn, so the stones neither float nor sink)
  const yAt = function (i, j, u, v) {
    const c00 = corner(i, j);
    const c10 = corner(i + 1, j);
    const c01 = corner(i, j + 1);
    const c11 = corner(i + 1, j + 1);
    return v >= u ? c00 + (c11 - c01) * u + (c01 - c00) * v : c00 + (c10 - c00) * u + (c11 - c10) * v;
  };
  const positions = [];
  const colours = [];
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      if (!isPaved(i, j)) continue;
      const h = (n) => (Math.imul(i * 73 + j * 151 + n * 37 + Math.round(corner(i, j) * 10), 2654435761) >>> 0) / 4294967296;
      const layout = pavingLayouts[Math.floor(h(1) * pavingLayouts.length)];
      layout.forEach(function ([cx, cz, r], s) {
        const mx = cx + (h(10 + s) - 0.5) * 0.07;
        const mz = cz + (h(20 + s) - 0.5) * 0.07;
        const turn = h(30 + s) * 6.28;
        const size = r * (1.08 + h(40 + s) * 0.14);
        const lift = 0.02 + s * 0.003; // (each stone at its own height: no flicker where they overlap)
        const pick = h(60 + s);
        const st = pick < 0.06 ? pavers[pavers.length - 1] : pavers[Math.floor(((pick - 0.06) / 0.94) * (pavers.length - 1))];
        const sides = low ? 5 : 6;
        const rim = [];
        for (let v = 0; v < sides; v++) {
          const a = turn + (v / sides) * 6.2832;
          const rr = size * (0.84 + h(70 + s * 8 + v) * 0.2);
          const u = Math.max(0.02, Math.min(0.98, mx + Math.cos(a) * rr));
          const w = Math.max(0.02, Math.min(0.98, mz + Math.sin(a) * rr));
          rim.push([i + u, yAt(i, j, u, w) + lift, j + w]);
        }
        const top = [i + mx, yAt(i, j, mx, mz) + lift + 0.004, j + mz];
        for (let v = 0; v < sides; v++) {
          const a = rim[v];
          const b = rim[(v + 1) % sides];
          positions.push(...top, ...b, ...a);
          for (let q = 0; q < 3; q++) colours.push(st.r, st.g, st.b);
        }
      });
    }
  if (!positions.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  if (!pavingMaterial) {
    pavingMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true });
    grain(pavingMaterial);
  }
  const mesh = new THREE.Mesh(geometry, pavingMaterial);
  mesh.name = "paving";
  mesh.receiveShadow = true;
  return mesh;
}
// (the stones' layouts in a tile: [middle x, middle z, size]; the island's paths' too)
const pavingLayouts = [
  [[0.36, 0.38, 0.28], [0.8, 0.24, 0.15], [0.78, 0.74, 0.18], [0.3, 0.84, 0.13]],
  [[0.27, 0.27, 0.2], [0.73, 0.28, 0.2], [0.26, 0.73, 0.2], [0.74, 0.74, 0.21]],
  [[0.25, 0.5, 0.23], [0.69, 0.29, 0.2], [0.71, 0.76, 0.2]],
];
// Little changes to a material, made on the graphics card (grain, wind,
// leaves): several can be on one material; each is a key (so the picture's
// programs are kept apart) and a change to the shader's code
function patch(material, key, change) {
  const list = material.userData.patches || (material.userData.patches = []);
  if (list.some((p) => p.key === key)) return;
  list.push({ key, change });
  material.onBeforeCompile = (shader) => list.forEach((p) => p.change(shader));
  material.customProgramCacheKey = () => list.map((p) => p.key).join("|");
}
// The ground's fine grain: tiny soft speckles across it, so grass, sand and
// paths look like surfaces, not flat paint (worked out on the graphics card)
function grain(material) {
  patch(material, "grain", function (shader) {
    shader.vertexShader = "varying vec2 vGrain;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vGrain = (modelMatrix * vec4(transformed, 1.0)).xz;");
    shader.fragmentShader =
      "varying vec2 vGrain;\nfloat grainHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat grainNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(grainHash(i), grainHash(i + vec2(1.0, 0.0)), f.x), mix(grainHash(i + vec2(0.0, 1.0)), grainHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n" +
      shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= 0.92 + 0.1 * grainNoise(vGrain * 3.1) + 0.06 * grainNoise(vGrain * 11.3);");
  });
}
// Wind: grass and leaves sway, all on one clock (engine's picture loop sets it)
export const wind = { value: 0 };
// (the wind's clock in a shader: declared once, however many patches use it)
const withWind = (src) => (src.includes("uniform float uWind;") ? src : "uniform float uWind;\n" + src);
// The water's waves (the same sum as floating() below): how high at x, z (the scene) at time t
// (gentle: 4 cm. Bigger, and on a gently sloping beach the water's edge would follow the
// water sheet's big triangles up and down the sand, a zig-zag; the ripples are drawn in its shader)
export const waveAt = (x, z, t) => Math.sin(x * 0.35 + t * 0.9) * 0.02 + Math.cos(z * 0.3 + t * 0.7) * 0.02;
// Floating on the water (lily pads): each copy rises and falls with the waves
// where it is, all of it together (the clock is the wind's: the same as the water's)
export function floating(material) {
  patch(material, "floating", function (shader) {
    shader.uniforms.uWind = wind;
    shader.vertexShader =
      withWind(shader.vertexShader).replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  {
    #ifdef USE_INSTANCING
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #else
      vec3 root = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #endif
    // (only on the water (put down on land: still); the height in the world, so not sized with the copy)
    #ifdef USE_INSTANCING
      float tall = length(instanceMatrix[1].xyz);
    #else
      float tall = 1.0;
    #endif
    float onWater = step(root.y, -0.035);
    transformed.y += onWater * (sin(root.x * 0.35 + uWind * 0.9) * 0.02 + cos(root.z * 0.3 + uWind * 0.7) * 0.02) / max(tall, 0.01); // (waveAt)
  }`,
      );
  });
}
// Flowing water (a waterfall): its picture slides down it, over and over
export function flowing(material) {
  patch(material, "flowing", function (shader) {
    shader.uniforms.uWind = wind;
    shader.vertexShader = withWind(shader.vertexShader).replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= uWind * 0.9;\n#endif");
  });
}
// Growing in by distance (docs/ASSET_GUIDELINES.md §9; how engines do it: Unreal's foliage
// "PerInstanceFadeAmount", from its start to its end cull distance, in the vertex shader each frame):
// each copy has its own number (aFade, 0 to 1); its thickness here, from how far it is from you, is
// 1 close by and falls to 0 at the band's end; a copy whose number is under the thickness is its full
// size, and grows up out of the ground (from its foot) as the thickness passes its number. Every
// picture, so walking on, things far off grow in one by one, never a piece of land at once.
// grow: one view's { you: {value: Vector3}, band: {value: Vector2(full, end)} } (its own: two views, two)
//
// And the same for a thing's close and far versions (a real tree and its picture; a bush and its soft
// ball; a fern and nothing): both drawn across a band of distance, each pixel of it one or the other by
// a fine screen pattern, the close one giving way to the far one as you go (Unreal's "dithered LOD
// transition"). Each copy's number (aFade) is then how far off it changes (metres); the band is lodBand wide
export function makeGrow() {
  return { you: { value: new THREE.Vector3() }, band: { value: new THREE.Vector4(10, 30, 60, 0.35) }, lodBand: { value: 6 }, ground: { value: new THREE.Color(0x8ed46b) }, tint: { value: new THREE.Vector3(1, 1, 1) } };
}
function lodPatch(grow, near) {
  return function (shader) {
    shader.uniforms.uYou = grow.you;
    shader.uniforms.uLodBand = grow.lodBand;
    shader.vertexShader =
      "attribute float aFade;\nuniform vec3 uYou;\nuniform float uLodBand;\nvarying float vLodS;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#ifdef USE_INSTANCING
  {
    vec3 lodRoot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vLodS = clamp((distance(lodRoot.xz, uYou.xz) - (aFade - uLodBand)) / uLodBand, 0.0, 1.0);
    transformed *= ${near ? "step(vLodS, 0.999)" : "step(0.001, vLodS)"}; // (not shown at all here: to nothing, never drawn)
  }
#else
  vLodS = 0.0;
#endif
#include <project_vertex>`,
      );
    shader.fragmentShader =
      "varying float vLodS;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
  {
    float lodDither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (${near ? "lodDither < vLodS" : "lodDither >= vLodS"}) discard;
  }`,
      );
  };
}
// part: "all" (flowers, small bushes, ferns: thinning out to none at the band's middle), "grassNear" (the near tufts: thinning
// to the far grass's thickness there, then giving way to the far tufts across lodBand) or "grassFar" (the far tufts: taking
// over there, then thinning out to none at the band's end). band: x all of it to here, y the near ones to here, z none past
// here, w the far grass's thickness (0 to 1)
function growPatch(grow, part) {
  // (as Unity's terrain grass and Unreal's landscape grass: each copy dissolves in (a fine screen pattern, like Unreal's
  // dithered opacity mask) in the colour of the ground under it, so it can't be seen arriving; solid, then its own
  // colour as you come nearer: "blurred, then clear". Never growing out of nothing)
  const near = part === "grassNear";
  const far = part === "grassFar";
  return function (shader) {
    shader.uniforms.uYou = grow.you;
    shader.uniforms.uGrowBand = grow.band;
    shader.uniforms.uLodBand = grow.lodBand;
    shader.uniforms.uGroundColour = grow.ground;
    shader.uniforms.uLawnTint = grow.tint;
    shader.vertexShader =
      "attribute float aFade;\nuniform vec3 uYou;\nuniform vec4 uGrowBand;\nuniform float uLodBand;\nvarying float vGrow;\nvarying float vGrowD;\nvarying float vLodS;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#ifdef USE_INSTANCING
  {
    vec3 growRoot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    float d = distance(growRoot.xz, uYou.xz);
    float u = clamp((d - uGrowBand.x) / max(uGrowBand.y - uGrowBand.x, 0.001), 0.0, 1.0);
    float fd = ${part === "all" ? "0.0" : "uGrowBand.w"};
    float thick = d <= uGrowBand.y ? mix(1.0, fd, pow(u, 1.5)) : fd * (1.0 - smoothstep(uGrowBand.z - 0.3 * (uGrowBand.z - uGrowBand.y), uGrowBand.z, d));
    // (0: not there yet; 1: all there. Over the last part of the thickness above its own number, so close by
    // (thickness 1) every copy is all there)
    vGrow = clamp((thick - aFade) / (0.35 * (1.0 - aFade) + 0.001), 0.0, 1.0);
    vGrowD = d;
    vLodS = clamp((d - (uGrowBand.y - uLodBand)) / max(uLodBand, 0.001), 0.0, 1.0);
    float shown = step(0.0001, vGrow)${near ? " * step(vLodS, 0.999)" : far ? " * step(0.001, vLodS)" : ""};
    transformed *= shown; // (not there: to nothing, never drawn)
  }
#else
  vGrow = 1.0;
  vGrowD = 0.0;
  vLodS = 0.0;
#endif
#include <project_vertex>`,
      );
    shader.fragmentShader =
      "uniform vec3 uGroundColour;\nuniform vec3 uLawnTint;\nuniform vec4 uGrowBand;\nvarying float vGrow;\nvarying float vGrowD;\nvarying float vLodS;\n" +
      shader.fragmentShader
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
  {
    float growDither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    if (growDither >= smoothstep(0.0, 0.45, vGrow)) discard;
    ${near ? "if (growDither < vLodS) discard; // (giving way to the far tufts)" : far ? "if (growDither >= vLodS) discard; // (taking over from the near tufts)" : ""}
  }`,
        )
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n  diffuseColor.rgb = mix(uGroundColour * mix(vec3(1.0), uLawnTint, smoothstep(uGrowBand.x, uGrowBand.y, vGrowD) * 0.8), diffuseColor.rgb, smoothstep(0.35, 1.0, vGrow)); // (arriving: the lawn's colour there (paint.js lawn))",
        );
  };
}
const growCopies = new WeakMap(); // grow → (material → its growing copy)
function growCopyOf(grow, material, depth, mode = "grow") {
  let mine = growCopies.get(grow);
  if (!mine) growCopies.set(grow, (mine = new Map()));
  const key = (depth ? "depth:" : "look:") + mode;
  let byMaterial = mine.get(key);
  if (!byMaterial) mine.set(key, (byMaterial = new WeakMap()));
  let copy = byMaterial.get(material);
  if (copy) return copy;
  if (depth) {
    // (its shadow grows with it: the cutout leaves' picture, so the shadow has their shape)
    copy = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: material.map || null, alphaTest: material.alphaTest || 0, side: material.side });
  } else {
    copy = material.clone();
    copy.userData.patches = (material.userData.patches || []).slice(); // (its wind, its light: the same)
  }
  patch(copy, mode, mode === "grow" ? growPatch(grow, "all") : mode === "grassNear" || mode === "grassFar" ? growPatch(grow, mode) : lodPatch(grow, mode === "near"));
  byMaterial.set(material, copy);
  return copy;
}
// mesh: an InstancedMesh; fades: each copy's number, in order. Its shape shared, not copied
// mode: "grow" (grass and flowers growing in), "near" or "far" (a thing's close or far version, aFade where it changes)
export function growIn(mesh, fades, grow, mode = "grow") {
  const from = mesh.geometry;
  const g = new THREE.BufferGeometry();
  if (from.index) g.setIndex(from.index);
  for (const [k, a] of Object.entries(from.attributes)) g.setAttribute(k, a);
  g.setAttribute("aFade", new THREE.InstancedBufferAttribute(new Float32Array(fades), 1));
  g.boundingBox = from.boundingBox;
  g.boundingSphere = from.boundingSphere;
  mesh.geometry = g;
  const material = mesh.material;
  mesh.material = growCopyOf(grow, material, false, mode);
  if (mesh.castShadow) mesh.customDepthMaterial = growCopyOf(grow, material, true, mode);
}

// material: sways above height "from" (in the model), "amount" a unit up; on the graphics card
export function sway(material, amount, from) {
  patch(material, "sway" + amount + ":" + from, function (shader) {
    shader.uniforms.uWind = wind;
    shader.vertexShader =
      withWind(shader.vertexShader).replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  {
    float lift = max(position.y - ${from.toFixed(3)}, 0.0);
    #ifdef USE_INSTANCING
      vec3 root = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #else
      vec3 root = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    #endif
    float t = uWind * 1.6 + root.x * 0.37 + root.z * 0.29;
    transformed.x += sin(t) * lift * ${amount.toFixed(4)};
    transformed.z += sin(t * 0.83 + 1.7) * lift * ${(amount * 0.6).toFixed(4)};
  }`,
      );
  });
}
// Lit the same from both sides: a two-sided card's back is normally lit as if
// it faced the other way (dark, with its light from above turned to below);
// for little plants whose light points up, both sides catch the same light
export function bothSidesLit(material) {
  patch(material, "bothSides", function (shader) {
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif");
  });
}
// Leaves: clusters of little leaves on a plain green crown (bright in the
// middle of each, darker in the creases between them), so trees and bushes
// look leafy, not like smooth green balls. size: how many leaves a unit
// (the model's own units, so each tree's leaves stay put as it sways)
export function leafy(material, size) {
  patch(material, "leafy" + size, function (shader) {
    shader.vertexShader = "varying vec3 vLeaf;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLeaf = position;");
    shader.fragmentShader =
      "varying vec3 vLeaf;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  {
    vec3 p = vLeaf * ${size.toFixed(2)};
    vec3 cell = floor(p);
    vec3 f = fract(p);
    vec3 b = step(0.5, f) - 1.0;
    float d1 = 8.0;
    float d2 = 8.0;
    float tone = 0.5;
    for (int x = 0; x < 2; x++)
      for (int y = 0; y < 2; y++)
        for (int z = 0; z < 2; z++) {
          vec3 o = b + vec3(float(x), float(y), float(z));
          vec3 c = cell + o;
          vec3 h = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
          float d = length(o + h - f);
          if (d < d1) { d2 = d1; d1 = d; tone = h.z; } else if (d < d2) { d2 = d; }
        }
    // (each little cluster a touch lighter or darker; soft shade between them, not lines)
    float middle = smoothstep(0.0, 0.9, d1);
    float crease = smoothstep(0.0, 0.3, d2 - d1);
    diffuseColor.rgb *= mix(1.1, 0.88, middle) * mix(0.86, 1.0, crease) * (0.88 + 0.24 * tone);
  }`,
      );
  });
}
// The height on a smooth tile at fx, fz: physics/ground.js (walking's), the same two triangles as drawn here
export { smoothHeight } from "../physics/ground.js";

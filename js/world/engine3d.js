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

import * as THREE from "../vendor/three/three.module.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { EffectComposer } from "../vendor/three/EffectComposer.js";
import { RenderPass } from "../vendor/three/RenderPass.js";
import { GTAOPass } from "../vendor/three/GTAOPass.js";
import { UnrealBloomPass } from "../vendor/three/UnrealBloomPass.js";
import { OutputPass } from "../vendor/three/OutputPass.js";
import { RoomEnvironment } from "../vendor/three/RoomEnvironment.js";
import { paintShader, softHaze, storyGround } from "./paint.js";

export { THREE };

export const qualities = {
  low: { pixelRatio: 1, shadows: false, shadowSize: 0, waterDetail: 24, extras: 0.4, effects: "none", sheen: false },
  medium: { pixelRatio: 1.5, shadows: true, shadowSize: 1024, waterDetail: 40, extras: 0.7, effects: "half", sheen: true },
  high: { pixelRatio: 2, shadows: true, shadowSize: 2048, waterDetail: 64, extras: 1, effects: "full", sheen: true },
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
  if (level === "half") {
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
  tropical: { name: "Tropical", grass: [0x7ed957, 0x6fcf4b, 0x8fe063], sand: 0xffe8a3, water: 0x38d9c9, crowns: [0x40c057, 0x2f9e44, 0x51cf66, 0x37b24d], pine: 0x2b8a3e, blossoms: [0xff8fab, 0xffc078], blooms: [0xff6b9a, 0xffd43b, 0xff922b] },
};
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

  const water = makeWater(q.waterDetail);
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
  const follow = function () {
    const t = controls.target;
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
  const tickers = [water.tick, (t, dt) => weather.tick(t, dt, controls.target), follow];
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (document.hidden || paused) return; // (a hidden tab, or covered: nothing to draw)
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
      slow = fps < 28 ? slow + 1 : 0;
      // (too slow for 3 seconds: one step lighter, the costly things first: the
      // soft-shadow and glow effects, then fewer pixels (down to 80%), then the
      // sun's shadows. It keeps the look, and keeps you moving smoothly)
      if (slow >= 3) {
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
      water.mesh.material.roughness = l.theme === "storybook" ? 0.6 : 0.3;
      water.mesh.material.envMapIntensity = l.theme === "storybook" ? 0.15 : 1;
      water.sky(time.horizon, time.top);
      weather.set(l.weather || "sunny", time.stars, theme.puffs === false);
      if (theme.light) {
        hemi.intensity *= theme.light.hemi;
        sun.intensity *= theme.light.sun;
        renderer.toneMappingExposure *= theme.light.exposure;
      }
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
      view.look = { theme: l.theme || "meadow", time: l.time || "day", weather: l.weather || "sunny" };
    },
    waterDepth: (heights, x, z, size) => water.depth(heights, x, z, size), // (the view: the ground under the water near you)
    waterWade: (x, z) => water.wade(x, z), // (walking: rings round you in the water)
    stats: () => ({ lighter, fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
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
function makeWater(detail) {
  const geometry = new THREE.PlaneGeometry(160, 160, detail, detail).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshStandardMaterial({ color: palette.water, roughness: 0.3, metalness: 0.02, transparent: true, opacity: 0.9 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.05;
  mesh.receiveShadow = true;
  // (how deep it is near you: a little map of the ground under the water, set
  // by the view. See-through and turquoise in the shallows, deeper blue in the
  // middle, soft foam along the shore, gentle moving ripples of light)
  const N = 128;
  const depthData = new Uint8Array(N * N * 4).fill(255);
  const depthMap = new THREE.DataTexture(depthData, N, N);
  depthMap.magFilter = depthMap.minFilter = THREE.LinearFilter;
  depthMap.needsUpdate = true;
  const waterUniforms = { uDepth: { value: depthMap }, uDepthAt: { value: new THREE.Vector4(0, 0, 1, 0) }, uWaterTime: { value: 0 }, uSkyLow: { value: new THREE.Color(0xeef0ea) }, uSkyHigh: { value: new THREE.Color(0x4f97ec) }, uWader: { value: new THREE.Vector3(0, 0, 0) } };
  patch(material, "water-depth", function (shader) {
    Object.assign(shader.uniforms, waterUniforms);
    shader.vertexShader = "varying vec3 vWaterAt;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vWaterAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader =
      "varying vec3 vWaterAt;\nuniform sampler2D uDepth;\nuniform vec4 uDepthAt;\nuniform float uWaterTime;\nuniform vec3 uSkyLow;\nuniform vec3 uSkyHigh;\nuniform vec3 uWader;\n" +
      "float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
      "float wNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        [
          "#include <color_fragment>",
          "  vec2 dUv = (vWaterAt.xz - uDepthAt.xy) / uDepthAt.z;",
          "  float deep = 1.0;",
          "  if (uDepthAt.w > 0.5 && dUv.x > 0.0 && dUv.y > 0.0 && dUv.x < 1.0 && dUv.y < 1.0) deep = texture2D(uDepth, dUv).r;",
          "  float ripple = wNoise(vWaterAt.xz * 0.55 + vec2(uWaterTime * 0.16, uWaterTime * 0.11)) * 0.6 + wNoise(vWaterAt.xz * 1.6 - vec2(uWaterTime * 0.21, -uWaterTime * 0.14)) * 0.4;",
          "  vec3 shallow = mix(diffuseColor.rgb, vec3(0.42, 0.85, 0.76), 0.4);",
          "  diffuseColor.rgb = mix(shallow, diffuseColor.rgb * 0.62, smoothstep(0.05, 0.5, deep));",
          "  diffuseColor.rgb += vec3(0.07) * smoothstep(0.55, 0.85, ripple);",
          "  float foam = 1.0 - smoothstep(0.015, 0.06 + ripple * 0.05, deep);",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.98, 1.0), foam * 0.7);",
          "  diffuseColor.a = max(mix(0.5, 0.93, smoothstep(0.0, 0.3, deep)), foam * 0.8);",
          "  float wd = distance(vWaterAt.xz, uWader.xy);",
          "  float ring = (0.5 + 0.5 * sin(wd * 9.0 - uWaterTime * 7.0)) * (1.0 - smoothstep(0.2, 2.2, wd)) * uWader.z;",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.99, 1.0), ring * 0.45);",
          "  float facing = clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0.0, 1.0);",
          "  float fresnel = pow(1.0 - facing, 3.0);",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSkyLow, uSkyHigh, 0.6), fresnel * 0.3);",
        ].join("\n"),
      );
  });
  // (and a big still sea all round it, far off in the fog: its edge is never seen)
  const far = new THREE.Mesh(new THREE.RingGeometry(78, 600, 48, 1), material);
  far.rotation.x = -Math.PI / 2;
  far.position.y = -0.02;
  mesh.add(far);
  const pos = geometry.attributes.position;
  const base = Float32Array.from(pos.array);
  return {
    mesh,
    tick(t) {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3];
        const z = base[i * 3 + 2];
        pos.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 0.9) * 0.06 + Math.cos(z * 0.3 + t * 0.7) * 0.06;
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
    // Someone wading here (the scene): rings spreading round them
    wade(x, z) {
      waterUniforms.uWader.value.set(x, z, 1);
    },
    // How deep the water is near you: heights (the ground's top, size × size
    // samples, a tile each), from a corner (x, z in the scene)
    depth(heights, x, z, size) {
      const n = Math.min(N, size);
      for (let b = 0; b < N; b++)
        for (let a = 0; a < N; a++) {
          const y = heights[Math.min(n - 1, b) * size + Math.min(n - 1, a)];
          depthData[(b * N + a) * 4] = Math.round(Math.max(0, Math.min(1, -(y + 0.05) / 1.5)) * 255);
        }
      depthMap.needsUpdate = true;
      waterUniforms.uDepthAt.value.set(x, z, n, 1);
    },
  };
}

// A world's ground: tiles in a grid. kind(i, j) gives "grass", "sand",
// "path", "soil", "stone", "floor" or null (sea); level(i, j) how many
// steps it's raised (phase 3: 0 … 4, LEVEL each). Each tile is a little
// column, so the island has sides (soil under the grass), and every
// tile's colour varies a little
export const LEVEL = 0.35;
export const groundHeight = { grass: 0.45, path: 0.43, sand: 0.25, soil: 0.47, stone: 0.44, floor: 0.46, carpet: 0.47, doormat: 0.47, doorway: 0.46, snow: 0.46 };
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
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(0xe3c193), soil: new THREE.Color(0x9c6b45), stone: new THREE.Color(0xc4beb7), floor: new THREE.Color(0xd9a066), carpet: new THREE.Color(0xf3c4cf), doormat: new THREE.Color(0x8d6748), doorway: new THREE.Color(0x4a3426), snow: new THREE.Color(0xf4f7fb) };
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
    const x = p[0] + half;
    const z = p[2] + half;
    const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
    const g = g0.clone().lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
    return o.deep ? g.offsetHSL(0.01, 0.16, -0.12) : g; // (deep: on the land, the same green as the land round it)
  };
  const foam = new THREE.Color(0xf4fbff);
  const grout = new THREE.Color(0xbdb3b8);
  const cobbles = [0xdcd5dc, 0xd0c8d2, 0xe6e0e6, 0xd8cfd0, 0xcac2cc].map((h) => new THREE.Color(h));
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
      // (paths: cobblestones, four to a tile, a little raised from the lines between them)
      if (k === "path")
        for (let s = 0; s < 4; s++) {
          // (each stone a little different: not a grid of squares)
          const h = (n) => (((i * 73 + j * 151 + s * 37 + n * 17) * 2654435761) >>> 0) / 4294967296;
          const left = x0 + (s % 2) * 0.5;
          const top = z0 + Math.floor(s / 2) * 0.5;
          const p1 = [left + 0.03 + h(1) * 0.05, top + 0.03 + h(2) * 0.05];
          const p2 = [left + 0.03 + h(3) * 0.05, top + 0.47 - h(4) * 0.05];
          const p3 = [left + 0.47 - h(5) * 0.05, top + 0.47 - h(6) * 0.05];
          const p4 = [left + 0.47 - h(7) * 0.05, top + 0.03 + h(8) * 0.05];
          const st = cobbles[(((i * 5 + j * 3 + s * 7) % cobbles.length) + cobbles.length) % cobbles.length]; // (west of the island the tiles are minus numbers)
          const sy = y + 0.014;
          push([[p1[0], sy, p1[1]], [p2[0], sy, p2[1]], [p3[0], sy, p3[1]], [p1[0], sy, p1[1]], [p3[0], sy, p3[1]], [p4[0], sy, p4[1]]], st);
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
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(0xc9a27c) /* (a warm dirt path) */, soil: new THREE.Color(0x9c6b45), stone: new THREE.Color(0xc4beb7), floor: new THREE.Color(0xd9a066), snow: new THREE.Color(0xf4f7fb) };
  const bed = new THREE.Color(0xc9b58c); // (under the water)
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
      else if (k === "grass") {
        const x = wx + i;
        const z = wz + j;
        const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
        c.copy(g0).lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
        const b = biomeColours[biome(i, j)];
        if (b) c.lerp(b, 0.55);
        c.offsetHSL(0.01, 0.16, -0.12); // (the open land: a deeper, richer green, like a real meadow)
        // (steep grass: a little darker, so hills have shape)
        const steep = Math.max(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1)) - Math.min(corner(i, j), corner(i + 1, j), corner(i, j + 1), corner(i + 1, j + 1));
        if (steep > 0.5) c.offsetHSL(0, -0.05, -Math.min(0.12, (steep - 0.5) * 0.08));
      } else c.copy(colourOf[k] || colourOf.sand);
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
      for (const [i, j] of [[a - 1, b - 1], [a, b - 1], [a - 1, b], [a, b]]) {
        const c = tiles[(j + 1) * 18 + (i + 1)];
        if (!c) continue;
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
  return { mesh };
}
let smoothMaterial = null;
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
// material: sways above height "from" (in the model), "amount" a unit up; on the graphics card
export function sway(material, amount, from) {
  patch(material, "sway" + amount + ":" + from, function (shader) {
    shader.uniforms.uWind = wind;
    shader.vertexShader =
      "uniform float uWind;\n" +
      shader.vertexShader.replace(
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
// The height on a smooth tile at fx, fz (0 … 1 across it): the same two triangles as drawn
export function smoothHeight(h00, h10, h01, h11, fx, fz) {
  return fz > fx ? h00 + (h11 - h01) * fx + (h01 - h00) * fz : h00 + (h10 - h00) * fx + (h11 - h10) * fz;
}

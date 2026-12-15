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

export { THREE };

export const qualities = {
  low: { pixelRatio: 1, shadows: false, shadowSize: 0, waterDetail: 24, extras: 0.4 },
  medium: { pixelRatio: 1.5, shadows: true, shadowSize: 1024, waterDetail: 40, extras: 0.7 },
  high: { pixelRatio: 2, shadows: true, shadowSize: 2048, waterDetail: 64, extras: 1 },
};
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
  tropical: { name: "Tropical", grass: [0x7ed957, 0x6fcf4b, 0x8fe063], sand: 0xffe8a3, water: 0x38d9c9, crowns: [0x40c057, 0x2f9e44, 0x51cf66, 0x37b24d], pine: 0x2b8a3e, blossoms: [0xff8fab, 0xffc078], blooms: [0xff6b9a, 0xffd43b, 0xff922b] },
};
// "Follow the seasons" (the southern half of the world, like Sydney: summer at Christmas)
export function seasonTheme(date) {
  const m = (date || new Date()).getMonth();
  return m >= 2 && m <= 4 ? "autumn" : m >= 5 && m <= 7 ? "snow" : m === 11 || m <= 1 ? "tropical" : "meadow";
}
// Times of day: the sky, the light, the fog
export const times = {
  day: { name: "Day", top: 0x86cff7, horizon: 0xffe8d0, sky: 0xe2f0ff, hemi: 1.8, sun: 0xffeccc, sunPower: 2.2, sunAt: [-14, 22, 10], exposure: 1.08, stars: false },
  sunset: { name: "Sunset", top: 0x6c7ee1, horizon: 0xffb38a, sky: 0xffd8c2, hemi: 1.1, sun: 0xff9f6b, sunPower: 1.9, sunAt: [-24, 7, 8], exposure: 1.0, stars: false },
  night: { name: "Night", top: 0x0b1d3a, horizon: 0x2b3a67, sky: 0x6f84c7, hemi: 0.55, sun: 0xb8c7ff, sunPower: 0.45, sunAt: [12, 20, -10], exposure: 1.15, stars: true },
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
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(palette.skyHorizon, 40, 95);
  const sky = makeSky();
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
  const ownMove = controls._onPointerMove;
  const ownUp = controls._onPointerUp;
  controls._onPointerMove = (e) => controls._pointers.includes(e.pointerId) && ownMove(e);
  controls._onPointerUp = (e) => controls._pointers.includes(e.pointerId) && ownUp(e);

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

  const resize = function () {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

  // Frames per second, measured (for the performance budget)
  let frames = 0;
  let since = performance.now();
  let fps = 0;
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
    renderer.render(scene, camera);
    frames++;
    const now = performance.now();
    if (now - since >= 1000) {
      fps = Math.round((frames * 1000) / (now - since));
      frames = 0;
      since = now;
      slow = fps < 28 ? slow + 1 : 0;
      if (slow >= 3 && ratio > 1) {
        ratio = Math.max(1, ratio - 0.25);
        renderer.setPixelRatio(ratio);
        resize();
        slow = 0;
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
      sky.material.uniforms.top.value.setHex(time.top);
      sky.material.uniforms.horizon.value.setHex(time.horizon);
      scene.fog.color.setHex(time.horizon);
      hemi.color.setHex(time.sky);
      hemi.intensity = time.hemi;
      sun.color.setHex(time.sun);
      sun.intensity = time.sunPower;
      sunAt = time.sunAt;
      renderer.toneMappingExposure = time.exposure;
      stars.visible = time.stars;
      const theme = themes[l.theme] || themes.meadow;
      water.mesh.material.color.setHex(theme.water);
      weather.set(l.weather || "sunny", time.stars);
      // (cloudy, rain, snow: a greyer, dimmer day)
      if (weather.grey) {
        hemi.intensity *= 0.8;
        sun.intensity *= 0.55;
        sky.material.uniforms.top.value.lerp(new THREE.Color(0x9aa8b5), 0.6);
        sky.material.uniforms.horizon.value.lerp(new THREE.Color(0xc9cfd6), 0.5);
        scene.fog.color.copy(sky.material.uniforms.horizon.value);
      }
      if (l.size) {
        scene.fog.far = Math.max(95, l.size * 1.9);
        scene.fog.near = Math.max(40, l.size * 0.8);
        camera.far = Math.max(700, l.size * 5);
        camera.updateProjectionMatrix();
      }
      // (the big world: the fog starts past the land near you and ends at the far-off land's edge)
      if (l.fog) {
        scene.fog.near = l.fog[0];
        scene.fog.far = l.fog[1];
        camera.far = Math.max(camera.far, l.fog[1] + 60);
        camera.updateProjectionMatrix();
      }
      view.look = { theme: l.theme || "meadow", time: l.time || "day", weather: l.weather || "sunny" };
    },
    stats: () => ({ fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    stop() {
      running = false;
      controls.dispose();
      renderer.dispose();
    },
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
    set(how, night) {
      kind = how;
      drops.visible = how === "rainy" || how === "snowy";
      clouds.visible = how !== "sunny";
      fair.visible = how === "sunny" && !night;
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

// The sky: a big dome, blue at the top, peach at the horizon
function makeSky() {
  const geometry = new THREE.SphereGeometry(150, 32, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: new THREE.Color(palette.skyTop) }, horizon: { value: new THREE.Color(palette.skyHorizon) } },
    vertexShader: "varying vec3 p; void main() { p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 horizon; varying vec3 p; void main() { float h = clamp(p.y * 1.6 + 0.05, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.8)), 1.0); }",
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
  const height = groundHeight;
  const raised = (i, j) => (level ? level(i, j) * LEVEL : 0);
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(0xe3c193), soil: new THREE.Color(0x9c6b45), stone: new THREE.Color(0xc4beb7), floor: new THREE.Color(0xd9a066), carpet: new THREE.Color(0xf3c4cf), doormat: new THREE.Color(0x8d6748), doorway: new THREE.Color(0x4a3426), snow: new THREE.Color(0xf4f7fb) };
  const c = new THREE.Color();
  const push = (points, colour) => {
    for (const p of points) {
      positions.push(p[0], p[1], p[2]);
      const k = typeof colour === "function" ? colour(p) : colour;
      colours.push(k.r, k.g, k.b);
    }
  };
  // (cosy: the grass's colour drifts softly across the island, no squares)
  const g0 = new THREE.Color(theme.grass[0]);
  const gLight = new THREE.Color(theme.grass[2]);
  const gDark = new THREE.Color(theme.grass[1]);
  const meadowAt = (p) => {
    const x = p[0] + half;
    const z = p[2] + half;
    const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
    return g0.clone().lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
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
      push([[x0, y, z0], [x0, y, z0 + 1], [x0 + 1, y, z0 + 1], [x0, y, z0], [x0 + 1, y, z0 + 1], [x0 + 1, y, z0]], k === "grass" ? meadowAt : k === "path" ? grout : c);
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
        push([a, [a[0], low, a[2]], [b[0], low, b[2]], a, [b[0], low, b[2]], b], s);
      }
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  // (both sides: a tile's sides show from any direction, no gaps)
  groundMaterial = groundMaterial || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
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
  const o = options || {};
  const theme = themes[o.theme] || themes.meadow;
  const positions = [];
  const colours = [];
  const colourOf = { sand: new THREE.Color(theme.sand), path: new THREE.Color(0xdcd5dc), soil: new THREE.Color(0x9c6b45), stone: new THREE.Color(0xc4beb7), floor: new THREE.Color(0xd9a066), snow: new THREE.Color(0xf4f7fb) };
  const bed = new THREE.Color(0xc9b58c); // (under the water)
  const g0 = new THREE.Color(theme.grass[0]);
  const gLight = new THREE.Color(theme.grass[2]);
  const gDark = new THREE.Color(theme.grass[1]);
  const c = new THREE.Color();
  const [wx, wz] = o.at || [0, 0]; // (the piece's corner, in tiles: for the grass's soft drift)
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      const k = kind(i, j);
      const h00 = corner(i, j);
      const h10 = corner(i + 1, j);
      const h01 = corner(i, j + 1);
      const h11 = corner(i + 1, j + 1);
      if (!k) c.copy(bed);
      else if (k === "grass") {
        const x = wx + i;
        const z = wz + j;
        const n = Math.sin(x * 0.23 + z * 0.11) * 0.5 + Math.sin(x * 0.07 - z * 0.19 + 1.3) * 0.35 + Math.sin((x + z) * 0.41) * 0.15;
        c.copy(g0).lerp(n > 0 ? gLight : gDark, Math.min(1, Math.abs(n) * 1.1));
        const b = biomeColours[biome(i, j)];
        if (b) c.lerp(b, 0.55);
        // (steep grass: a little darker, so hills have shape)
        const steep = Math.max(h00, h10, h01, h11) - Math.min(h00, h10, h01, h11);
        if (steep > 0.5) c.offsetHSL(0, -0.05, -Math.min(0.12, (steep - 0.5) * 0.08));
      } else c.copy(colourOf[k] || colourOf.sand);
      if (k && k !== "grass") c.offsetHSL(0, 0, ((i * 31 + j * 17 + wx * 7 + wz * 3) % 7) * 0.004 - 0.012);
      // (two triangles, the same way round as the steps: corner 0,0 to 1,1)
      positions.push(i, h00, j, i, h01, j + 1, i + 1, h11, j + 1, i, h00, j, i + 1, h11, j + 1, i + 1, h10, j);
      for (let v = 0; v < 6; v++) colours.push(c.r, c.g, c.b);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  groundMaterial = groundMaterial || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, groundMaterial);
  mesh.receiveShadow = true;
  mesh.position.set(wx - (o.half || 0), 0, wz - (o.half || 0));
  return { mesh };
}
// The height on a smooth tile at fx, fz (0 … 1 across it): the same two triangles as drawn
export function smoothHeight(h00, h10, h01, h11, fx, fz) {
  return fz > fx ? h00 + (h11 - h01) * fx + (h01 - h00) * fz : h00 + (h10 - h00) * fx + (h11 - h10) * fz;
}

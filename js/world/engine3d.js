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

export async function createWorldView(canvas, options) {
  const q = qualities[(options && options.quality) || "high"] || qualities.high;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = q.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(palette.skyHorizon, 40, 95);
  scene.add(makeSky());

  // Light: the sky and the ground, and a warm low sun
  scene.add(new THREE.HemisphereLight(0xd6ecff, palette.ground, 1.6));
  const sun = new THREE.DirectionalLight(palette.sun, 2.4);
  sun.position.set(-14, 22, 10);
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

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(18, 16, 22);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.44; // (never under the ground)
  controls.minDistance = 6;
  controls.maxDistance = 60;

  const water = makeWater(q.waterDetail);
  scene.add(water.mesh);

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
  const tickers = [water.tick];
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
    }
  }
  requestAnimationFrame(frame);

  return {
    THREE,
    renderer,
    scene,
    camera,
    controls,
    sun,
    quality: q,
    onTick: (fn) => tickers.push(fn),
    pause: (on) => (paused = Boolean(on)),
    stats: () => ({ fps, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries }),
    stop() {
      running = false;
      controls.dispose();
      renderer.dispose();
    },
  };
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
  const material = new THREE.MeshStandardMaterial({ color: palette.water, roughness: 0.25, metalness: 0.05, flatShading: true, transparent: true, opacity: 0.88 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.05;
  mesh.receiveShadow = true;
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
export const groundHeight = { grass: 0.45, path: 0.43, sand: 0.25, soil: 0.47, stone: 0.44, floor: 0.46 };
export function makeGround(size, kind, level) {
  const positions = [];
  const colours = [];
  const height = groundHeight;
  const raised = (i, j) => (level ? level(i, j) * LEVEL : 0);
  const colourOf = { sand: new THREE.Color(palette.sand), path: new THREE.Color(0xe3c193), soil: new THREE.Color(0x9c6b45), stone: new THREE.Color(0xc4beb7), floor: new THREE.Color(0xd9a066) };
  const c = new THREE.Color();
  const push = (points, colour) => {
    for (const p of points) {
      positions.push(p[0], p[1], p[2]);
      colours.push(colour.r, colour.g, colour.b);
    }
  };
  const half = size / 2;
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++) {
      const k = kind(i, j);
      if (!k) continue;
      const x0 = i - half;
      const z0 = j - half;
      const y = height[k] + raised(i, j);
      if (k === "grass") c.setHex(palette.grass[(i * 7 + j * 13) % 3]);
      else c.copy(colourOf[k]);
      if (k === "stone" || k === "floor") c.offsetHSL(0, 0, (i + j) % 2 ? 0.03 : -0.02); // (paving and planks: a checker)
      c.offsetHSL(0, 0, ((i * 31 + j * 17) % 7) * 0.006 - 0.018);
      // the top
      push([[x0, y, z0], [x0, y, z0 + 1], [x0 + 1, y, z0 + 1], [x0, y, z0], [x0 + 1, y, z0 + 1], [x0 + 1, y, z0]], c);
      // the sides (where the next tile is lower)
      const side = k === "sand" ? new THREE.Color(0xe0b872) : k === "stone" ? new THREE.Color(0xa39e98) : new THREE.Color(palette.soil);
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
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return { mesh, height };
}

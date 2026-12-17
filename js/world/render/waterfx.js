// Sunrise World: moving water, worked out on the graphics card.
//
// A model made in Blender (tools/blender, docs/BLENDER.md) says which effect
// each of its materials gets, in the material's "fx" setting (three.js reads
// it into material.userData):
//   pool      still water: a shimmer, sun glints, ripples spreading from where
//             water lands (ripple_r out from the middle, ripple_n streams round
//             it; 0 streams: bubbling up in the middle), foam there
//   stream    water flowing down: bright streaks, soft edges, foam at its foot
//             (u across it, v along it)
//   foam      churning white where a stream lands (v: 0 at the water)
//   droplets  splashes jumping up and falling back (u: each one's own timing,
//             v: 1 − how big a splash)
// Everything moves on the wind's clock (engine3d.js), so every copy of a
// model (drawn instanced) moves without any work each frame.
//   addWaterFx(group)   once, on a loaded model

import { wind } from "./engine3d.js";

const NOISE = `
uniform float uFxTime;
varying vec2 vFxUv;
float fxHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fxNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(fxHash(i), fxHash(i + vec2(1.0, 0.0)), f.x), mix(fxHash(i + vec2(0.0, 1.0)), fxHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;

// What each effect adds: to the vertex shader (after <begin_vertex>; model space,
// y up), to the colour (after <color_fragment>), to the surface's tilt (after
// <normal_fragment_maps>) and to its light (after <emissivemap_fragment>)
const effects = {
  pool: {
    uniforms: (d) => ({ uFxR: { value: Number(d.ripple_r) || 0 }, uFxN: { value: Number(d.ripple_n) || 0 } }),
    head: "uniform float uFxR;\nuniform float uFxN;\n",
    colour: `
  vec2 fxP = vec2(vFxUv.x, 1.0 - vFxUv.y);
  vec2 fxFrom = vec2(0.0);
  if (uFxN > 0.5) {
    float fxStep = 6.2831853 / uFxN;
    float fxA = floor(atan(fxP.y, fxP.x) / fxStep + 0.5) * fxStep;
    fxFrom = uFxR * vec2(cos(fxA), sin(fxA));
  }
  vec2 fxAway = fxP - fxFrom;
  float fxD = length(fxAway);
  float fxT = uFxTime;
  float fxRing = sin(fxD * 75.0 - fxT * 6.5) * exp(-fxD * 8.0);
  float fxN1 = fxNoise(fxP * 7.0 + vec2(fxT * 0.35, fxT * 0.25));
  float fxN2 = fxNoise(fxP * 13.0 - vec2(fxT * 0.3, -fxT * 0.45));
  float fxFoam = smoothstep(0.075, 0.0, fxD) * (0.55 + 0.45 * fxN2);
  diffuseColor.rgb *= 0.86 + 0.24 * fxN1;
  diffuseColor.rgb += vec3(0.09, 0.13, 0.15) * max(fxRing, 0.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.99, 1.0), fxFoam * 0.85);
  diffuseColor.a = max(diffuseColor.a, fxFoam);`,
    tilt: `
  normal = normalize(normal + vec3((fxN1 - 0.5) * 0.3, (fxN2 - 0.5) * 0.3, 0.0) + vec3(normalize(fxAway + 1e-5) * fxRing * 0.45, 0.0));`,
    light: `
  float fxG = fxNoise(fxP * 36.0 + vec2(fxT * 0.9, -fxT * 0.7)) * fxNoise(fxP * 27.0 - vec2(fxT * 0.6, fxT * 0.8));
  totalEmissiveRadiance += vec3(1.0, 0.97, 0.88) * smoothstep(0.6, 0.82, fxG) * 0.7;`,
  },
  stream: {
    vertex: `
  transformed += objectNormal * sin(uv.y * 28.0 + uFxTime * 9.0) * 0.003;`,
    colour: `
  float fxFlow = 1.0 - vFxUv.y;
  float fxEdge = smoothstep(0.0, 0.22, vFxUv.x) * smoothstep(1.0, 0.78, vFxUv.x);
  vec2 fxQ = vec2(vFxUv.x * 5.0, fxFlow * 4.0 - uFxTime * 2.6);
  float fxS = fxNoise(fxQ) * 0.6 + fxNoise(fxQ * vec2(2.3, 1.7) + 4.1) * 0.4;
  float fxStreak = smoothstep(0.42, 0.85, fxS);
  float fxFoot = smoothstep(0.82, 1.0, fxFlow);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), fxStreak * 0.6 + fxFoot * 0.4);
  diffuseColor.a = clamp(diffuseColor.a * fxEdge * (0.5 + 0.8 * fxStreak + 0.4 * fxFoot), 0.0, 0.95);`,
    light: `
  totalEmissiveRadiance += vec3(0.55, 0.75, 0.85) * fxStreak * 0.22;`,
  },
  foam: {
    vertex: `
  transformed.y += (1.0 - uv.y) * 0.014 * sin(uFxTime * 9.0 + uv.x * 18.85);`,
    colour: `
  float fxH = 1.0 - vFxUv.y;
  float fxC = fxNoise(vec2(vFxUv.x * 9.0, fxH * 3.0 - uFxTime * 3.5));
  diffuseColor.a *= smoothstep(1.0, 0.3, fxH) * smoothstep(0.25, 0.6, fxC);`,
  },
  droplets: {
    head: "varying float vFxAge;\n",
    vertex: `
  {
    float fxPh = uv.x;
    float fxSize = 1.0 - uv.y;
    float fxUp = (0.85 + 0.6 * fract(fxPh * 5.13)) * (0.6 + 0.6 * fxSize);
    float fxFly = 2.0 * fxUp / 9.8;
    vFxAge = fract(uFxTime / fxFly + fxPh * 7.0);
    float fxTt = vFxAge * fxFly;
    float fxAng = fxPh * 81.68;
    float fxOut = (0.15 + 0.3 * fract(fxPh * 3.7)) * (0.5 + 0.5 * fxSize);
    transformed.x += cos(fxAng) * fxOut * fxTt;
    transformed.z += sin(fxAng) * fxOut * fxTt;
    transformed.y += fxUp * fxTt - 4.9 * fxTt * fxTt;
  }`,
    colour: `
  diffuseColor.a *= sin(vFxAge * 3.14159);`,
  },
};

function waterFx(material) {
  const d = material.userData || {};
  const e = effects[d.fx];
  if (!e || d.fxOn) return;
  d.fxOn = true;
  const own = e.uniforms ? e.uniforms(d) : {};
  const head = NOISE + (e.head || "");
  material.onBeforeCompile = function (shader) {
    shader.uniforms.uFxTime = wind;
    Object.assign(shader.uniforms, own);
    shader.vertexShader = head + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vFxUv = uv;" + (e.vertex || ""));
    let f = head + shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>" + (e.colour || ""));
    if (e.tilt) f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + e.tilt);
    if (e.light) f = f.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>" + e.light);
    shader.fragmentShader = f;
  };
  material.customProgramCacheKey = () => "waterfx:" + d.fx;
  material.needsUpdate = true;
}

export function addWaterFx(group) {
  group.traverse(function (o) {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) waterFx(m);
  });
  return group;
}

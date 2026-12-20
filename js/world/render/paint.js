// Sunrise World: the painted ground (docs/WORLD-PLAN.md, section 52)
//
// The ground isn't flat colour: three little pictures, painted in code
// when World opens (so the same on every device, and nothing to download),
// laid across the land and blended on the graphics card:
//   grass: brushy strokes, light and dark (it shades the ground's own colour)
//   bare:  dirt with pebbles and speckles (paths, sand, soil)
//   rock:  layered stone with cracks and a little moss (steep slopes)
// paintGround(material, { rock }) puts them on a ground material. The
// geometry has a "bare" number at each point: 0 grass, 1 bare ground, 2
// plain (paving, floors: only the colour). The edge between grass and bare
// ground is made uneven, so paths have soft, natural edges.
// softHaze() makes the fog start softly close by: far things paler and warmer.
import * as THREE from "../../vendor/three/three.module.js";
import { randomFrom } from "../util/random.js";

const SIZE = 256;
function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  return c;
}
// (draw something nine times, once in each neighbouring copy: the picture tiles with no seams)
function wrapped(fn) {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) fn(dx, dy);
}
const rgb = (r, g, b, a) => "rgba(" + Math.round(r) + "," + Math.round(g) + "," + Math.round(b) + "," + a + ")";
// (soft light and dark patches: the big shapes under the brush strokes)
function blotches(ctx, rand, n, light, dark) {
  for (let k = 0; k < n; k++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 18 + rand() * 46;
    const c = rand() < 0.5 ? light : dark;
    wrapped(function (dx, dy) {
      const g = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      g.addColorStop(0, c);
      g.addColorStop(1, "rgba(128,128,128,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    });
  }
}
// (a shading picture: every colour's average brought back to the middle, so it shades without tinting)
function balance(ctx) {
  const img = ctx.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  const sum = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += d[i + c];
  const k = sum.map((s) => 128 / (s / (d.length / 4)));
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * k[c]);
  ctx.putImageData(img, 0, 0);
}

function paintGrass() {
  const c = canvas();
  const ctx = c.getContext("2d");
  const rand = randomFrom(11);
  ctx.fillStyle = "rgb(128,128,128)";
  ctx.fillRect(0, 0, SIZE, SIZE);
  blotches(ctx, rand, 46, "rgba(170,190,120,0.3)", "rgba(50,72,70,0.32)");
  ctx.lineCap = "round";
  // (blades in little clumps, each clump leaning its own way: brush strokes)
  for (let clump = 0; clump < 520; clump++) {
    const cx = rand() * SIZE;
    const cy = rand() * SIZE;
    const lean = rand() * Math.PI * 2;
    const roll = rand();
    // (sunny blades, shadowed ones between the clumps, and now and then a bright one)
    const tone = roll < 0.46 ? [122 + rand() * 34, 150 + rand() * 34, 84 + rand() * 24] : roll < 0.93 ? [42 + rand() * 24, 64 + rand() * 24, 60 + rand() * 18] : [176, 192, 122];
    for (let b = 0; b < 6; b++) {
      const x = cx + (rand() - 0.5) * 7;
      const y = cy + (rand() - 0.5) * 7;
      const a = lean + (rand() - 0.5) * 0.9;
      const len = 3 + rand() * 7;
      ctx.lineWidth = 1.1 + rand() * 1.6;
      ctx.strokeStyle = rgb(tone[0] + (rand() - 0.5) * 16, tone[1] + (rand() - 0.5) * 16, tone[2] + (rand() - 0.5) * 12, 0.55);
      wrapped(function (dx, dy) {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + dy);
        ctx.lineTo(x + dx + Math.cos(a) * len, y + dy + Math.sin(a) * len);
        ctx.stroke();
      });
    }
  }
  balance(ctx);
  return c;
}

function paintBare() {
  const c = canvas();
  const ctx = c.getContext("2d");
  const rand = randomFrom(23);
  ctx.fillStyle = "rgb(128,128,128)";
  ctx.fillRect(0, 0, SIZE, SIZE);
  blotches(ctx, rand, 40, "rgba(170,160,140,0.3)", "rgba(80,74,70,0.28)");
  // (speckles of grit)
  for (let k = 0; k < 4200; k++) {
    const v = rand() < 0.5 ? 80 + rand() * 30 : 165 + rand() * 40;
    ctx.fillStyle = rgb(v, v * 0.97, v * 0.92, 0.4);
    ctx.fillRect(rand() * SIZE, rand() * SIZE, 1 + rand(), 1 + rand());
  }
  // (little pebbles: lit on top, a shadow under)
  for (let k = 0; k < 240; k++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 1.2 + rand() * 2.6;
    const v = 165 + rand() * 45;
    wrapped(function (dx, dy) {
      ctx.fillStyle = "rgba(60,54,50,0.45)";
      ctx.beginPath();
      ctx.ellipse(x + dx + 0.8, y + dy + 1, r, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgb(v, v * 0.96, v * 0.9, 0.85);
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, r, r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  balance(ctx);
  return c;
}

function paintRock() {
  // (weathered stone: soft patches of lighter and darker grey-brown, short
  // cracks going every way, moss in the hollows, a fine grain. No layers:
  // repeated lines across a whole cliff look made, not natural)
  const c = canvas();
  const ctx = c.getContext("2d");
  const rand = randomFrom(37);
  ctx.fillStyle = "#857a76";
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let k = 0; k < 70; k++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 10 + rand() * 34;
    const v = 0.82 + rand() * 0.3;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(134 * v, 123 * v, 118 * v, 0.55));
    g.addColorStop(1, rgb(134 * v, 123 * v, 118 * v, 0));
    ctx.fillStyle = g;
    wrapped((dx, dy) => ctx.fillRect(x - r + dx, y - r + dy, r * 2, r * 2));
  }
  // (cracks: short, branching, any way)
  ctx.lineCap = "round";
  for (let k = 0; k < 22; k++) {
    let x = rand() * SIZE;
    let y = rand() * SIZE;
    let a = rand() * 6.28;
    const pts = [[x, y]];
    for (let n = 0; n < 4 + Math.floor(rand() * 4); n++) {
      a += (rand() - 0.5) * 1.4;
      pts.push([(x += Math.cos(a) * (4 + rand() * 7)), (y += Math.sin(a) * (4 + rand() * 7))]);
    }
    ctx.lineWidth = 0.8 + rand() * 1.2;
    ctx.strokeStyle = "rgba(60,52,52,0.5)";
    wrapped(function (dx, dy) {
      ctx.beginPath();
      pts.forEach(([px, py], n) => ctx[n ? "lineTo" : "moveTo"](px + dx, py + dy));
      ctx.stroke();
    });
    // (the light on one side of the crack)
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = "rgba(200,190,182,0.35)";
    wrapped(function (dx, dy) {
      ctx.beginPath();
      pts.forEach(([px, py], n) => ctx[n ? "lineTo" : "moveTo"](px + dx + 1.2, py + dy + 1.2));
      ctx.stroke();
    });
  }
  // (moss in soft patches)
  for (let k = 0; k < 14; k++) {
    const x = rand() * SIZE;
    const y = rand() * SIZE;
    const r = 8 + rand() * 18;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(104,132,72,0.45)");
    g.addColorStop(1, "rgba(104,132,72,0)");
    ctx.fillStyle = g;
    wrapped((dx, dy) => ctx.fillRect(x - r + dx, y - r + dy, r * 2, r * 2));
  }
  // (grain)
  for (let k = 0; k < 3000; k++) {
    const v = rand() < 0.5 ? 92 : 180;
    ctx.fillStyle = rgb(v, v * 0.95, v * 0.93, 0.18);
    ctx.fillRect(rand() * SIZE, rand() * SIZE, 1.5, 1.5);
  }
  return c;
}

let made = null;
export function groundPictures() {
  if (made) return made;
  const texture = function (c, colour) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return t;
  };
  made = { grass: texture(paintGrass()), bare: texture(paintBare()), rock: texture(paintRock(), true) };
  return made;
}

// The pictures on a ground material (shader code added to its own; with patch() from engine3d.js)
// The storybook ground (docs/SUNRISE_NATURE_RENDERING.md section 3; for now only
// in the Nature preview, set by its theme): big soft patches of olive,
// yellow-green and forest green; moss and dark wet soil by the water; drier
// grass and bare soil on slopes; lighter, more olive higher up; softer contrast
export const storyGround = { value: 0 };
// (My Land's colour presets: the grass picture's light and dark clumps gentler, so muted greens aren't blotchy)
export const softGround = { value: 0 };
// (Lantern Cove's lawn, its brief's section 02 (docs/design/lantern-cove/section-02/brief.md): below)
export const coveGround = { value: 0 };
// The far-off lawn (docs/ASSET_GUIDELINES.md section 9, rule 9; how games do it: Breath of the Wild's ground tinted to its
// grass, Unreal's landscape turning the grass's colour further off, Ghost of Tsushima's field a terrain texture past its
// grass): where the tufts thin out, the lawn takes on their colour and soft tuft-sized clumps, so a field reads as grass
// with or without them and where they end can't be seen. Set by view.js each picture: you (scene), band (x: all tufts
// to here, y: from here only the far ones, z: none past here), tint (the tufts' colour over the lawn's, each channel), on
export const lawn = { you: { value: new THREE.Vector3() }, band: { value: new THREE.Vector3(10, 30, 60) }, tint: { value: new THREE.Vector3(1, 1, 1) }, on: { value: 0 } };
// (its colours as shades of its olive lawn (#919F60), worked out in linear light: sage #879C70, light tips #ADBA72;
// and the warm earth, #B49A75, as it is)
const lin = (h) => [16, 8, 0].map((sh) => { const c = ((h >> sh) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const vec = (a) => "vec3(" + a.map((v) => v.toFixed(4)).join(", ") + ")";
const OLIVE = lin(0x919f60);
const ratio = (h) => vec(lin(h).map((v, k) => v / OLIVE[k]));
const COVE = { sage: ratio(0x879c70), tips: ratio(0xadba72), earth: vec(lin(0xb49a75)), damp: vec(lin(0xc39c78)) };
export function paintShader(rock) {
  const p = groundPictures();
  return function (shader) {
    shader.uniforms.uStory = storyGround;
    shader.uniforms.uSoft = softGround;
    shader.uniforms.uCove = coveGround;
    shader.uniforms.paintGrass = { value: p.grass };
    shader.uniforms.paintBare = { value: p.bare };
    shader.uniforms.paintRock = { value: p.rock };
    shader.uniforms.uLawnYou = lawn.you;
    shader.uniforms.uLawnBand = lawn.band;
    shader.uniforms.uLawnTint = lawn.tint;
    shader.uniforms.uLawnOn = lawn.on;
    shader.vertexShader =
      "attribute float bare;\nvarying float vBare;\nvarying vec3 vPaintAt;\nvarying vec3 vPaintUp;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vBare = bare;\n  vPaintAt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vPaintUp = normalize(mat3(modelMatrix) * objectNormal);",
      );
    shader.fragmentShader =
      "uniform vec3 uLawnYou;\nuniform vec3 uLawnBand;\nuniform vec3 uLawnTint;\nuniform float uLawnOn;\n" +
      "uniform float uStory;\nuniform float uSoft;\nuniform float uCove;\nuniform sampler2D paintGrass;\nuniform sampler2D paintBare;\nuniform sampler2D paintRock;\nvarying float vBare;\nvarying vec3 vPaintAt;\nvarying vec3 vPaintUp;\n" +
      "float paintHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n" +
      "float paintNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(paintHash(i), paintHash(i + vec2(1.0, 0.0)), f.x), mix(paintHash(i + vec2(0.0, 1.0)), paintHash(i + vec2(1.0, 1.0)), f.x), f.y); }\n" +
      shader.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.5, coveDamp);").replace(
        "#include <color_fragment>",
        `#include <color_fragment>
  float coveDamp = 0.0; // (Lantern Cove: damp sand, a soft sheen (the roughness, below))
  {
    vec2 at = vPaintAt.xz;
    float wobble = paintNoise(at * 0.55) * 0.6 + paintNoise(at * 1.7) * 0.4;
    // (grass to bare ground: an uneven, soft edge, not along the tiles)
    float bareness = smoothstep(0.32, 0.68, min(vBare, 1.0) + (wobble - 0.5) * 0.6);
    vec3 grass = texture2D(paintGrass, at * 0.21).rgb * 2.0;
    grass *= mix(vec3(1.0), texture2D(paintGrass, at * 0.057 + 0.37).rgb * 2.0, 0.45); // (bigger, so it doesn't repeat)
    vec3 dirt = texture2D(paintBare, at * 0.29).rgb * 2.0;
    grass = pow(grass, vec3(mix(1.35, 1.12, max(uStory, uSoft)))); // (deeper shadows between the clumps; softer in the storybook look and the presets)
    grass = mix(grass, vec3(1.0), uSoft * 0.35); // (a preset: gentler clumps)
    float cove = step(0.5, uCove);
    // (Lantern Cove: low-contrast brush marks, a little clearer close by, fading into the lawn's colour further off: no
    // dark specks, no glitter when moving)
    grass = mix(grass, vec3(1.0), cove * mix(0.3, 0.72, smoothstep(6.0, 40.0, length(vViewPosition))));
    vec3 shade = mix(grass, dirt, bareness);
    diffuseColor.rgb *= mix(shade, vec3(1.0), clamp(vBare - 1.0, 0.0, 1.0));
    if (uStory > 0.5 && vBare < 0.99) {
      float lush = 1.0 - bareness;
      // (big soft patches: olive, yellow-green, forest green)
      float big = paintNoise(at * 0.018) * 0.65 + paintNoise(at * 0.061 + 7.0) * 0.35;
      vec3 tint = mix(vec3(0.86, 0.95, 0.72), vec3(0.78, 1.0, 0.74), smoothstep(0.3, 0.7, big));
      tint = mix(tint, vec3(0.74, 0.92, 0.80), smoothstep(0.62, 0.85, paintNoise(at * 0.03 + 3.0)));
      diffuseColor.rgb *= mix(vec3(1.0), tint, lush);
      // (by the water: moss, then dark wet soil right at the edge)
      float damp = (1.0 - smoothstep(0.25, 1.6, vPaintAt.y)) * (1.0 - cove); // (not on Lantern Cove: its lawns are low, all of them would be mossy)
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.92, 0.70), damp * 0.6 * lush);
      // (higher up: lighter and more olive)
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 1.04, 0.9), smoothstep(4.0, 12.0, vPaintAt.y) * lush);
    }
    if (uLawnOn > 0.5 && cove < 0.5) {
      // (the far-off lawn: the tufts' colour, and soft darker and lighter clumps about a tuft across, coming in as they
      // thin out; the clumps quieter far off, where they'd be smaller than a pixel and shimmer)
      float lush = 1.0 - bareness;
      float d = distance(vPaintAt.xz, uLawnYou.xz);
      float far = smoothstep(uLawnBand.x, uLawnBand.y, d);
      float clumps = paintNoise(at * 2.3) * 0.6 + paintNoise(at * 5.1 + 3.0) * 0.4;
      float contrast = 1.0 - smoothstep(uLawnBand.z * 0.6, uLawnBand.z * 1.2, d);
      vec3 tufty = uLawnTint * mix(1.0, mix(0.84, 1.12, clumps), contrast);
      diffuseColor.rgb *= mix(vec3(1.0), tufty, far * 0.8 * lush);
    }
    if (cove > 0.5) {
      // Lantern Cove's lawn: colour at three sizes, softly joined (no stripes, no painted shadows)
      float lush = 1.0 - bareness;
      // (4 to 9 m: broad olive and sage areas, their edges wandering, following the slopes)
      vec2 w = at + (vec2(paintNoise(at * 0.07), paintNoise(at * 0.07 + 11.0)) - 0.5) * 10.0 + vPaintAt.y * 3.0;
      float broad = paintNoise(w * 0.16) * 0.6 + paintNoise(w * 0.31 + 5.0) * 0.4;
      vec3 tint = mix(vec3(1.0), ${COVE.sage}, smoothstep(0.45, 0.72, broad) * 0.6);
      tint = mix(tint, ${COVE.tips}, smoothstep(0.64, 0.86, paintNoise(w * 0.11 + 21.0)) * 0.35);
      // (0.4 to 1.5 m: broken patches of lighter tips and cooler green, quiet ground between)
      float mid = paintNoise(at * 1.3 + 3.0) * 0.65 + paintNoise(at * 2.9 + 8.0) * 0.35;
      float gate = smoothstep(0.42, 0.68, paintNoise(at * 0.33 + 17.0));
      tint *= mix(vec3(1.0), ${COVE.tips}, smoothstep(0.6, 0.78, mid) * gate * 0.45);
      tint *= mix(vec3(1.0), ${COVE.sage}, smoothstep(0.4, 0.24, mid) * (1.0 - gate) * 0.35);
      diffuseColor.rgb *= mix(vec3(1.0), tint, lush);
      // (where the lawn meets a path or paving: little irregular bites of warm earth, 3 to 12 cm; not by the sand
      // (pale: the grass just thins out there))
      float edge = clamp(bareness * (1.0 - bareness) * 4.0, 0.0, 1.0);
      float sandy = smoothstep(0.35, 0.5, dot(vColor.rgb, vec3(0.3, 0.5, 0.2)));
      float bite = smoothstep(0.7, 0.78, paintNoise(at * 10.0 + 31.0) * 0.7 + paintNoise(at * 23.0) * 0.3) * edge * (1.0 - sandy);
      diffuseColor.rgb = mix(diffuseColor.rgb, ${COVE.earth} * (0.85 + 0.3 * dirt.r), bite * 0.85);
    }
    if (cove > 0.5) {
      // Lantern Cove's beaches (its brief's section 03): dry sand matte, softly mottled, broad soft strokes and a few
      // low-contrast flecks; a broken strip of damp sand where the last wave went back, a soft sheen on it; under the
      // water, warm sand showing through, a little darker deeper down (the water's colour takes over)
      float sand = smoothstep(0.35, 0.5, dot(vColor.rgb, vec3(0.3, 0.5, 0.2))) * bareness;
      if (sand > 0.001) {
        diffuseColor.rgb /= mix(vec3(1.0), dirt, 0.55 * sand); // (the grit and pebbles' contrast more than halved)
        vec2 r = vec2(at.x * 0.8 + at.y * 0.6, at.y * 0.8 - at.x * 0.6);
        diffuseColor.rgb *= mix(1.0, 0.96 + 0.07 * paintNoise(r * vec2(0.35, 1.6)) + 0.03 * paintNoise(at * 0.12 + 9.0), sand);
        float y = vPaintAt.y + (wobble - 0.5) * 0.035;
        float damp = (1.0 - smoothstep(-0.005, 0.045, y)) * smoothstep(-0.12, -0.04, vPaintAt.y) * mix(0.75, 1.0, smoothstep(0.3, 0.6, paintNoise(at * 0.9 + 4.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${COVE.damp} * (0.94 + 0.12 * dirt.g), damp * 0.8 * sand);
        coveDamp = damp * sand;
        float under = smoothstep(-0.04, -0.12, vPaintAt.y);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.8, 0.8, 0.72) * mix(1.0, 0.7, smoothstep(-0.1, -1.6, vPaintAt.y)), under * sand); // (warm sand under the water, a little darker deeper down)
      }
    }
    if (uStory > 0.5 && cove < 0.5) {
      // (at the water's edge and under the water: dark wet soil and pebbles, so
      // the water looks deep and clear, not milky over pale sand)
      float wet = 1.0 - smoothstep(-0.1, 0.32, vPaintAt.y + (wobble - 0.5) * 0.2);
      vec3 bed = dirt * mix(vec3(0.42, 0.36, 0.30), vec3(0.30, 0.30, 0.26), smoothstep(-0.1, -0.8, vPaintAt.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, bed, wet * 0.9);
    }
    ${
      rock
        ? `// (steep slopes: bare weathered rock; on the side it faces)
    vec3 up = normalize(vPaintUp);
    if (uStory > 0.5) {
      // (fairly steep: drier grass with soil showing through, before the rock)
      float bank = (1.0 - smoothstep(0.86, 0.95, up.y + (wobble - 0.5) * 0.1)) * (1.0 - bareness);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * vec3(1.06, 1.0, 0.84), dirt * vec3(0.5, 0.4, 0.28), smoothstep(0.55, 0.85, wobble)), bank * 0.3);
    }
    float rocky = 1.0 - smoothstep(0.74, 0.86, up.y + (wobble - 0.5) * 0.08); // (only the really steep ground: from about 35 degrees)
    if (rocky > 0.001) {
      vec3 side = abs(up);
      float across = side.z / (side.x + side.z + 0.0001);
      vec3 stone = mix(texture2D(paintRock, vec2(vPaintAt.z, -vPaintAt.y) * 0.22).rgb, texture2D(paintRock, vec2(vPaintAt.x, -vPaintAt.y) * 0.22).rgb, across);
      diffuseColor.rgb = mix(diffuseColor.rgb, stone, rocky);
    }`
        : ""
    }
  }`,
      );
  };
}

// The haze: fog that starts softly close by (a meadow's far side a little
// paler and warmer, far mountains more), then the fog as before, to the
// far-off land's edge
let hazed = false;
export function softHaze() {
  if (hazed) return;
  hazed = true;
  THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace(
    "float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );",
    "float fogFactor = max( smoothstep( fogNear, fogFar, vFogDepth ), 0.36 * ( 1.0 - exp( - max( vFogDepth - 12.0, 0.0 ) / ( fogFar * 0.45 + 1.0 ) ) ) );",
  );
}

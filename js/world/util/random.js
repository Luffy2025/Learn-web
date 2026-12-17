// Sunrise World: random numbers and noise from a seed, the same every time
// (docs/WORLD-ARCHITECTURE.md: util, the bottom layer; plain JavaScript, no
// Three.js, no DOM, so it runs in Node).
//
// Each one here is different maths on purpose: land, plants and paint were
// made with them, and changing any of them would change every island and
// the big world. Never swap one for another; add a new one instead.

// Random numbers from a seed, 0 … 1 (mulberry32): the same list every time
export function randomFrom(seed) {
  let r = seed >>> 0;
  return function () {
    r = (r + 0x6d2b79f5) >>> 0;
    let t = r;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A little random, 0 … 1 (a simple LCG; seed 0 counts as 1): nature's
// plants and the kits' details were placed with this one
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// A tile's own whole number (0 … 2³²−1) from where it is and a seed
export function hash32(x, z, seed) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
// …and as 0 … 1
export const hash01 = (x, z, seed) => hash32(x, z, seed) / 4294967296;

// (a seed and a number: another seed)
export const mix = (seed, n) => {
  let h = Math.imul((seed >>> 0) ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};

// Soft noise for a seed (smooth slopes, not squares): -0.5 … 0.5, mostly
// near 0. (My Land's island maker and the Explore world. The big world's own
// noise is in terrain.js: different maths, its land was made with it.)
export function noiseFrom(seed) {
  const s = seed >>> 0;
  const GX = [1, -1, 0, 0, 0.7071, -0.7071, 0.7071, -0.7071];
  const GZ = [0, 0, 1, -1, 0.7071, 0.7071, -0.7071, -0.7071];
  const grad = function (xi, zi, fx, fz) {
    const g = hash32(xi, zi, s) % 8;
    return GX[g] * fx + GZ[g] * fz;
  };
  const one = function (x, z) {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    const fx = x - xi;
    const fz = z - zi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const a = grad(xi, zi, fx, fz);
    const b = grad(xi + 1, zi, fx - 1, fz);
    const c = grad(xi, zi + 1, fx, fz - 1);
    const d = grad(xi + 1, zi + 1, fx - 1, fz - 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return function (x, z, size, octaves, shift) {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    let f = 1 / size;
    for (let o = 0; o < octaves; o++) {
      sum += one(x * f + shift + o * 17.31, z * f - shift - o * 9.17) * amp;
      total += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / total;
  };
}

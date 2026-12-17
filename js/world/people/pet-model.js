// Sunrise World: pets (docs/WORLD-PLAN.md, phase 9)
//
// A cat, a dog or a bunny, made in code, that follows you about: it
// trots after you (and catches up if you go far, like through a portal),
// wags or twitches when you stop, and sits when you sit. Pick one in Your
// look (worlds.settings.avatar.pet); people on the island with you see it.
//   const pet = makePet("cat") → { object, tick(dt, owner, groundAt) }
//   owner: { x, y, z, face, sitting }

import { THREE } from "../render/engine3d.js";

export const petKinds = [
  { id: "cat", name: "Cat" },
  { id: "dog", name: "Dog" },
  { id: "bunny", name: "Bunny" },
];
export const isPet = (id) => petKinds.some((p) => p.id === id);

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
export function makePet(kind) {
  const object = new THREE.Group();
  const body = new THREE.Group(); // (what bobs and sits)
  object.add(body);
  const legs = [];
  let tail = null;
  const ball = (r, material, x, y, z, sx, sy, sz) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), material);
    m.position.set(x, y, z);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true;
    body.add(m);
    return m;
  };
  const colours = { cat: [0xf08c00, 0xfff4e6], dog: [0xa0632d, 0xf3d9b1], bunny: [0xf8f9fa, 0xffc9de] }[kind] || [0xf08c00, 0xffffff];
  const fur = mat(colours[0]);
  const light = mat(colours[1]);
  const black = mat(0x222222);
  const pink = mat(0xff8fab);
  // body and head
  ball(0.2, fur, 0, 0.3, 0, 1, 0.85, kind === "bunny" ? 1.1 : 1.45);
  ball(0.15, fur, 0, 0.5, 0.25);
  ball(0.025, black, -0.06, 0.54, 0.38);
  ball(0.025, black, 0.06, 0.54, 0.38);
  ball(0.022, pink, 0, 0.49, 0.4);
  if (kind === "dog") ball(0.08, light, 0, 0.46, 0.37, 1, 0.8, 1.2); // (a snout)
  // ears
  if (kind === "cat")
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.11, 4), fur);
      ear.position.set(s * 0.08, 0.65, 0.23);
      body.add(ear);
    }
  if (kind === "dog")
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.03), light);
      ear.position.set(s * 0.14, 0.5, 0.24);
      ear.rotation.z = s * 0.3;
      body.add(ear);
    }
  if (kind === "bunny")
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 4, 8), fur);
      ear.position.set(s * 0.06, 0.74, 0.22);
      ear.rotation.z = s * 0.15;
      body.add(ear);
      const inside = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.13, 4, 6), pink);
      inside.position.set(s * 0.06, 0.74, 0.245);
      inside.rotation.z = s * 0.15;
      body.add(inside);
    }
  // legs
  for (const [x, z] of [[-0.1, 0.15], [0.1, 0.15], [-0.1, -0.15], [0.1, -0.15]]) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.2, z);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.2, 6), fur);
    m.position.y = -0.1;
    m.castShadow = true;
    leg.add(m);
    body.add(leg);
    legs.push(leg);
  }
  // tail
  tail = new THREE.Group();
  tail.position.set(0, 0.36, -0.27);
  const tailShape = kind === "bunny" ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), light) : new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, kind === "cat" ? 0.3 : 0.18, 6), fur);
  tailShape.position.y = kind === "bunny" ? 0 : 0.12;
  tail.add(tailShape);
  tail.rotation.x = kind === "bunny" ? 0 : -0.5;
  body.add(tail);
  object.scale.setScalar(0.9);

  const at = new THREE.Vector3();
  let face = 0;
  let placed = false;
  let walk = 0;
  let sit = 0;
  return {
    object,
    kind,
    at: () => at.clone(),
    // Each picture: come after your person (behind them, a little to the side)
    tick(dt, owner, groundAt) {
      const behind = { x: owner.x - Math.sin(owner.face) * 0.75 + Math.cos(owner.face) * 0.45, z: owner.z - Math.cos(owner.face) * 0.75 - Math.sin(owner.face) * 0.45 };
      const dx = behind.x - at.x;
      const dz = behind.z - at.z;
      const far = Math.hypot(dx, dz);
      if (!placed || far > 7) {
        // (first time, or very far: there in a hop)
        at.set(behind.x, owner.y, behind.z);
        placed = true;
      } else if (far > 0.2) {
        const step = Math.min(far, Math.min(6, far * 3) * dt);
        at.x += (dx / far) * step;
        at.z += (dz / far) * step;
        face = Math.atan2(dx, dz);
        walk += dt * 14;
      }
      const ground = groundAt ? groundAt(at.x, at.z) : null;
      at.y += ((ground === null ? owner.y : ground) - at.y) * Math.min(1, dt * 10);
      const moving = far > 0.2;
      sit += ((owner.sitting && !moving ? 1 : 0) - sit) * Math.min(1, dt * 6);
      for (let n = 0; n < 4; n++) legs[n].rotation.x = moving ? Math.sin(walk + (n % 2 ? Math.PI : 0)) * 0.6 : 0;
      body.position.y = moving ? Math.abs(Math.sin(walk)) * 0.04 : -sit * 0.1;
      body.rotation.x = -sit * 0.25;
      tail.rotation.z = moving ? 0 : Math.sin(performance.now() / 180) * 0.4;
      object.position.copy(at);
      let d = face - object.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      object.rotation.y += d * Math.min(1, dt * 8);
    },
    stop() {
      object.removeFromParent();
    },
  };
}

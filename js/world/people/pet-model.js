// Sunrise World: pets (docs/WORLD-PLAN.md, phase 9)
//
// A cat, a dog or a bunny, made in code, that follows you about: it
// trots after you (and catches up if you go far, like through a portal),
// wags or twitches when you stop, and sits when you sit. Pick one in Your
// look (worlds.settings.avatar.pet); people on the island with you see it.
//   const pet = makePet("cat") → { object, tick(dt, owner, groundAt) }
//   owner: { x, y, z, face, sitting }

import { THREE } from "../render/engine3d.js";
import { PET_FIXED, PET_SCALE, PET_TAIL, petColour, petParts, petTailTilt } from "./pet-shapes.js";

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
  // (its shapes and colours: pet-shapes.js's numbers, shared with the farm's postcards)
  const mats = { fur: mat(petColour(kind, "fur")), light: mat(petColour(kind, "light")), black: mat(PET_FIXED.black), pink: mat(PET_FIXED.pink) };
  const geometryOf = (p) => {
    const z = p.size;
    if (p.shape === "ball") return new THREE.IcosahedronGeometry(z.r, 1);
    if (p.shape === "cone") return new THREE.ConeGeometry(z.r, z.h, z.sides);
    if (p.shape === "box") return new THREE.BoxGeometry(z.w, z.h, z.d);
    if (p.shape === "capsule") return new THREE.CapsuleGeometry(z.r, z.length, 4, z.sides);
    return new THREE.CylinderGeometry(z.top, z.bottom, z.h, z.sides);
  };
  tail = new THREE.Group();
  tail.position.set(PET_TAIL.at[0], PET_TAIL.at[1], PET_TAIL.at[2]);
  tail.rotation.x = petTailTilt(kind);
  body.add(tail);
  for (const p of petParts(kind)) {
    const m = new THREE.Mesh(geometryOf(p), mats[p.colour]);
    m.rotation.set(p.turn[0], p.turn[1], p.turn[2]);
    m.scale.set(p.scale[0], p.scale[1], p.scale[2]);
    if (p.shape === "ball" || p.shape === "cylinder") m.castShadow = true;
    if (p.part === "leg") {
      // (a leg turns at its hip)
      const leg = new THREE.Group();
      leg.position.set(p.hip[0], p.hip[1], p.hip[2]);
      m.position.set(p.at[0] - p.hip[0], p.at[1] - p.hip[1], p.at[2] - p.hip[2]);
      leg.add(m);
      body.add(leg);
      legs.push(leg);
    } else if (p.part === "tail") {
      m.position.set(p.at[0], p.at[1], p.at[2]);
      m.castShadow = false;
      tail.add(m);
    } else {
      m.position.set(p.at[0], p.at[1], p.at[2]);
      body.add(m);
    }
  }
  object.scale.setScalar(PET_SCALE);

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

// Sunrise World: being on an island together (docs/WORLD-PLAN.md, phase 8)
//
// Everyone on the island (up to 8) sees everyone else: their avatar, in
// their own look, with their name over their head, walking, running,
// jumping and sitting where they really are (a few times a second over a
// live channel, smoothed in between), and their gestures (a move and a
// little picture over their head: 👋 🎉 ✨ ❤️ 😂).
//   const together = startTogether(shown, { assetsBase, makeAvatar })
//   together.people(list) · together.moved(p) · together.gesture(p) · together.bubble(root, g)

import { THREE } from "../../render/engine3d.js";

export const MOST_PEOPLE = 8;
export const gestures = [
  { id: "hi", emoji: "👋", words: "Hi!", move: "Interact" },
  { id: "yay", emoji: "🎉", words: "Yay!", move: "Cheer" },
  { id: "magic", emoji: "✨", words: "Magic", move: "Spellcast_Raise" },
  { id: "love", emoji: "❤️", words: "Love it", move: "Cheer" },
  { id: "haha", emoji: "😂", words: "Ha ha", move: "Interact" },
  { id: "music", emoji: "🎵", words: "La la", move: "Spellcast_Raise" },
];
// (the moves someone can be in: nothing else gets played)
const moves = new Set(["Idle", "Walking_A", "Running_A", "Jump_Idle", "Jump_Land", "Sit_Chair_Down", "Sit_Chair_Idle", "Sit_Chair_StandUp", "Sit_Floor_Down", "Sit_Floor_Idle", "Sit_Floor_StandUp", "Cheer", "Interact", "Spellcast_Raise"]);

// A little picture that always faces you: a name, or a gesture
function label(text, emoji) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = emoji ? 128 : 64;
  const p = c.getContext("2d");
  if (emoji) {
    p.font = "96px system-ui, 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    p.textAlign = "center";
    p.textBaseline = "middle";
    p.fillText(emoji, 128, 68);
  } else {
    p.font = "700 30px system-ui, sans-serif";
    const w = Math.min(248, p.measureText(text).width + 28);
    p.fillStyle = "rgba(59, 42, 38, 0.78)";
    if (p.roundRect) {
      p.beginPath();
      p.roundRect(128 - w / 2, 8, w, 48, 24);
      p.fill();
    } else p.fillRect(128 - w / 2, 8, w, 48);
    p.fillStyle = "white";
    p.textAlign = "center";
    p.textBaseline = "middle";
    p.fillText(text, 128, 33, 236);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true }));
  s.scale.set(emoji ? 0.9 : 1.0, emoji ? 0.45 : 0.25, 1);
  return s;
}
// A gesture's picture over someone's head, for a few seconds
export function bubble(root, g) {
  const gesture = gestures.find((x) => x.id === g);
  if (!gesture || !root) return;
  const old = root.getObjectByName("gestureBubble");
  if (old) root.remove(old);
  const s = label("", gesture.emoji);
  s.name = "gestureBubble";
  s.position.set(0, 1.95, 0);
  root.add(s);
  setTimeout(() => s.parent && s.parent.remove(s), 2600);
}

export function startTogether(shown, o) {
  const people = new Map(); // id → { me (avatar), target, name }
  let stopped = false;
  const add = async function (p) {
    const person = { name: p.name || "Someone", look: p.look, target: null, me: null, loading: true };
    // (where they were when they came: shown straight away, before they move)
    const s = p.spot;
    if (s && [s.x, s.y, s.z, s.f].every(Number.isFinite)) person.target = { x: s.x, y: s.y, z: s.z, f: s.f, a: "Idle", in: Number(s.in) || 0 };
    people.set(p.id, person);
    try {
      // (their look, or if that can't load here, the plain one: always shown)
      const me = await o.makeAvatar(o.assetsBase, p.look).catch(() => o.makeAvatar(o.assetsBase, null));
      if (stopped || people.get(p.id) !== person) return me.stop();
      person.me = me;
      const tag = label(person.name);
      tag.position.set(0, 1.55, 0);
      me.root.add(tag);
      me.root.visible = Boolean(person.target);
      if (person.target) me.root.position.set(person.target.x, person.target.y, person.target.z);
      shown.view.scene.add(me.root);
      // (their pet, phase 9)
      if (p.look && p.look.pet && o.makePet) {
        person.pet = o.makePet(p.look.pet);
        shown.view.scene.add(person.pet.object);
      }
    } catch (problem) {
      // (their avatar couldn't load: they're just not shown)
    }
    person.loading = false;
  };
  shown.view.onTick(function (t, dt) {
    if (stopped) return;
    const k = Math.min(1, (dt || 0) * 10);
    for (const person of people.values()) {
      const me = person.me;
      const g = person.target;
      if (!me || !g) continue;
      // (in the home, or out on the island: you see the people where you are)
      // (in: 0 on the island, or which room of the home; old apps sent 1 for "inside")
      const mine = o.inside ? Number(o.inside()) || 0 : 0;
      const theirs = g.in === 1 ? 16 : g.in || 0;
      const here = theirs === mine;
      me.root.visible = here;
      if (person.pet) person.pet.object.visible = here;
      // (smoothly to where they are now; straight there if it's far: a portal, a new spot)
      const far = Math.hypot(g.x - me.root.position.x, g.z - me.root.position.z) > 4;
      me.root.position.x += (g.x - me.root.position.x) * (far ? 1 : k);
      me.root.position.y += (g.y - me.root.position.y) * (far ? 1 : k);
      me.root.position.z += (g.z - me.root.position.z) * (far ? 1 : k);
      let d = g.f - me.root.rotation.y;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      me.root.rotation.y += d * k;
      if (person.gestureLeft > 0) person.gestureLeft -= dt || 0;
      else if (moves.has(g.a)) me.play(g.a, { once: /Down|StandUp|Land/.test(g.a), speed: g.a === "Running_A" ? 1.1 : 1 });
      me.update(dt || 0);
      if (person.pet) person.pet.tick(dt || 0, { x: me.root.position.x, y: me.root.position.y, z: me.root.position.z, face: me.root.rotation.y, sitting: /^Sit/.test(g.a) }, shown.groundAt);
    }
  });
  return {
    // Who's here (from the live channel): new ones appear, gone ones go
    people(list) {
      const here = new Set(list.map((p) => p.id));
      for (const [id, person] of people)
        if (!here.has(id)) {
          if (person.me) person.me.stop();
          if (person.pet) person.pet.stop();
          people.delete(id);
        }
      for (const p of list) if (!people.has(p.id)) add(p);
    },
    // Someone moved: { id, x, y, z, f (facing), a (their move) }
    moved(p) {
      const person = people.get(p.id);
      if (!person || ![p.x, p.y, p.z, p.f].every(Number.isFinite)) return;
      person.target = { x: p.x, y: p.y, z: p.z, f: p.f, a: typeof p.a === "string" ? p.a : "Idle", in: Number(p.in) || 0 };
    },
    // Someone made a gesture: { id, g }
    gesture(p) {
      const person = people.get(p.id);
      const gesture = gestures.find((x) => x.id === p.g);
      if (!person || !person.me || !gesture) return;
      person.gestureLeft = 2;
      person.me.play(gesture.move, { once: true, fade: 0.1 });
      bubble(person.me.root, gesture.id);
    },
    // (for tests and the screen: who's here, and where)
    list: () => [...people.entries()].map(([id, p]) => ({ id, name: p.name, shown: Boolean(p.me && p.target), at: p.target ? { x: p.target.x, z: p.target.z } : null, move: p.target ? p.target.a : null, bubble: Boolean(p.me && p.me.root.getObjectByName("gestureBubble")), pet: p.pet ? p.pet.kind : null })),
    stop() {
      stopped = true;
      for (const person of people.values()) {
        if (person.me) person.me.stop();
        if (person.pet) person.pet.stop();
      }
      people.clear();
    },
  };
}

// Sunrise World: your home inside the cottage
//
// Walk into your cottage's door and you're inside your own room: a space
// of its own (no island round it), with walls, a floor, a door back out,
// and your things. Decorate it in Build like the island: furniture,
// floors (wood, stone, carpet, or no floor to make the room smaller),
// wallpaper. Paint floor next to the room to make it bigger.
// It's kept as one more chunk of your world, far from the island (at
// HOME, HOME), so it's saved, shared with visitors and builders, and
// carefully saved, like the rest.
//   makeRoomWalls(kindAt, bounds, half, wallpaper) → a Group
//   starterHome() → a chunk's data

import { THREE } from "./engine3d.js";
import { cottageTextures } from "./cottage.js";

export const HOME = 16;
// Rooms: your living room (the way in, HOME, HOME) and up to three more
// next to it in the world (HOME + 1 … HOME + 3, HOME), each a chunk of its
// own, shown on its own; doorways join them to the living room
export const ROOMS = [HOME, HOME + 1, HOME + 2, HOME + 3];
export const isHomeChunk = (c) => c.cz === HOME && ROOMS.includes(c.cx);
// (the living room's doorways, one for each other room: right, left, back;
// and where that room's own doorway back is)
export const doorSlots = [
  { side: "right", living: [13, 7], room: [3, 7], floor: [4, 11, 4, 10] },
  { side: "left", living: [2, 7], room: [12, 7], floor: [4, 11, 4, 10] },
  { side: "back", living: [7, 2], room: [7, 11], floor: [4, 11, 4, 10] },
];
// The kinds of room you can add (a name, a wallpaper, a floor, and free things to start with)
const o = (a, x, z, r, w) => ({ a, x, z, r: r || 0, w: w || 1 });
export const roomKinds = [
  {
    id: "bedroom", name: "Bedroom", wall: "lilac", floor: "c",
    things: [o("furniture.bed_double_B", 8.6, 6.2, 0, 2.4), o("furniture.cabinet_small_decorated", 6.6, 4.6, 0, 0.9), o("furniture.cabinet_small", 10.6, 4.6, 0, 0.85), o("furniture.lamp_table", 10.6, 4.6, 0, 0.5), o("furniture.rug_rectangle_B", 8.0, 9.0, 0, 2.2), o("furniture.pillow_B", 5.2, 9.3, 0.5, 0.55), o("furniture.pictureframe_standing_B", 6.6, 4.5, 0.2, 0.45)],
  },
  {
    id: "dining", name: "Dining room", wall: "honey", floor: "f",
    things: [o("furniture.table_medium", 8.0, 7.0, 0, 1.7), o("furniture.chair_A_wood", 7.4, 6.0, Math.PI, 0.72), o("furniture.chair_A_wood", 8.6, 6.0, Math.PI, 0.72), o("furniture.chair_A_wood", 7.4, 8.0, 0, 0.72), o("furniture.chair_A_wood", 8.6, 8.0, 0, 0.72), o("furniture.shelf_B_large", 5.4, 4.5, 0, 1.6), o("furniture.cactus_medium_B", 10.8, 4.7, 0, 0.7)],
  },
  {
    id: "study", name: "Study", wall: "mint", floor: "f",
    things: [o("furniture.table_medium_long", 8.0, 5.0, 0, 2.2), o("furniture.chair_B", 8.0, 6.1, Math.PI, 0.72), o("furniture.shelf_A_big", 5.0, 4.6, 0, 1.6), o("furniture.book_set", 7.4, 5.0, 0.3, 0.5), o("furniture.lamp_table", 9.0, 5.0, 0, 0.5), o("furniture.rug_rectangle_A", 8.0, 8.4, 0, 2.2), o("furniture.cactus_small_A", 10.9, 9.8, 0, 0.42)],
  },
  {
    id: "playroom", name: "Playroom", wall: "sky", floor: "c",
    things: [o("furniture.rug_oval_B", 8.0, 7.4, 0, 2.6), o("furniture.table_low", 8.0, 7.4, 0, 1.6), o("furniture.pillow_A", 6.6, 7.4, 0.3, 0.55), o("furniture.pillow_B", 9.4, 7.4, -0.3, 0.55), o("furniture.chair_stool", 5.2, 9.4, 0, 0.6), o("furniture.shelf_B_small_decorated", 8.0, 4.6, 0, 0.85), o("furniture.pictureframe_large_A", 10.4, 4.5, 0, 0.8)],
  },
  { id: "empty", name: "Empty room", wall: "cream", floor: "f", things: [] },
];
// A new room: its floor, its doorway back to the living room, and its things
export function starterRoom(kindId, slot) {
  const kind = roomKinds.find((k) => k.id === kindId) || roomKinds[roomKinds.length - 1];
  const [i0, i1, j0, j1] = slot.floor;
  const tiles = [];
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      let t = i >= i0 && i <= i1 && j >= j0 && j <= j1 ? kind.floor : ".";
      if (i === slot.room[0] && j === slot.room[1]) t = "o";
      tiles.push(t);
    }
  return { v: 1, tiles: tiles.join(""), wall: kind.wall, room: { name: kind.name, kind: kind.id }, doors: { [slot.room.join(",")]: HOME }, objects: kind.things.map((t) => Object.assign({}, t)) };
}
export const WALL_HIGH = 2.2;
const LOW = 0.32; // (the front walls: low, so you can see in)

export const wallpapers = [
  { id: "cream", name: "Cream", paper: "#fbe9cf", line: null },
  { id: "mint", name: "Mint stripes", paper: "#d3f9d8", line: "#b2f2bb" },
  { id: "rose", name: "Rose", paper: "#ffe3e3", line: "#ffc9c9", flowers: true },
  { id: "sky", name: "Sky with stars", paper: "#d0ebff", line: null, stars: true },
  { id: "honey", name: "Honey", paper: "#fff3bf", line: "#ffe066" },
  { id: "lilac", name: "Lilac dots", paper: "#e5dbff", line: null, dots: true },
];

const papers = {};
function wallMaterial(id) {
  const w = wallpapers.find((x) => x.id === id) || wallpapers[0];
  if (papers[w.id]) return papers[w.id];
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const p = c.getContext("2d");
  p.fillStyle = w.paper;
  p.fillRect(0, 0, 128, 256);
  if (w.line)
    for (let x = 0; x < 128; x += 32) {
      p.fillStyle = w.line;
      p.fillRect(x, 0, 12, 256);
    }
  if (w.flowers || w.stars || w.dots) {
    for (let n = 0; n < 9; n++) {
      const x = (n * 47) % 128;
      const y = 20 + ((n * 71) % 150);
      p.fillStyle = w.flowers ? "#ff8787" : w.stars ? "#ffffff" : "#b197fc";
      p.beginPath();
      if (w.stars) {
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 3 : 7;
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
      } else p.arc(x, y, w.flowers ? 6 : 5, 0, Math.PI * 2);
      p.fill();
      if (w.flowers) {
        p.fillStyle = "#ffd43b";
        p.beginPath();
        p.arc(x, y, 2.4, 0, Math.PI * 2);
        p.fill();
      }
    }
  }
  // (a wooden band along the bottom, and a little rail)
  const wood = cottageTextures().wood.image;
  p.drawImage(wood, 0, 0, wood.width, wood.height, 0, 196, 128, 60);
  p.fillStyle = "#c8925a";
  p.fillRect(0, 190, 128, 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  papers[w.id] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  return papers[w.id];
}
const trim = new THREE.MeshStandardMaterial({ color: 0xa0632d, roughness: 0.8 });
const floorKinds = new Set(["floor", "stone", "carpet", "doormat", "doorway", "grass", "sand", "path", "soil"]);
const frame = new THREE.MeshStandardMaterial({ color: 0x8d5b3a, roughness: 0.8 });
const DOOR_HIGH = 1.75;

// Walls round the floor: tall at the back and the sides, low at the front;
// none round the doormat (the way out)
export function makeRoomWalls(kindAt, b, half, wallpaper) {
  const group = new THREE.Group();
  const paper = wallMaterial(wallpaper);
  const isFloor = (i, j) => floorKinds.has(kindAt(i, j));
  const wall = function (x, z, w, d, h, low, from) {
    const y0 = from || 0; // (a bit of wall above a doorway: from its top up)
    const box = new THREE.BoxGeometry(w, h - y0, d);
    // (the paper: one tile wide, the whole height)
    const uv = box.attributes.uv;
    for (let n = 0; n < uv.count; n++) uv.setY(n, uv.getY(n) * ((h - y0) / WALL_HIGH) + (1 - (h - y0) / WALL_HIGH));
    const m = new THREE.Mesh(box, low ? trim : paper);
    m.position.set(x, y0 + (h - y0) / 2, z);
    m.receiveShadow = true;
    m.castShadow = !low;
    group.add(m);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.06, d + 0.02), trim);
    top.position.set(x, h, z);
    group.add(top);
  };
  for (let i = b.minI; i < b.maxI; i++)
    for (let j = b.minJ; j < b.maxJ; j++) {
      if (!isFloor(i, j) || kindAt(i, j) === "doormat") continue;
      const x = i - half;
      const z = j - half;
      if (kindAt(i, j) === "doorway") {
        // (a doorway to another room: a wooden frame where it meets the room, wall above it)
        for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const n = kindAt(i + di, j + dj);
          if (!floorKinds.has(n) || n === "doorway") continue;
          const ex = x + 0.5 + di * 0.5;
          const ez = z + 0.5 + dj * 0.5;
          const along = dj !== 0; // (the edge runs along x)
          for (const s of [-0.47, 0.47]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(along ? 0.08 : 0.16, DOOR_HIGH, along ? 0.16 : 0.08), frame);
            post.position.set(ex + (along ? s : 0), DOOR_HIGH / 2, ez + (along ? 0 : s));
            group.add(post);
          }
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(along ? 1.02 : 0.18, 0.1, along ? 0.18 : 1.02), frame);
          lintel.position.set(ex, DOOR_HIGH, ez);
          group.add(lintel);
          // (wall above it; not in the low front wall)
          if (dj !== -1) wall(ex, ez, along ? 1.0 : 0.12, along ? 0.12 : 1.0, WALL_HIGH, false, DOOR_HIGH);
        }
        continue;
      }
      if (!isFloor(i, j - 1)) wall(x + 0.5, z + 0.06, 1.0, 0.12, WALL_HIGH); // (the back)
      if (!isFloor(i - 1, j)) wall(x + 0.06, z + 0.5, 0.12, 1.0, WALL_HIGH); // (the left)
      if (!isFloor(i + 1, j)) wall(x + 0.94, z + 0.5, 0.12, 1.0, WALL_HIGH); // (the right)
      if (!isFloor(i, j + 1)) wall(x + 0.5, z + 0.94, 1.0, 0.12, LOW, true); // (the front: low)
    }
  return group;
}

// The first time: a cosy room (10 × 8), a rug, a table and two chairs, a
// bed, a cabinet, a shelf, a plant, a lamp, a doormat by the door
export function starterHome() {
  const tiles = [];
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      let t = ".";
      if (i >= 3 && i <= 12 && j >= 3 && j <= 11) t = "f";
      if ((i === 7 || i === 8) && j === 11) t = "x";
      tiles.push(t);
    }
  const o = (a, x, z, r, w) => ({ a, x, z, r: r || 0, w: w || 1 });
  return {
    v: 1,
    tiles: tiles.join(""),
    wall: "cream",
    room: { name: "Living room", kind: "living" },
    doors: {},
    objects: [
      o("furniture.rug_oval_B", 7.9, 8.2, 0, 2.6),
      o("furniture.table_small", 6.5, 5.6, 0, 0.9),
      o("furniture.chair_A_wood", 5.6, 5.6, 1.57, 0.64),
      o("furniture.chair_A_wood", 7.4, 5.6, -1.57, 0.64),
      o("furniture.bed_single_B", 11.3, 4.9, 0, 2.1),
      o("furniture.cabinet_small", 4.0, 3.6, 0, 0.85),
      o("furniture.shelf_A_small", 9.2, 3.5, 0, 0.85),
      o("furniture.cactus_medium_A", 12.3, 9.8, 0, 0.6),
      // (only free things: shop things have to be bought first, or the room can't be saved)
      o("furniture.chair_C", 4.2, 9.0, 1.57, 0.8),
      o("furniture.pillow_A", 5.6, 10.3, 0.4, 0.55),
      o("furniture.book_set", 9.2, 9.9, 0.3, 0.6),
    ],
  };
}

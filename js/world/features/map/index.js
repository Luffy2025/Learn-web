// Sunrise World's feature: the Map (the side button and the mini-map): your
// land drawn from above with you, the others here and your named places
// (settings.places: Name this place, Go there); the big world's map in three
// zooms with fast travel.

let game = null; // (the game: set up once)
// (what these functions keep on themselves between calls)
worldMiniShow.ticking = undefined;
const app = () => game.app;


// ----- The map: your island from above, your named places -----
function worldOpenMap() {
  if (!game.shown || !game.world) return;
  const shown = game.shown;
  let dialog = document.getElementById("worldMapDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldMapDialog";
  const h = document.createElement("h3");
  h.textContent = "Map of " + (game.world.name || "your island");
  const canvas = document.createElement("canvas");
  canvas.id = "worldMapCanvas";
  canvas.className = "worldMapCanvas";
  canvas.setAttribute("aria-label", "A map of your island. Tap a spot to go there or to name it.");
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = game.mode === "build" ? "Tap a spot: Look here, or name it." : "Tap a spot: go there, or name it (a garden, a house…).";
  // (the big world: how much of it the map shows)
  const zooms = document.createElement("div");
  zooms.className = "worldMapZooms";
  zooms.setAttribute("role", "group");
  zooms.setAttribute("aria-label", "How much of the world");
  zooms.hidden = !shown.land;
  // (your own land: near you, or all of it; the big world: near you, this area, all of it)
  const zoomChoices = shown.land && shown.land.big ? [["here", "Near you"], ["area", "This area (300 m)"], ["world", "Whole world (" + shown.land.km + " km)"]] : [["here", "Near you"], ["world", "All your land"]];
  for (const [value, words] of zoomChoices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.zoom = value;
    b.textContent = words;
    b.setAttribute("aria-pressed", String(value === "here"));
    zooms.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "worldMapButtons";
  const go = document.createElement("button");
  go.type = "button";
  go.id = "worldMapGo";
  go.disabled = true;
  go.append(app().iconElement(game.mode === "build" ? "eye" : "person-standing"), document.createTextNode(game.mode === "build" ? " Look here" : " Go here"));
  const name = document.createElement("button");
  name.type = "button";
  name.id = "worldMapName";
  name.disabled = true;
  name.append(app().iconElement("map-pin"), document.createTextNode(" Name this place"));
  name.hidden = Boolean((Boolean(game.map) && game.session !== "own")); // (a friend's island: their places, not yours to change)
  const homeButton = document.createElement("button");
  homeButton.type = "button";
  homeButton.id = "worldMapHome";
  const bigWorld = Boolean(shown.land && shown.land.big);
  homeButton.append(app().iconElement("house"), document.createTextNode(bigWorld ? " Go to the town" : game.mode === "build" ? " Look at home" : " Go home"));
  homeButton.hidden = !shown.land;
  buttons.append(go, name, homeButton);
  const list = document.createElement("ul");
  list.className = "worldPlaces";
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  close.appendChild(done);
  dialog.append(h, zooms, canvas, note, buttons, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  /** @type {HTMLDialogElement} */ (dialog).showModal();

  let spot = null; // (tiles)
  let zoom = "here";
  const places = () => (Array.isArray(game.world.settings.places) ? game.world.settings.places : []);
  // (what the map shows, in tiles: near you, the pieces that are shown; further: the land from far off)
  const youAt = function () {
    if (game.me && game.mode !== "build") {
      const me = game.me.spot();
      return shown.toTiles(me.x, me.z);
    }
    const t = shown.view.controls.target;
    return shown.toTiles(t.x, t.z);
  };
  const area = function () {
    if (zoom === "world") return { i: shown.world.minI, j: shown.world.minJ, size: shown.world.maxI - shown.world.minI };
    const [i, j] = youAt();
    return { i: Math.round(i - 150), j: Math.round(j - 150), size: 300 }; // (the world is 1 km: this area, 300 m round you)
  };
  const draw = () => (zoom === "here" ? worldDrawMap(canvas, shown, places(), spot) : worldDrawLandMap(canvas, shown, area(), places(), spot, youAt()));
  zooms.addEventListener("click", function (e) {
    const b = /** @type {HTMLElement} */ (/** @type {HTMLElement} */ (e.target).closest("[data-zoom]"));
    if (!b) return;
    zoom = b.dataset.zoom;
    zooms.querySelectorAll("[data-zoom]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    spot = null;
    go.disabled = name.disabled = true;
    draw();
  });
  const goTo = async function (x, z) {
    /** @type {HTMLDialogElement} */ (dialog).close();
    const [sx, sz] = shown.toScene(x, z);
    // (far off: the land there made ready first)
    if (shown.travel && !shown.ready(sx, sz) && !(await shown.travel(sx, sz))) return app().say("That's past the edge of the world.", false, true);
    if (game.shown !== shown) return;
    if (game.mode === "build" || !game.me) {
      // (Build mode: the camera looks there)
      const c = shown.view.controls;
      const offset = shown.view.camera.position.clone().sub(c.target);
      c.target.set(sx, Math.max(0.5, shown.groundAt(sx, sz) || 0), sz);
      shown.view.camera.position.copy(c.target).add(offset);
      c.update();
    } else if (!game.me.goNear(sx, sz, shown.land ? 24 : 6)) app().say("You can't stand there (the sea?). Try another spot.", false, true);
  };
  homeButton.addEventListener("click", () => (bigWorld ? goTo(16, 24) : goTo(16, 13.5)));
  const savePlaces = async function (list) {
    game.world.settings = Object.assign({}, game.world.settings, { places: list });
    try {
      await app().Server.saveWorld(game.world.id, { settings: game.world.settings });
    } catch (problem) {
      app().say("Not saved: " + app().friendlyError(problem), false, true);
    }
  };
  const showPlaces = function () {
    list.textContent = "";
    for (const p of places()) {
      const li = document.createElement("li");
      li.append(app().iconElement("map-pin"));
      const words = document.createElement("span");
      words.textContent = p.n;
      const g = document.createElement("button");
      g.type = "button";
      g.textContent = game.mode === "build" ? "Look" : "Go";
      g.setAttribute("aria-label", (game.mode === "build" ? "Look at " : "Go to ") + p.n);
      g.addEventListener("click", () => goTo(p.x, p.z));
      const x = document.createElement("button");
      x.type = "button";
      x.className = "worldPlaceRemove";
      x.setAttribute("aria-label", "Take away " + p.n);
      x.title = "Take away";
      x.append(app().iconElement("x"));
      x.hidden = Boolean((Boolean(game.map) && game.session !== "own"));
      x.addEventListener("click", async function () {
        await savePlaces(places().filter((q) => q !== p));
        showPlaces();
        draw();
      });
      li.append(words, g, x);
      list.appendChild(li);
    }
  };
  canvas.addEventListener("click", function (e) {
    const r = canvas.getBoundingClientRect();
    if (zoom !== "here") {
      const a = area();
      spot = { x: a.i + ((e.clientX - r.left) / r.width) * a.size, z: a.j + ((e.clientY - r.top) / r.height) * a.size };
    } else {
      const b = shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
      const span = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
      spot = { x: b.minI + ((e.clientX - r.left) / r.width) * span, z: b.minJ + ((e.clientY - r.top) / r.height) * span };
    }
    go.disabled = false;
    name.disabled = places().length >= 20;
    draw();
  });
  go.addEventListener("click", () => spot && goTo(spot.x, spot.z));
  name.addEventListener("click", async function () {
    if (!spot) return;
    const here = spot;
    const words = await app().askText("Name this place", { placeholder: "My garden", most: 24, yes: "Add it" });
    if (!words) return;
    await savePlaces(places().concat([{ n: words.slice(0, 24), x: Math.round(here.x * 10) / 10, z: Math.round(here.z * 10) / 10 }]));
    showPlaces();
    draw();
  });
  showPlaces();
  draw();
}
// The big world from far off (the map's This area and Whole world): the land
// worked out from the seed, a dot every few tiles, with hills shaded; your
// places, your home and you. area: { i, j, size } in tiles
let worldLandPicture = null;
function worldDrawLandMap(canvas, shown, area, places, spot, you) {
  const land = shown.land;
  const css = canvas.clientWidth || 320;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(css * ratio);
  const p = canvas.getContext("2d");
  const key = area.i + "," + area.j + "," + area.size;
  if (!worldLandPicture || worldLandPicture.key !== key || worldLandPicture.land !== land) {
    const n = 220; // (dots each way)
    const picture = document.createElement("canvas");
    picture.width = picture.height = n;
    const q = picture.getContext("2d");
    const img = q.createImageData(n, n);
    const step = area.size / n;
    const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
    const colours = { s: hex(0xf8e2b0), p: hex(0xdcd5dc), d: hex(0x9c6b45), k: hex(0xc4beb7), w: hex(0xf4f7fb), f: hex(0xd9a066) };
    const greens = { m: hex(0x93d873), f: hex(0x4f9e5e), d: hex(0xcfc47a), c: hex(0x8cc2a8), a: hex(0x9fb592) };
    const heights = new Float32Array(n * n);
    const looks = [];
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const l = land.look(area.i + (a + 0.5) * step, area.j + (b + 0.5) * step);
        heights[b * n + a] = l.h;
        looks.push(l);
      }
    for (let k = 0; k < n * n; k++) {
      const l = looks[k];
      let c;
      if (l.h < 0.08) {
        const deep = Math.min(1, -l.h / 2.2);
        c = [79 - deep * 25, 192 - deep * 40, 224 - deep * 10];
      } else c = l.t === "g" ? greens[l.b] || greens.m : colours[l.t] || colours.s;
      // (hills: lit from the top left)
      const a = k % n;
      const b = Math.floor(k / n);
      const up = a > 0 && b > 0 ? heights[(b - 1) * n + a - 1] : l.h;
      const shade = l.h < 0.08 ? 1 : Math.max(0.72, Math.min(1.25, 1 + (l.h - up) * (0.5 / Math.max(1, step / 4))));
      img.data[k * 4] = Math.min(255, c[0] * shade);
      img.data[k * 4 + 1] = Math.min(255, c[1] * shade);
      img.data[k * 4 + 2] = Math.min(255, c[2] * shade);
      img.data[k * 4 + 3] = 255;
    }
    q.putImageData(img, 0, 0);
    worldLandPicture = { key, land, canvas: picture };
  }
  p.imageSmoothingEnabled = true;
  p.drawImage(worldLandPicture.canvas, 0, 0, canvas.width, canvas.height);
  const cell = canvas.width / area.size;
  const at = (x, z) => [(x - area.i) * cell, (z - area.j) * cell];
  const pin = function (x, z, colour, label) {
    const [px, pz] = at(x, z);
    if (px < -20 || pz < -20 || px > canvas.width + 20 || pz > canvas.height + 20) return;
    p.fillStyle = colour;
    p.strokeStyle = "white";
    p.lineWidth = 2 * ratio;
    p.beginPath();
    p.arc(px, pz, 6 * ratio, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    if (!label) return;
    p.font = "700 " + 13 * ratio + "px system-ui, sans-serif";
    p.textAlign = "center";
    p.lineWidth = 4 * ratio;
    p.strokeStyle = "rgba(255, 255, 255, 0.95)";
    p.strokeText(label, px, pz - 10 * ratio);
    p.fillStyle = "#3b2a26";
    p.fillText(label, px, pz - 10 * ratio);
  };
  for (const pl of places) pin(pl.x, pl.z, "#7048e8", pl.n);
  // (you at home: one pin, "You", not two names on top of each other)
  const atHome = you && Math.hypot(you[0] - 16, you[1] - 16) * cell < 34 * ratio;
  const middle = land.big ? "Town" : "Home";
  pin(16, 16, "#c4553f", atHome ? "" : middle);
  if (you) pin(you[0], you[1], "#ff7e5f", atHome ? "You (" + middle.toLowerCase() + ")" : "You");
  if (spot) pin(spot.x, spot.z, "#3b2a26", "");
}
// Draw the island from above: the ground, the things, your places, you
function worldDrawMap(canvas, shown, places, spot, plain) {
  const b = shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
  const size = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
  const css = plain ? 320 : canvas.clientWidth || 320;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(css * ratio);
  const p = canvas.getContext("2d");
  const cell = canvas.width / size;
  p.fillStyle = "#4fc0e0";
  p.fillRect(0, 0, canvas.width, canvas.height);
  p.translate(-b.minI * cell, -b.minJ * cell); // (a bigger island: its top left corner can be at minus tiles)
  const colours = { g: "#93d873", s: "#f8e2b0", p: "#dcd5dc", d: "#9c6b45", k: "#c4beb7", f: "#d9a066", c: "#f3c4cf", w: "#f4f7fb" };
  if (plain) {
    p.fillStyle = "#56cfe4";
    p.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (let j = b.minJ; j < b.maxJ; j++)
    for (let i = b.minI; i < b.maxI; i++) {
      const t = shown.tileAt(i, j);
      if (!t || !colours[t.kind]) continue;
      p.fillStyle = colours[t.kind];
      p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      if (t.level) {
        p.fillStyle = "rgba(60, 40, 20, " + t.level * 0.08 + ")";
        p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      }
    }
  // the things (their footprints)
  for (const e of shown.entries) {
    const f = shown.footOf(e);
    const [x, z] = shown.toTiles(f.x, f.z);
    p.save();
    p.translate(x * cell, z * cell);
    p.rotate(-f.r);
    p.fillStyle = /^nature\.(tree|pine|bush)|kit\.hedge/.test(e.a) ? "rgba(40, 110, 60, 0.8)" : /^kit\.roof/.test(e.a) ? "rgba(196, 85, 63, 0.55)" : "rgba(70, 50, 40, 0.6)";
    if (f.round) {
      p.beginPath();
      p.arc(0, 0, Math.max(2, f.hx * cell), 0, Math.PI * 2);
      p.fill();
    } else p.fillRect(-f.hx * cell, -f.hz * cell, Math.max(2, f.hx * 2 * cell), Math.max(2, f.hz * 2 * cell));
    p.restore();
  }
  const pin = function (x, z, colour, label) {
    p.fillStyle = colour;
    p.strokeStyle = "white";
    p.lineWidth = 2 * ratio;
    p.beginPath();
    p.arc(x * cell, z * cell, 6 * ratio, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    if (!label) return;
    p.font = "700 " + 13 * ratio + "px system-ui, sans-serif";
    p.textAlign = "center";
    p.lineWidth = 4 * ratio;
    p.strokeStyle = "rgba(255, 255, 255, 0.95)";
    p.strokeText(label, x * cell, z * cell - 10 * ratio);
    p.fillStyle = "#3b2a26";
    p.fillText(label, x * cell, z * cell - 10 * ratio);
  };
  if (plain) return;
  for (const pl of places) pin(pl.x, pl.z, "#7048e8", pl.n);
  if (game.me && game.mode !== "build") {
    const me = game.me.spot();
    const [x, z] = shown.toTiles(me.x, me.z);
    pin(x, z, "#ff7e5f", "You");
  }
  if (spot) pin(spot.x, spot.z, "#3b2a26", "");
}

// ----- The little round map (top left): north up, you in the middle, an arrow the way you face -----
const worldMiniSizes = [8, 13, 20, 30]; // (how many tiles from the middle to the edge)
let worldMiniAt = 1;
let worldMiniPicture = null; // { canvas, shown, made }: the whole island, drawn now and then
function worldMiniZoom(by) {
  worldMiniAt = Math.max(0, Math.min(worldMiniSizes.length - 1, worldMiniAt + by));
  /** @type {HTMLButtonElement} */ (document.getElementById("worldMiniIn")).disabled = worldMiniAt === 0;
  /** @type {HTMLButtonElement} */ (document.getElementById("worldMiniOut")).disabled = worldMiniAt === worldMiniSizes.length - 1;
  worldMiniDraw(true);
}
function worldMiniShow() {
  const mini = document.getElementById("worldMini");
  if (!mini) return;
  mini.hidden = !game.shown || !game.me || Boolean((game.map || {}).indoor);
  document.getElementById("worldApp").classList.toggle("hasMini", !mini.hidden);
  if (mini.hidden) return;
  if (!worldMiniShow.ticking) {
    worldMiniShow.ticking = true;
    let last = 0;
    const loop = (t) => {
      if (t - last > 100) {
        last = t;
        worldMiniDraw(false);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
function worldMiniDraw(fresh) {
  const mini = document.getElementById("worldMini");
  const canvas = document.getElementById("worldMiniCanvas");
  if (!mini || mini.hidden || !canvas || !game.shown || !game.me || document.hidden) return;
  const shown = game.shown;
  const now = performance.now();
  // (the whole island: drawn again every couple of seconds, so new things show)
  const moved = worldMiniPicture && worldMiniPicture.b && shown.bounds && (worldMiniPicture.b.minI !== shown.bounds.minI || worldMiniPicture.b.minJ !== shown.bounds.minJ || worldMiniPicture.b.maxI !== shown.bounds.maxI || worldMiniPicture.b.maxJ !== shown.bounds.maxJ);
  if (fresh || moved || !worldMiniPicture || worldMiniPicture.shown !== shown || now - worldMiniPicture.made > 2000) {
    const whole = (worldMiniPicture && worldMiniPicture.canvas) || document.createElement("canvas");
    worldDrawMap(whole, shown, [], null, true);
    worldMiniPicture = { canvas: whole, shown, made: now, b: Object.assign({}, shown.bounds) }; // (the part it shows: the big world's moves as you go)
  }
  const css = canvas.clientWidth || 120;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const px = Math.round(css * ratio);
  if (/** @type {HTMLCanvasElement} */ (canvas).width !== px) /** @type {HTMLCanvasElement} */ (canvas).width = /** @type {HTMLCanvasElement} */ (canvas).height = px;
  const p = /** @type {HTMLCanvasElement} */ (canvas).getContext("2d");
  const b = worldMiniPicture.b || shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
  const size = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
  const cell = worldMiniPicture.canvas.width / size; // (pixels a tile in the whole picture)
  const me = game.me.spot();
  const [ti, tj] = shown.toTiles(me.x, me.z);
  const reach = worldMiniSizes[worldMiniAt];
  p.fillStyle = "#56cfe4";
  p.fillRect(0, 0, px, px);
  p.drawImage(worldMiniPicture.canvas, (ti - b.minI - reach) * cell, (tj - b.minJ - reach) * cell, reach * 2 * cell, reach * 2 * cell, 0, 0, px, px);
  const scale = px / (reach * 2);
  // (friends here: little lavender dots)
  if (game.ask("together").others && game.ask("together").others.list)
    for (const f of game.ask("together").others.list()) {
      if (!f.at) continue;
      const [fi, fj] = shown.toTiles(f.at.x, f.at.z);
      p.fillStyle = "#8a63d2";
      p.strokeStyle = "white";
      p.lineWidth = 2 * ratio;
      p.beginPath();
      p.arc(px / 2 + (fi - ti) * scale, px / 2 + (fj - tj) * scale, 4.5 * ratio, 0, Math.PI * 2);
      p.fill();
      p.stroke();
    }
  // you: an arrow pointing the way you face
  p.save();
  p.translate(px / 2, px / 2);
  p.rotate(Math.PI - me.face);
  p.beginPath();
  p.moveTo(0, -11 * ratio);
  p.lineTo(8 * ratio, 8 * ratio);
  p.lineTo(0, 4 * ratio);
  p.lineTo(-8 * ratio, 8 * ratio);
  p.closePath();
  p.fillStyle = "#8a63d2";
  p.strokeStyle = "white";
  p.lineWidth = 2.5 * ratio;
  p.lineJoin = "round";
  p.stroke();
  p.fill();
  p.restore();
}

export default {
  name: "map",
  owns: ["places"], // (its part of the world's saved settings)
  setup(g) {
    game = g;
    g.ui.sideButton({ id: "worldMap", label: "Map", title: "Map", ariaLabel: "Map", className: "worldSideButton", icon: "map", run: worldOpenMap, order: 30 });
  },
  open() {
    worldMiniShow();
  },
  mode() {
    worldMiniShow(); // (no little map while building)
  },
  close() {
    // (no little map while there's no island)
    const mini = document.getElementById("worldMini");
    if (mini) mini.hidden = true;
    const screen = document.getElementById("worldApp");
    if (screen) screen.classList.remove("hasMini");
  },
  // (the mini-map's own buttons, made with the screen: world.js)
  openMap: () => worldOpenMap(),
  zoom: (by) => worldMiniZoom(by),
};

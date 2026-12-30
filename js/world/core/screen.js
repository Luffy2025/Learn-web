// Sunrise World's core: the screen (docs/decisions/0005-the-screen-in-the-core.md).
// Showing a map in 3D and stopping it, you on it, where you were (kept on this
// device), the speed readout, the Sit and Use buttons with their key labels
// beside you, and the notes when a save clashed. The page itself (its bare
// markup, the note at the top) is world.js's, made before the game loads.

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * @param {any} game the game (core/game.js)
 */
export function createScreen(game) {
  const app = () => game.app;
  // A feature the screen asks something of (the old screen's jobs: until stage 6 makes them
  // events); one that isn't in main.js's list is skipped (game.ask)
  const feature = (/** @type {string} */ name) => game.ask(name);
  const map = () => game.map || {};
  const visiting = () => Boolean(game.map && game.session !== "own");
  let statsTimer = 0;
  let movingPrompts = false;

  // ----- Where you were (your spot and the camera), kept on this device for next time -----
  // (inside your home and out on the island: each its own "where you were")
  const placeKey = () => game.world.id + (map().indoor ? ":home" + (game.world.room && game.world.room !== 16 ? ":" + game.world.room : "") : "");
  function place() {
    try {
      const p = game.device.getJSON("camera", {})[placeKey()];
      return p && p.spot ? p : null; // (phase 1 only kept the camera: start fresh)
    } catch (problem) {
      return null;
    }
  }
  /** @param {string} id @param {boolean} [room] */
  function wasInside(id, room) {
    try {
      const all = game.device.getJSON("camera", {});
      return room ? Number(all[id + ":room"]) || 16 : Boolean(all[id + ":in"]);
    } catch (problem) {
      return room ? 16 : false;
    }
  }
  function keepPlace() {
    if (!game.shown || !game.me || !game.world) return;
    try {
      const all = game.device.getJSON("camera", {});
      const spot = game.me.spot();
      all[placeKey()] = Object.assign(game.shown.camera(), { spot: { x: spot.x, z: spot.z, face: spot.face } });
      all[game.world.id + ":in"] = Boolean(map().indoor); // (left from inside your home: you come back there)
      all[game.world.id + ":room"] = game.world.room || 16; // (…in the same room)
      game.device.setJSON("camera", all);
    } catch (problem) {
      // (private browsing)
    }
  }

  // ----- How fast it draws (the previews, or Show speed): once a second -----
  function featureTime() {
    // (each open feature's time a frame, the core's timed ticks: the slowest, if it's worth a mention)
    const [name, ms] = Object.entries(/** @type {Record<string, number>} */ (game.tickTimes)).sort((a, b) => b[1] - a[1])[0] || [];
    return name && ms >= 0.5 ? " · " + name + " " + ms.toFixed(1) + " ms a frame" : "";
  }
  function showStats() {
    clearInterval(statsTimer);
    const line = $("worldStats");
    line.hidden = !(game.world && (map().preview || game.device.get("stats") === "on"));
    if (line.hidden) return;
    statsTimer = setInterval(function () {
      if (!game.shown) return;
      const s = game.shown.view.stats();
      // (frame time, the budget's measure (docs/PERFORMANCE.md): the worst frame in the last second, hitches over 50 ms, the slowest job)
      line.textContent = s.fps + " fps · worst " + s.worst + " ms · " + s.hitches + " hitches · " + s.calls + " draw calls · " + Math.round(s.triangles / 1000) + "k triangles" + (s.lighter ? " · lighter " + s.lighter + "×" : "") + (s.job && s.job.ms > 16 ? " · slow: " + s.job.name + " " + s.job.ms + " ms" : "") + featureTime() + (opened ? " · opened (s): " + opened : "");
    }, 1000);
  }

  // ----- The Sit and Use buttons, and the keys' labels beside you -----
  /** @param {[string, string][]} list */
  function prompts(list) {
    let box = document.getElementById("worldPrompts");
    if (!box) {
      box = document.createElement("div");
      box.id = "worldPrompts";
      box.className = "worldPrompts";
      box.setAttribute("aria-hidden", "true"); // (the buttons say the same, for everyone)
      $("worldApp").appendChild(box);
    }
    const keys = !window.matchMedia("(pointer: coarse)").matches;
    box.textContent = "";
    box.hidden = !keys || !list.length;
    for (const [key, words] of list) {
      const pill = document.createElement("span");
      pill.className = "worldPrompt";
      const k = document.createElement("kbd");
      k.textContent = key;
      pill.append(k, document.createTextNode(words));
      box.appendChild(pill);
    }
    if (!box.hidden && !movingPrompts) {
      // (follow you on the screen: beside your head)
      movingPrompts = true;
      const move = function () {
        const b = document.getElementById("worldPrompts");
        if (!b || b.hidden || !game.shown || !game.me) {
          movingPrompts = false;
          return;
        }
        const p = game.me.avatar().root.position.clone();
        p.y += 1.3;
        p.project(game.shown.view.camera);
        const rect = $("worldView").getBoundingClientRect();
        b.style.setProperty("--prompt-x", Math.round(((p.x + 1) / 2) * rect.width + 46) + "px");
        b.style.setProperty("--prompt-y", Math.round(((1 - p.y) / 2) * rect.height) + "px");
        b.classList.toggle("off", game.mode !== "play" || !$("worldTalk").hidden);
        requestAnimationFrame(move);
      };
      requestAnimationFrame(move);
    }
  }
  const SEATS = /** @type {Record<string, string>} */ ({ "city.bench": "the bench", "kit.bench": "the bench", "furniture.couch": "the sofa", "furniture.couch_pillows": "the sofa", "furniture.armchair": "the armchair", "furniture.armchair_pillows": "the armchair" });
  const VERBS = /** @type {Record<string, string[]>} */ ({ talk: ["Talk", "message-circle"], open: ["Open", "lock-open"], use: ["Use", "hand"], read: ["Read", "file-text"], push: ["Push", "hand"], getout: ["Get out", "log-out"], enter: ["Go in", "house"] });
  // The Sit button: Sit (on a seat when one's close), or Stand up; the Use button: what's close you can use
  /** @param {any} what */
  function seatChanged(what) {
    const button = document.getElementById("worldSit");
    if (!button) return;
    screen.useNow = what.use || null;
    const use = $("worldUse");
    use.hidden = !screen.useNow;
    if (screen.useNow) {
      const u = screen.useNow;
      const verb = u.verb ? (u.verb === "ride" ? ["Get in", u.vehicle === "boat" ? "sailboat" : "car"] : VERBS[u.verb] || ["Use", "hand"]) : ["Play", "gamepad-2"];
      use.textContent = "";
      use.append(app().iconElement(verb[1]));
      const words = document.createElement("span");
      words.textContent = verb[0];
      use.append(words);
      use.title = verb[0] + " (F)";
      use.setAttribute("aria-label", verb[0] + (u.e && u.e.n ? ": " + u.e.n : ""));
    }
    const where = what.seat ? SEATS[what.seat] || (/stool/.test(what.seat) ? "the stool" : "the chair") : "";
    const words = what.sitting ? "Stand up" : where ? "Sit on " + where : "Sit down";
    button.querySelector("span").textContent = what.sitting ? "Stand" : "Sit";
    button.title = words + " (E)";
    button.setAttribute("aria-label", words);
    button.classList.toggle("near", Boolean(where) && !what.sitting);
    // (with a keyboard: little key labels next to you, "E Sit on the bench", "F Open")
    /** @type {[string, string][]} */
    const list = [];
    if (where && !what.sitting) list.push(["E", words]);
    if (what.sitting) list.push(["E", "Stand up"]);
    if (screen.useNow) list.push(["F", use.title.replace(" (F)", "")]);
    prompts(list);
  }

  // ----- Stopping and showing -----
  function stop() {
    clearInterval(statsTimer);
    $("worldStats").hidden = true;
    keepPlace();
    game.close(); // (the features, last opened first)
    if (game.builder) game.builder.stop();
    game.builder = null;
    game.setMode("play");
    // (with your changes: the island's pieces, or your home's, and the others as they were)
    game.save.keep();
    if (game.me) game.me.stop();
    game.me = null;
    if (game.shown) game.shown.stop();
    game.shown = null;
    game.redraw(); // (no island: its buttons, the hotbar, the rooms… as they should be)
  }
  const assetsFrom = () => {
    const base = /** @type {HTMLScriptElement} */ (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    return new URL("../../assets/world/", base).href;
  };
  // How long opening took, step by step (seconds since the tap, or since show()): on the speed readout
  let since = 0;
  let steps = "";
  let opened = ""; // (the last opening's steps)
  const step = (/** @type {string} */ name) => (steps += (steps ? ", " : "") + name + " " + ((performance.now() - since) / 1000).toFixed(1));
  // World is opening and your island is still coming from the server: the 3D modules and the files every
  // map needs start now, alongside it. show() asks for the same ones, so a problem is said there
  /** @param {number} tapped when World was tapped (performance.now()) */
  async function prepare(tapped) {
    since = tapped;
    if (!app().has3D()) return;
    game.prepare(assetsFrom(), null); // (the features' own reading: your farm)
    import("../people/avatar.js").catch(() => {});
    import("../people/walk.js").catch(() => {});
    const view = await import("../render/view.js");
    view.startLoading(assetsFrom(), game.device.quality());
  }
  // Show the open map in 3D (again, after the quality changes)
  async function show() {
    since = since || performance.now();
    steps = "";
    step("island");
    await game.save.now();
    stop();
    const holder = $("worldView");
    holder.textContent = "";
    if (!app().has3D()) {
      app().say("This device can't show 3D worlds (its browser has 3D graphics, called WebGL, turned off or missing). Try another device, or a newer browser.", false, true);
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.id = "worldCanvas";
    canvas.setAttribute("aria-label", "Your island, in 3D. Drag to look around, pinch or scroll to zoom.");
    holder.appendChild(canvas);
    const assetsBase = assetsFrom();
    game.prepare(assetsBase, map());
    try {
      // (the 3D modules, loaded alongside the screen's buttons: only when World shows)
      const [view, avatar, walk] = await Promise.all([import("../render/view.js"), import("../people/avatar.js"), import("../people/walk.js"), app().ready()]);
      game.parts = { avatar, walk, view, assetsBase };
      step("code");
      view.startLoading(assetsBase, game.device.quality());
      // (you: loading alongside the island; a problem is said below, once the island shows)
      const coming = avatar.makeAvatar(assetsBase, visiting() ? app().myLook() : game.world.settings.avatar);
      coming.catch(() => {});
      // (coming in or out of your home: by the door; a development link: where it says; otherwise where you were)
      let arrive = screen.coming ? null : game.arriveAt;
      let where = screen.coming || arrive ? null : place();
      feature("things").reset(); // (your drawings, games… fetched again: the newest)
      feature("model-maker").reset(); // (your models: fetched again)
      // (the big world: the land near where you'll be is made first)
      const land = map().indoor ? null : await game.maps.land();
      step("land");
      // (a spot (the scene's metres) inside this land, not at its very edge)
      const inLand = (/** @type {number} */ x, /** @type {number} */ z) => {
        const [a, b, c, d] = land.bounds.map((/** @type {number} */ v) => v * 16);
        return x + 16 >= a + 1 && z + 16 >= b + 1 && x + 16 < c - 1 && z + 16 < d - 1;
      };
      // (where you were is past the edge of this land (from when your land was 16 km): start by your cottage, camera and all)
      if (where && where.spot && land && !inLand(where.spot.x, where.spot.z)) where = null;
      // (a link's spot past the land's edge: the map's own start, and it says so once you're there)
      let arriveSays = "";
      if (arrive && land && !inLand(arrive.x, arrive.z)) {
        arrive = null;
        arriveSays = "The place in that World link is past the edge of this map: you're at its start.";
      }
      const near = screen.coming ? { x: 16, z: 13.5 } : arrive ? { x: arrive.x + 16, z: arrive.z + 16 } : where && where.spot ? { x: where.spot.x + 16, z: where.spot.z + 16 } : null;
      const things = feature("things");
      const models = feature("model-maker");
      const shown = await view.showWorld(
        canvas,
        Object.assign(
          {
            chunks: game.world.chunks,
            quality: game.device.quality(),
            assetsBase,
            links: (/** @type {any} */ ref, /** @type {any} */ id) => things.link(ref, id),
            customModel: (/** @type {any} */ id) => models.modelBuilt(id),
            home: map().indoor ? game.world.room || 16 : false,
            land,
            near,
            distance: game.device.distance(),
            step,
            readOnly: Boolean(map().readOnly),
          },
          feature("island-look").lookNow(game),
        ),
      );
      if (!holder.contains(canvas)) {
        shown.stop(); // (closed, or shown again, while it was loading)
        return;
      }
      game.shown = shown;
      showStats();
      feature("coins").load();
      app().say("Getting your avatar ready…", true);
      let me;
      try {
        me = await coming;
      } catch (problem) {
        // (the island without you: you can still look around it)
        app().say("Couldn't load your avatar (" + (problem && problem.message ? problem.message : "something went wrong") + "). Try again later; you can still look around.", false, true);
        $("worldHint").hidden = false;
        return;
      }
      if (game.shown !== shown) return;
      const home = feature("home");
      game.me = walk.startWalking(shown, me, {
        // (a link's spot: on top of what's there (a cliff's rock, not the ground under it); a map's own first arrival spot)
        start: screen.coming ? shown.comeIn(screen.comingFrom) : arrive ? { x: arrive.x, z: arrive.z, face: arrive.face, y: shown.topAt ? shown.topAt(arrive.x, arrive.z) : null, near: true } : (where && where.spot) || (map().start ? map().start(game) : null),
        camera: screen.coming ? null : where,
        indoor: Boolean(map().indoor),
        followCamera: game.device.get("follow") !== "off",
        onLeave: () => home.goOutside(),
        onRoom: (/** @type {number} */ cx) => home.goRoom(cx),
        stick: $("worldStick"),
        jump: $("worldJump"),
        sit: $("worldSit"),
        onNear: seatChanged,
        onUse: (/** @type {any} */ u) => game.emit("thing:used", { use: u }), // (features/adventures)
        onVehicle: (/** @type {any} */ e, /** @type {any} */ from) => game.emit("vehicle:left", { e, from }), // (features/vehicles)
      });
      screen.coming = false;
      screen.comingFrom = null;
      app().say("");
      step("ready");
      opened = steps;
      since = 0; // (the next show is timed by itself)
      // (a development link's place: past the edge, or nowhere to stand near it: said now, for a while)
      if (arrive && game.me.startProblem && game.me.startProblem()) arriveSays = "There's nowhere to stand near the place in that World link.";
      if (arriveSays) {
        app().say(arriveSays, false, true);
        setTimeout(() => app().say(""), 6000);
      }
      game.setMode("play");
      game.redraw();
      $("worldHint").hidden = false;
      game.watchFrames(shown.view);
      game.open(); // (the features: island look, your pet, adventures, everyone else here…)
    } catch (problem) {
      app().say("Couldn't show your island: " + (problem && problem.message ? problem.message : "something went wrong") + ".", false, true);
    }
  }

  // ----- A save that clashed (another device changed a piece of this world) -----
  // Take the newest from the server (game.go calls this before showing where you're going; → false if it couldn't)
  async function takeNewest() {
    try {
      const fresh = await app().Server.worldChunks(game.world.id);
      // (a visitor's through the visitor's word filter, as when they came)
      game.world.chunks = visiting() ? (await feature("together").cleanForVisitor(fresh, game.world.settings)).chunks : fresh;
    } catch (problem) {
      app().say("Not saved: " + app().friendlyError(problem), false, true);
      return false;
    }
    // (inside your home, but it isn't on the server: back out on the island, never an empty screen)
    if (map().indoor && !game.world.chunks.some((/** @type {any} */ c) => c.cx === 16 && c.cz === 16)) game.maps.enter("myLand");
    if (map().indoor && !game.world.chunks.some((/** @type {any} */ c) => c.cx === game.world.room && c.cz === 16)) game.world.room = 16;
    return true;
  }
  function newestSays() {
    app().say("Your island was changed somewhere else (another device?), so this is the newest. Your last change might need doing again.", false, true);
    setTimeout(() => app().say(""), 6000);
  }
  // A save clashed while you're here (the core calls this; not while going somewhere): show the newest, the same place
  async function showNewest() {
    if (!(await takeNewest())) return;
    const wasBuilding = game.mode === "build";
    if (game.shown) game.shown.changed = () => false;
    game.showingNewest = true;
    await show();
    if (wasBuilding) await feature("build").enter();
    newestSays();
  }
  // "Not saved yet… / Saving… / Saved" (by the Build panel)
  /** @param {string} words */
  function savedSays(words) {
    const s = document.getElementById("worldSaved");
    if (s) s.textContent = words;
  }

  // The page's shared parts as they should be now (game.redraw): the play bar, the
  // page's look in Build, the name (yours to change only on your own island), whose
  // island it is, Explore's words (Home in the big world), the hint
  function page() {
    if (typeof document === "undefined" || !document.getElementById("worldBuildPanel")) return; // (no page: Node checks)
    const building = game.mode === "build";
    const vis = visiting();
    $("worldPlay").hidden = !game.me;
    $("worldPlay").classList.toggle("building", building); // (Build: just the stick, above the build panel)
    $("worldApp").classList.toggle("building", building);
    /** @type {HTMLInputElement} */ ($("worldName")).readOnly = vis;
    $("worldWhose").hidden = !vis;
    if (vis) $("worldWhose").textContent = map().preview ? "Try things out: nothing here is saved" : map().big ? "Everyone's world: explore it" : app().nameOf(game.world.owner) + "'s island";
    // (Explore: off to the big world; there: Home, back to your own land)
    const shared = Boolean(map().big);
    const travel = $("worldTravel");
    travel.textContent = "";
    travel.append(app().iconElement(shared ? "house" : "mountain"));
    const words = document.createElement("span");
    words.textContent = shared ? "Home" : "Explore";
    travel.append(words);
    travel.title = shared ? "Back to your own land" : "Explore the big world";
    travel.setAttribute("aria-label", travel.title);
    if (building) $("worldHint").hidden = true;
  }

  const screen = {
    page,
    prepare,
    show,
    stop,
    showStats,
    seatChanged,
    prompts,
    place,
    wasInside,
    keepPlace,
    takeNewest,
    newestSays,
    showNewest,
    savedSays,
    /** @type {any} */ useNow: null, // (the thing next to you that you can use: the Play/Use button)
    coming: false, // (coming in or out of your home: start by the door…)
    /** @type {number | null} */ comingFrom: null, // (…or by the doorway from this room)
  };
  return screen;
}

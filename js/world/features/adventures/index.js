// Sunrise World's feature: adventures. Rules on things (Maker's blocks:
// adventure.js runs them): talking, quests, doors that open, sounds, the
// treasure hunt example; the rules editor; the banner and the talk box.
// (Sunrise's own names, like Server and the Maker's, are read directly:
// they're the app's, typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)
// (what these functions keep on themselves between calls)
worldBanner.timer = undefined;
worldShowQuests.island = undefined;

// ----- Rules: things that do things (phase 7: js/world/adventure.js) -----
// World's own blocks, in Maker's block editor (set "world": never in a
// Maker game). Kinds reuse Maker's colours.
const worldRuleKinds = [
  ["when", "When", "zap"],
  ["looks", "Talk", "message-circle"],
  ["move", "Do", "sparkles"],
  ["points", "Notes", "bookmark"],
  ["control", "Control", "rotate-cw"],
  ["checks", "Checks", "circle-help"],
];
const worldVerbs = [
  ["talk", "talk to"],
  ["open", "open"],
  ["use", "use"],
  ["read", "read"],
  ["push", "push"],
];
const worldSoundNames = ["chime", "magic", "door", "win", "oops"].map((s) => [s, s]);
const worldRuleBlocks = [
  { type: "w_use", kind: "when", shape: "hat", words: "when you {verb} this", f: { verb: { choose: worldVerbs, value: "talk" } } },
  { type: "w_near", kind: "when", shape: "hat", words: "when you come near this" },
  { type: "w_start", kind: "when", shape: "hat", words: "when the island opens" },
  { type: "w_receive", kind: "when", shape: "hat", words: "when this gets the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_every", kind: "when", shape: "hat", words: "every {s} seconds", f: { s: { number: [0.5, 600], value: 5 } } },
  { type: "w_say", kind: "looks", words: "say {text}", f: { text: { text: 120, value: "Hello!" } } },
  { type: "w_ask", kind: "looks", words: "ask {text} answers {a} or {b}", f: { text: { text: 80, value: "Do you want to help?" }, a: { text: 20, value: "Yes" }, b: { text: 20, value: "No" } } },
  { type: "w_quest", kind: "looks", words: "start a quest: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_done", kind: "looks", words: "quest done: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_banner", kind: "looks", words: "show {text} big", f: { text: { text: 40, value: "Well done!" } } },
  { type: "w_open", kind: "move", words: "open this" },
  { type: "w_close", kind: "move", words: "close this" },
  { type: "w_light", kind: "move", words: "turn the light {how}", f: { how: { choose: [["on", "on"], ["off", "off"], ["switch", "on or off"]], value: "on" } } },
  { type: "w_hide", kind: "move", words: "hide this" },
  { type: "w_show", kind: "move", words: "show this" },
  { type: "w_spin", kind: "move", words: "spin round" },
  { type: "w_hop", kind: "move", words: "hop" },
  { type: "w_take", kind: "move", words: "take me to {thing}", f: { thing: { choose: "worldThings", value: "" } } },
  { type: "w_sound", kind: "move", words: "play sound {name}", f: { name: { choose: worldSoundNames, value: "chime" } } },
  { type: "w_set", kind: "points", words: "set note {box} to {n}", f: { box: { text: 20, value: "key" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_add", kind: "points", words: "add {n} to note {box}", f: { n: { number: [-9999, 9999], value: 1 }, box: { text: 20, value: "stars" } } },
  { type: "w_wait", kind: "control", words: "wait {s} seconds", f: { s: { number: [0, 60], value: 1 } } },
  { type: "w_send", kind: "control", words: "send the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_if", kind: "control", shape: "c", words: "if {cond}" },
  { type: "w_ifelse", kind: "control", shape: "c2", words: "if {cond}", words2: "else" },
  { type: "w_repeat", kind: "control", shape: "c", words: "repeat {n} times", f: { n: { number: [1, 50], value: 3 } } },
  { type: "w_compare", kind: "checks", shape: "check", words: "note {box} {op} {n}", f: { box: { text: 20, value: "key" }, op: { choose: [["=", "is"], [">", "is more than"], ["<", "is less than"]], value: "=" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_answer", kind: "checks", shape: "check", words: "the answer was {text}", f: { text: { text: 20, value: "Yes" } } },
  { type: "w_isopen", kind: "checks", shape: "check", words: "{thing} is open", f: { thing: { choose: "worldThings", value: "this" } } },
];
if (typeof makerBlockList !== "undefined" && !makerBlockInfo.w_use)
  for (const b of worldRuleBlocks) {
    const info = Object.assign({ set: "world", shape: "step" }, b);
    makerBlockList.push(info);
    makerBlockInfo[b.type] = info;
  }

let worldAdventure = null;
async function worldStartAdventure() {
  worldStopAdventure();
  if (!game.shown || !game.me || game.mode === "build") return;
  let adventure;
  try {
    adventure = await import("./adventure.js"); // (loaded when the rules start)
  } catch (problem) {
    return;
  }
  const shown = game.shown;
  if (!shown || shown !== game.shown || game.mode === "build" || worldAdventure) return;
  worldAdventure = adventure.startAdventure(shown, {
    walk: game.me,
    clean: (b) => (typeof makerCleanStacks === "function" ? makerCleanStacks(b, "world") : []),
    say: (name, words) => worldTalk(name, words, [["Next", true]]),
    ask: (name, words, answers) => worldTalk(name, words, answers.length ? answers.map((a) => [a, a]) : [["OK", ""]]),
    banner: worldBanner,
    quests: worldShowQuests,
    sound: worldSound,
    face: function (actor) {
      if (!game.me) return;
      const me = game.me.spot();
      actor.face(me.x, me.z);
    },
    problem: (name, problem) => game.app.say((name ? name + ": " : "") + (problem && problem.message ? problem.message : "its rules stopped"), false, true),
    cancel: () => worldTalkClose(null),
  });
  // (each picture: who you're near, the timers)
  if (!shown.adventureTick) {
    shown.adventureTick = true;
    shown.view.onTick(function (t, dt) {
      if (worldAdventure && game.shown === shown && game.me && game.mode === "play") worldAdventure.tick(dt || 0, game.me.spot());
    });
  }
}
function worldStopAdventure() {
  if (worldAdventure) worldAdventure.stop();
  worldAdventure = null;
  worldShowQuests([]);
  if (game.shown && game.shown.resetActors) game.shown.resetActors(); // (back to how it's built)
}
// Using a thing: its rules (talk, open…), or an arcade machine's game
function worldUseThing(u) {
  if (u && u.verb === "enter") return game.ask("home").goInside();
  if (u && u.verb === "ride") return game.me && game.me.ride(u);
  if (u && u.verb === "getout") {
    if (game.me && !game.me.getOut()) {
      game.app.say("Get closer to land (or the dock) to get out.", false, true);
      setTimeout(() => game.app.say(""), 3000);
    }
    return;
  }
  if (u && u.e) {
    if (worldAdventure) worldAdventure.use(u.e);
  } else game.ask("things").playArcade(u);
}
// Talking: a box at the bottom with who's talking, the words, and Next (or the answers)
let worldTalkDone = null;
function worldTalk(name, words, buttons) {
  worldTalkClose(null);
  return new Promise(function (resolve) {
    worldTalkDone = resolve;
    const box = document.getElementById("worldTalk");
    document.getElementById("worldTalkName").textContent = name || "";
    document.getElementById("worldTalkName").hidden = !name;
    document.getElementById("worldTalkWords").textContent = words;
    const row = document.getElementById("worldTalkButtons");
    row.textContent = "";
    for (const [label, value] of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", () => worldTalkClose(value));
      row.appendChild(b);
    }
    box.hidden = false;
    document.getElementById("worldPlay").classList.add("talking");
    if (game.me) game.me.pause(true); // (you stand still while you talk)
    /** @type {HTMLElement} */ (row.firstChild).focus();
  });
}
function worldTalkClose(value) {
  const done = worldTalkDone;
  worldTalkDone = null;
  const box = document.getElementById("worldTalk");
  if (box) box.hidden = true;
  const play = document.getElementById("worldPlay");
  if (play) play.classList.remove("talking");
  if (done && game.me && game.mode === "play") game.me.pause(false);
  if (done) done(value);
}
// A big message in the middle (a quest done, "You found it!")
function worldBanner(words) {
  const b = document.getElementById("worldBanner");
  if (!b) return;
  b.textContent = words;
  b.hidden = false;
  b.classList.remove("pop");
  void b.offsetWidth;
  b.classList.add("pop");
  clearTimeout(worldBanner.timer);
  worldBanner.timer = setTimeout(() => (b.hidden = true), 2800);
}
// Your quests on this island (from its rules), top left
function worldShowQuests(list) {
  worldShowQuests.island = list;
  game.emit("quests:changed", {}); // (the quest list: features/coins)
}
function worldSound(name) {
  if (typeof playSunriseNotes !== "function") return;
  const notes = {
    chime: [[0, 880, 0.15, 0.15], [0.12, 1320, 0.3, 0.15]],
    magic: [[0, 660, 0.1, 0.12], [0.08, 880, 0.1, 0.12], [0.16, 1100, 0.1, 0.12], [0.24, 1320, 0.3, 0.12]],
    door: [[0, 196, 0.12, 0.2], [0.1, 147, 0.2, 0.2]],
    win: [[0, 523, 0.15, 0.18], [0.15, 659, 0.15, 0.18], [0.3, 784, 0.35, 0.18]],
    oops: [[0, 330, 0.15, 0.15], [0.15, 262, 0.3, 0.15]],
  }[name];
  if (notes) playSunriseNotes(notes);
}
// A thing's rules: its name, and its blocks (Maker's editor, World's blocks)
function worldOpenRules(e) {
  if (!game.builder || typeof makerBlocksEditor !== "function") return;
  let stacks = makerCleanStacks(e.b || [], "world");
  let dialog = document.getElementById("worldRulesDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldRulesDialog";
  const h = document.createElement("h3");
  h.textContent = "Rules: what it does";
  const label = document.createElement("label");
  label.className = "worldRulesName";
  const words = document.createElement("span");
  words.textContent = "Its name";
  const name = document.createElement("input");
  name.id = "worldRulesName";
  name.maxLength = 30;
  name.value = e.n || "";
  name.placeholder = "The king, Treasure chest…";
  name.autocomplete = "off";
  label.append(words, name);
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Start with a When block (like “when you talk to this”), then put blocks under it. Try it in Play.";
  const holder = document.createElement("div");
  holder.id = "worldRulesBlocks";
  holder.className = "worldRulesBlocks";
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  let keep = false;
  cancel.addEventListener("click", () => /** @type {HTMLDialogElement} */ (dialog).close());
  done.addEventListener("click", () => ((keep = true), /** @type {HTMLDialogElement} */ (dialog).close()));
  close.append(cancel, done);
  dialog.append(h, label, p, holder, close);
  dialog.addEventListener("close", function () {
    dialog.remove();
    if (keep && game.builder) game.builder.setRules(e, { n: name.value.trim().slice(0, 30), b: makerCleanStacks(stacks, "world") });
  });
  document.body.appendChild(dialog);
  /** @type {HTMLDialogElement} */ (dialog).showModal();
  const named = () => (game.shown ? game.shown.entries.filter((x) => x.n && x !== e).map((x) => [x.n, x.n]) : []);
  const ed = makerBlocksEditor(holder, {
    stacks,
    things: () => [],
    set: "world",
    kinds: worldRuleKinds,
    choices: { worldThings: () => [["", "(pick a thing)"], ["this", "this"]].concat(named()) },
    before: function () {},
    changed: function () {},
    setStacks: (s) => (stacks = s),
  });
  if (ed && ed.show) ed.show();
  /** @type {any} */ (dialog).worldEditor = ed; // (for tests)
  /** @type {any} */ (dialog).worldStacks = () => stacks;
}
// The example: a king with a key, and a treasure chest that only opens once you've talked to him
async function worldPlaceTreasureHunt() {
  if (!game.builder || !game.shown) return;
  const B = function (type, f, extra) {
    const b = makerNewBlock(type);
    Object.assign(b.f, f || {});
    return Object.assign(b, extra || {});
  };
  const t = game.shown.view.controls.target;
  const [tx, tz] = game.shown.toTiles(t.x, t.z);
  const place = async function (id, x, z, rules) {
    if (game.builder.state().picked !== id) game.builder.pickTray({ id, w: 1 });
    await game.builder.tapTile(x, z);
    const e = game.builder.selected();
    if (e && e.a === id) game.builder.setRules(e, rules);
    return e;
  };
  await place("sunrise.person_knight", tx - 1, tz, {
    n: "The king",
    b: [
      { id: makerId(), x: 16, y: 16, blocks: [B("w_start"), B("w_quest", { text: "Talk to the king" })] },
      {
        id: makerId(),
        x: 16,
        y: 140,
        blocks: [
          B("w_use", { verb: "talk" }),
          B("w_say", { text: "Hello, traveller! I'm the king of this island." }),
          B("w_say", { text: "My treasure is in the chest. Here's the key!" }),
          B("w_set", { box: "key", n: 1 }),
          B("w_done", { text: "Talk to the king" }),
          B("w_quest", { text: "Open the treasure chest" }),
        ],
      },
    ],
  });
  await place("sunrise.chest", tx + 1, tz, {
    n: "Treasure chest",
    b: [
      {
        id: makerId(),
        x: 16,
        y: 16,
        blocks: [
          B("w_use", { verb: "open" }),
          B("w_ifelse", {}, { cond: B("w_compare", { box: "key", op: "=", n: 1 }), body: [B("w_open"), B("w_done", { text: "Open the treasure chest" })], body2: [B("w_say", { text: "It's locked. Maybe the king has the key?" })] }),
        ],
      },
    ],
  });
  game.builder.pickTray(null);
  game.ask("build").changed(game.builder.state());
  game.app.say("A king and a treasure chest! Press Play, then talk to the king.");
  setTimeout(() => game.app.say(""), 5000);
}

export default {
  name: "adventures",
  setup(g) {
    game = g;
  },
  open(g) {
    worldStartAdventure();
    g.on("thing:used", ({ use }) => worldUseThing(use)); // (the one listener: using the thing near you)
  },
  // (Build: the rules wait; back to playing: they start again)
  mode(g, m) {
    if (m === "build") worldStopAdventure();
    else worldStartAdventure();
  },
  close() {
    worldStopAdventure();
  },
  // (what the old screen files and the tests still ask of it: world-things.js's old names, compat.js)
  get adventure() {
    return worldAdventure;
  },
  start: () => worldStartAdventure(),
  stop: () => worldStopAdventure(),
  use: (u) => worldUseThing(u),
  talk: (name, words, buttons) => worldTalk(name, words, buttons),
  banner: (words) => worldBanner(words),
  islandQuests: () => worldShowQuests.island,
  openRules: (e) => worldOpenRules(e),
  placeTreasureHunt: () => worldPlaceTreasureHunt(),
};

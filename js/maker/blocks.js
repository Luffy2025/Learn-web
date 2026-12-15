// Sunrise Maker: the blocks (docs/MAKER-PLAN.md)
//
// A thing's rules are stacks of blocks that snap together:
//   ╭ when the space key is pressed ╮   ← a When block: a stack starts here
//   │ if ⟨touching anything⟩         │   ← If wraps round other blocks
//   │   jump 12 high                 │
//   ╰────────────────────────────────╯
// Saved as data (the game never runs code someone typed):
//   stack = { id, x, y, blocks: [block, block…] }
//   block = { id, type, f: { field: value }, cond: block or null,
//             body: [blocks] (If, Repeat), body2: [blocks] (Else) }
// Blocks are dragged from the shelf (or tapped: added where the glowing
// line is), moved by dragging (a block takes the ones under it with it),
// and deleted by dragging them back onto the shelf.
//
// makerBlocksEditor(holder, { stacks, things, changed, before }) builds it:
//   stacks: the thing's stacks (changed in place)
//   set, kinds, choices: another app's own blocks (Sunrise World's rules:
//     its blocks have set "world"; they're never in a Maker game)
//   things: () => [[id, name]] (for "touching …")
//   before: called just before anything changes (for Undo)
//   changed: called after anything changes (to save)

const makerKinds = [
  ["when", "When", "zap"],
  ["move", "Move", "arrow-up-right"],
  ["looks", "Looks", "eye"],
  ["sound", "Sound", "volume-2"],
  ["points", "Points", "trophy"],
  ["control", "Control", "rotate-cw"],
  ["checks", "Checks", "circle-help"],
];
const makerKeys = [
  ["space", "space"],
  ["left", "left arrow"],
  ["right", "right arrow"],
  ["up", "up arrow"],
  ["down", "down arrow"],
  ["w", "W"],
  ["a", "A"],
  ["s", "S"],
  ["d", "D"],
  ["enter", "Enter"],
];
const makerSounds = ["boing", "coin", "jump", "hit", "pop", "win", "lose", "laser", "door", "step", "meow", "drum", "bell", "whoosh", "magic", "splash"].map((s) => [s, s]);
const makerBoxes = [
  ["points", "points"],
  ["lives", "lives"],
];
// Every block: its kind (colour), shape, words ({name} = a box to fill
// in) and what can go in the boxes. Shapes: "hat" (a stack starts with
// it), "step", "c" (wraps round blocks), "c2" (If… Else), "check" (fits in
// an If). end: nothing can go under it
const makerBlockList = [
  { type: "start", kind: "when", shape: "hat", words: "when the game starts" },
  { type: "tapped", kind: "when", shape: "hat", words: "when this is tapped" },
  { type: "key", kind: "when", shape: "hat", words: "when the {key} key is {how}", f: { key: { choose: makerKeys, value: "space" }, how: { choose: [["pressed", "pressed"], ["up", "let go"]], value: "pressed" } } },
  { type: "touch", kind: "when", shape: "hat", words: "when this touches {what}", f: { what: { choose: "things", value: "anything" } } },
  { type: "timer", kind: "when", shape: "hat", words: "when {s} seconds have passed", f: { s: { number: [0, 600], value: 3 } } },
  { type: "scene", kind: "when", shape: "hat", words: "when this scene opens" },
  { type: "receive", kind: "when", shape: "hat", words: "when I receive {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "every", kind: "when", shape: "hat", words: "every {s} seconds", f: { s: { number: [0.1, 600], value: 1 } } },
  { type: "copied", kind: "when", shape: "hat", words: "when I start as a copy" },
  { type: "reach", kind: "when", shape: "hat", words: "when {box} reach {n}", f: { box: { choose: "boxes", value: "points" }, n: { number: [-9999, 9999], value: 10 } } },

  { type: "move", kind: "move", words: "move {dir} {n} steps", f: { dir: { choose: [["right", "right →"], ["left", "left ←"], ["up", "up ↑"], ["down", "down ↓"]], value: "right" }, n: { number: [-1000, 1000], value: 10 } } },
  { type: "jump", kind: "move", words: "jump {n} high", f: { n: { number: [0, 60], value: 12 } } },
  { type: "goto", kind: "move", words: "go to x {x} y {y}", f: { x: { number: [-2000, 2000], value: 0 }, y: { number: [-2000, 2000], value: 0 } } },
  { type: "glide", kind: "move", words: "glide to x {x} y {y} in {s} seconds", f: { x: { number: [-2000, 2000], value: 0 }, y: { number: [-2000, 2000], value: 0 }, s: { number: [0, 60], value: 1 } } },
  { type: "turn", kind: "move", words: "turn {n} degrees", f: { n: { number: [-360, 360], value: 15 } } },
  { type: "towards", kind: "move", words: "move {n} steps towards {what}", f: { n: { number: [0, 100], value: 4 }, what: { choose: "thingsOnly", value: "" } } },
  { type: "randomspot", kind: "move", words: "go to a random place" },

  { type: "show", kind: "looks", words: "show" },
  { type: "hide", kind: "looks", words: "hide" },
  { type: "say", kind: "looks", words: "say {text} for {s} seconds", f: { text: { text: 60, value: "Hello!" }, s: { number: [0, 60], value: 2 } } },
  { type: "grow", kind: "looks", words: "change size by {n} %", f: { n: { number: [-100, 500], value: 10 } } },
  { type: "nextcostume", kind: "looks", words: "next costume" },
  { type: "costume", kind: "looks", words: "switch to costume {n}", f: { n: { number: [1, 20], value: 1 } } },
  { type: "ask", kind: "looks", words: "ask {text} and wait for the answer", f: { text: { text: 60, value: "What's your name?" } } },

  { type: "sound", kind: "sound", words: "play sound {name}", f: { name: { choose: makerSounds, value: "boing" } } },

  { type: "add", kind: "points", words: "add {n} to {box}", f: { n: { number: [-9999, 9999], value: 1 }, box: { choose: "boxes", value: "points" } } },
  { type: "set", kind: "points", words: "set {box} to {n}", f: { box: { choose: "boxes", value: "points" }, n: { number: [-9999, 9999], value: 0 } } },
  { type: "random", kind: "points", words: "set {box} to a random number from {a} to {b}", f: { box: { choose: "boxes", value: "points" }, a: { number: [-9999, 9999], value: 1 }, b: { number: [-9999, 9999], value: 10 } } },

  { type: "wait", kind: "control", words: "wait {s} seconds", f: { s: { number: [0, 60], value: 1 } } },
  { type: "send", kind: "control", words: "send message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "copy", kind: "control", words: "make a copy of this" },
  { type: "if", kind: "control", shape: "c", words: "if {cond}" },
  { type: "ifelse", kind: "control", shape: "c2", words: "if {cond}", words2: "else" },
  { type: "repeat", kind: "control", shape: "c", words: "repeat {n} times", f: { n: { number: [1, 1000], value: 10 } } },
  { type: "forever", kind: "control", shape: "c", end: true, words: "repeat forever" },
  { type: "remove", kind: "control", end: true, words: "remove this" },
  { type: "win", kind: "control", end: true, words: "show “You win!”" },
  { type: "lose", kind: "control", end: true, words: "show “Game over”" },
  { type: "restart", kind: "control", end: true, words: "restart the game" },
  { type: "open", kind: "control", end: true, words: "open scene {scene}", f: { scene: { choose: "scenes", value: "next" } } },

  { type: "touching", kind: "checks", shape: "check", words: "touching {what}", f: { what: { choose: "things", value: "anything" } } },
  { type: "ground", kind: "checks", shape: "check", words: "standing on something" },
  { type: "answer", kind: "checks", shape: "check", words: "the answer is {text}", f: { text: { text: 60, value: "yes" } } },
  { type: "held", kind: "checks", shape: "check", words: "the {key} key is held down", f: { key: { choose: makerKeys, value: "space" } } },
  { type: "compare", kind: "checks", shape: "check", words: "{box} {op} {n}", f: { box: { choose: "boxes", value: "points" }, op: { choose: [[">", "more than"], ["<", "less than"], ["=", "equal to"]], value: ">" }, n: { number: [-9999, 9999], value: 10 } } },
];
const makerBlockInfo = Object.fromEntries(makerBlockList.map((b) => [b.type, Object.assign({ shape: "step" }, b)]));
const makerMostBlocks = 500; // (in one thing)

function makerId() {
  return Math.random().toString(36).slice(2, 10);
}
function makerNewBlock(type) {
  const info = makerBlockInfo[type];
  const block = { id: makerId(), type, f: {} };
  for (const [name, field] of Object.entries(info.f || {})) block.f[name] = field.value;
  if (/{cond}/.test(info.words)) block.cond = null;
  if (info.shape === "c" || info.shape === "c2") block.body = [];
  if (info.shape === "c2") block.body2 = [];
  return block;
}
// How many blocks (with the ones inside)
function makerCount(blocks) {
  let n = 0;
  for (const b of blocks) n += 1 + (b.cond ? 1 : 0) + makerCount(b.body || []) + makerCount(b.body2 || []);
  return n;
}
// Only blocks that make sense (they come from the server, or a friend's copy)
// set: whose blocks ("maker", or "world" for Sunrise World's rules)
const makerBlockSet = (type) => (makerBlockInfo[type] && makerBlockInfo[type].set) || "maker";
function makerCleanStacks(raw, set) {
  set = set || "maker";
  const known = (type) => makerBlockInfo[type] && makerBlockSet(type) === set;
  const cleanList = (list, depth) =>
    (Array.isArray(list) ? list : [])
      .filter((b) => b && known(b.type) && makerBlockInfo[b.type].shape !== "check" && depth < 20)
      .map((b) => cleanBlock(b, depth));
  const cleanBlock = function (b, depth) {
    const info = makerBlockInfo[b.type];
    const out = makerNewBlock(b.type);
    out.id = typeof b.id === "string" && /^[a-z0-9]{4,12}$/.test(b.id) ? b.id : makerId();
    for (const [name, field] of Object.entries(info.f || {})) {
      const v = b.f && b.f[name];
      if (field.number && Number.isFinite(Number(v))) out.f[name] = Math.min(field.number[1], Math.max(field.number[0], Number(v)));
      else if (field.text && typeof v === "string") out.f[name] = v.slice(0, field.text);
      else if (field.choose && typeof v === "string" && v.length <= 40) out.f[name] = v;
    }
    if ("cond" in out) out.cond = b.cond && known(b.cond.type) && makerBlockInfo[b.cond.type].shape === "check" ? cleanBlock(b.cond, depth + 1) : null;
    if (out.body) out.body = cleanList(b.body, depth + 1);
    if (out.body2) out.body2 = cleanList(b.body2, depth + 1);
    return out;
  };
  return (Array.isArray(raw) ? raw : [])
    .map(function (s) {
      const first = s && Array.isArray(s.blocks) && s.blocks[0];
      const blocks = first && known(first.type) && makerBlockInfo[first.type].shape === "check" ? [cleanBlock(first, 0)] : cleanList(s && s.blocks, 0);
      return { id: s && typeof s.id === "string" ? s.id.slice(0, 12) : makerId(), x: Math.max(0, Math.min(4000, Number(s && s.x) || 0)), y: Math.max(0, Math.min(8000, Number(s && s.y) || 0)), blocks };
    })
    .filter((s) => s.blocks.length)
    .slice(0, 60);
}

// ----- Where a block is -----
// Gives back { list, index } (a block in a stack or inside another) or
// { slotOf } (a check in an If's box), or null
function makerFind(stacks, id) {
  const inList = function (list) {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (b.id === id) return { list, index: i };
      if (b.cond && b.cond.id === id) return { slotOf: b };
      const found = (b.body && inList(b.body)) || (b.body2 && inList(b.body2));
      if (found) return found;
    }
    return null;
  };
  for (const s of stacks) {
    const found = inList(s.blocks);
    if (found) return Object.assign(found, { stack: s });
  }
  return null;
}
function makerBlockById(stacks, id) {
  const at = makerFind(stacks, id);
  if (!at) return null;
  return at.slotOf ? at.slotOf.cond : at.list[at.index];
}

// ----- The editor -----
function makerBlocksEditor(holder, options) {
  const ed = {
    holder,
    stacks: options.stacks,
    kind: "when", // the shelf's kind showing
    caret: null, // where a tapped block goes: { after: id } or { into: id, which: "body" | "body2" }
    drag: null,
  };
  holder.textContent = "";
  holder.classList.add("mkBlocks");
  // The kinds (tabs) and the shelf
  const side = document.createElement("div");
  side.className = "mkSide";
  const kinds = document.createElement("div");
  kinds.className = "mkKinds";
  kinds.setAttribute("role", "tablist");
  kinds.setAttribute("aria-label", "Kinds of blocks");
  const shelf = document.createElement("div");
  shelf.className = "mkShelf";
  shelf.id = "mkShelf";
  side.append(kinds, shelf);
  // Where the stacks go
  const area = document.createElement("div");
  area.className = "mkArea";
  area.id = "mkArea";
  const sheet = document.createElement("div");
  sheet.className = "mkSheet";
  area.appendChild(sheet);
  const note = document.createElement("p");
  note.className = "mkNote";
  note.id = "mkNote";
  note.setAttribute("role", "status");
  holder.append(side, area, note);
  ed.shelf = shelf;
  ed.area = area;
  ed.sheet = sheet;
  ed.note = note;

  const say = function (words) {
    note.textContent = words || "";
  };
  ed.say = say;
  const change = function (work) {
    options.before();
    work();
    ed.show();
    options.changed();
  };

  // ----- Drawing a block -----
  const fieldElement = function (block, name, field, live) {
    let input;
    if (field.choose) {
      input = document.createElement("select");
      const choices =
        options.choices && options.choices[field.choose] ? options.choices[field.choose]()
        : field.choose === "things" ? [["anything", "anything"], ["edge", "the edge"]].concat(options.things())
        : field.choose === "thingsOnly" ? [["", "(pick a thing)"]].concat(options.things())
        : field.choose === "scenes" ? [["next", "the next scene"]].concat(options.scenes ? options.scenes() : [])
        : field.choose === "boxes" ? (options.boxes ? options.boxes() : makerBoxes)
        : field.choose;
      for (const [value, label] of choices) {
        const o = document.createElement("option");
        o.value = value;
        o.textContent = label;
        input.appendChild(o);
      }
      if (!choices.some(([v]) => v === block.f[name])) {
        const o = document.createElement("option");
        o.value = block.f[name];
        o.textContent = "(gone)";
        input.appendChild(o);
      }
      input.value = block.f[name];
    } else {
      input = document.createElement("input");
      if (field.number) {
        input.type = "number";
        input.inputMode = "decimal";
        input.min = String(field.number[0]);
        input.max = String(field.number[1]);
        input.value = String(block.f[name]);
        input.style.width = Math.max(3, String(block.f[name]).length + 1.5) + "ch";
      } else {
        input.type = "text";
        input.maxLength = field.text;
        input.value = block.f[name];
        input.style.width = Math.max(4, Math.min(16, block.f[name].length + 1.5)) + "ch";
      }
    }
    input.className = "mkField";
    input.setAttribute("aria-label", name);
    if (!live) {
      input.tabIndex = -1;
      input.disabled = true; // (on the shelf: just a picture of the block)
      return input;
    }
    input.addEventListener("change", function () {
      let value = input.value;
      if (field.number) {
        value = Number(value);
        if (!Number.isFinite(value)) value = field.value;
        value = Math.min(field.number[1], Math.max(field.number[0], value));
        input.value = String(value);
      }
      if (block.f[name] === value) return;
      options.before();
      block.f[name] = value;
      options.changed();
    });
    if (input.tagName === "INPUT")
      input.addEventListener("input", () => (input.style.width = Math.max(field.number ? 3 : 4, Math.min(16, input.value.length + 1.5)) + "ch"));
    return input;
  };
  const wordsRow = function (block, words, live) {
    const row = document.createElement("div");
    row.className = "mkRow";
    const info = makerBlockInfo[block.type];
    for (const part of words.split(/({\w+})/)) {
      if (!part) continue;
      const name = /^{(\w+)}$/.exec(part);
      if (!name) {
        const span = document.createElement("span");
        span.textContent = part;
        row.appendChild(span);
      } else if (name[1] === "cond") {
        const slot = document.createElement("span");
        slot.className = "mkSlot";
        slot.dataset.slot = block.id;
        if (block.cond) slot.appendChild(blockElement(block.cond, live));
        else slot.setAttribute("aria-label", "An empty box for a check");
        row.appendChild(slot);
      } else row.appendChild(fieldElement(block, name[1], info.f[name[1]], live));
    }
    return row;
  };
  const listElement = function (blocks, live) {
    const list = document.createElement("div");
    list.className = "mkList";
    for (const b of blocks) list.appendChild(blockElement(b, live));
    return list;
  };
  const blockElement = function (block, live) {
    const info = makerBlockInfo[block.type];
    const el = document.createElement("div");
    el.className = "mkBlock mk-" + info.kind + " mk-" + info.shape + (info.end ? " mkEnd" : "");
    el.dataset.id = block.id;
    el.dataset.type = block.type;
    el.appendChild(wordsRow(block, info.words, live));
    if (block.body) {
      const mouth = listElement(block.body, live);
      mouth.classList.add("mkMouth");
      mouth.dataset.into = block.id;
      mouth.dataset.which = "body";
      el.appendChild(mouth);
    }
    if (block.body2) {
      el.appendChild(wordsRow(block, info.words2, live));
      const mouth = listElement(block.body2, live);
      mouth.classList.add("mkMouth");
      mouth.dataset.into = block.id;
      mouth.dataset.which = "body2";
      el.appendChild(mouth);
    }
    if (block.body) {
      const foot = document.createElement("div");
      foot.className = "mkFoot";
      el.appendChild(foot);
    }
    if (live) {
      el.tabIndex = 0;
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", info.words.replace(/{\w+}/g, "…"));
      // After playing: how many times it happened (the "what went wrong" helper)
      const ran = options.ran && options.ran();
      if (ran) {
        const n = ran[block.id] || 0;
        const badge = document.createElement("span");
        badge.className = "mkRanBadge" + (n ? "" : " never");
        badge.textContent = info.shape === "check" ? (n ? "true ×" + n : "never true") : n ? "×" + n : "never";
        badge.title = info.shape === "check" ? (n ? "It was true " + n + (n === 1 ? " time" : " times") : "It was never true") : n ? "It happened " + n + (n === 1 ? " time" : " times") : "It never happened";
        el.classList.toggle("mkNever", !n);
        el.firstChild.appendChild(badge);
      }
    }
    return el;
  };
  ed.blockElement = blockElement;

  // ----- The shelf -----
  const showShelf = function () {
    kinds.textContent = "";
    for (const [id, name, icon] of options.kinds || makerKinds) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mkKind mk-" + id + (ed.kind === id ? " on" : "");
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(ed.kind === id));
      setIconLabel(b, icon, name);
      b.addEventListener("click", function () {
        ed.kind = id;
        showShelf();
      });
      kinds.appendChild(b);
    }
    shelf.textContent = "";
    // (Points: your own boxes to keep numbers in, like "food" or "coins")
    if (ed.kind === "points" && options.addBox) {
      const make = document.createElement("button");
      make.type = "button";
      make.id = "mkMakeBox";
      make.className = "mkMakeBox";
      setIconLabel(make, "plus", "Make a box");
      make.title = "A box keeps a number, like food or coins. Points and lives are boxes too.";
      make.addEventListener("click", async function () {
        if (await options.addBox()) {
          showShelf();
          ed.show();
        }
      });
      shelf.appendChild(make);
    }
    for (const info of makerBlockList.filter((b) => b.kind === ed.kind && (b.set || "maker") === (options.set || "maker"))) {
      const el = blockElement(makerNewBlock(info.type), false);
      el.classList.add("mkShelfBlock");
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", "Add the block: " + info.words.replace(/{\w+}/g, "…"));
      el.title = "Drag it into place, or tap to add it";
      el.dataset.add = info.type;
      el.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          tapAdd(info.type);
        }
      });
      shelf.appendChild(el);
    }
  };

  // ----- The stacks -----
  ed.show = function () {
    sheet.textContent = "";
    let bottom = 0;
    let right = 0;
    for (const s of ed.stacks) {
      const box = document.createElement("div");
      box.className = "mkStack";
      box.dataset.stack = s.id;
      const first = makerBlockInfo[s.blocks[0].type];
      if (first.shape !== "hat") box.classList.add("mkLoose"); // (no When on top: it won't run)
      box.style.left = s.x + "px";
      box.style.top = s.y + "px";
      box.appendChild(listElement(s.blocks, true));
      sheet.appendChild(box);
    }
    // (a stack that grew over the one under it pushes that one down)
    const boxes = [...sheet.querySelectorAll(".mkStack")].sort((a, b) => a.offsetTop - b.offsetTop);
    for (let i = 1; i < boxes.length; i++)
      for (let j = 0; j < i; j++) {
        const a = boxes[j];
        const b = boxes[i];
        const across = a.offsetLeft < b.offsetLeft + b.offsetWidth && b.offsetLeft < a.offsetLeft + a.offsetWidth;
        if (across && b.offsetTop < a.offsetTop + a.offsetHeight + 12 && b.offsetTop + b.offsetHeight > a.offsetTop) {
          const s = ed.stacks.find((t) => t.id === b.dataset.stack);
          s.y = a.offsetTop + a.offsetHeight + 16;
          b.style.top = s.y + "px";
        }
      }
    // (the sheet grows to fit the stacks, with room to add more)
    for (const box of sheet.children) {
      bottom = Math.max(bottom, box.offsetTop + box.offsetHeight);
      right = Math.max(right, box.offsetLeft + box.offsetWidth);
    }
    sheet.style.minHeight = bottom + 200 + "px";
    sheet.style.minWidth = right + 120 + "px";
    if (!ed.stacks.length) {
      const empty = document.createElement("p");
      empty.className = "mkEmpty";
      empty.textContent = "Drag blocks here (or tap them). Start with a yellow When block: it says when the blocks under it happen.";
      sheet.appendChild(empty);
    }
    showCaret();
  };
  const showCaret = function () {
    for (const el of sheet.querySelectorAll(".mkCaretAfter, .mkCaretInto")) el.classList.remove("mkCaretAfter", "mkCaretInto");
    if (!ed.caret) return;
    if (ed.caret.after) {
      const el = sheet.querySelector('.mkBlock[data-id="' + ed.caret.after + '"]');
      if (el) el.classList.add("mkCaretAfter");
      else ed.caret = null;
    } else if (ed.caret.into) {
      const el = sheet.querySelector('.mkMouth[data-into="' + ed.caret.into + '"][data-which="' + ed.caret.which + '"]');
      if (el) el.classList.add("mkCaretInto");
      else ed.caret = null;
    }
  };
  // Somewhere free for a new stack: under the others
  const freeSpot = function () {
    let y = 16;
    for (const box of sheet.querySelectorAll(".mkStack")) y = Math.max(y, box.offsetTop + box.offsetHeight + 24);
    return { x: 16, y };
  };

  // ----- Tap a block on the shelf: it goes where the glowing line is -----
  const tapAdd = function (type) {
    const info = makerBlockInfo[type];
    if (makerCount(ed.stacks.flatMap((s) => s.blocks)) >= makerMostBlocks) return say("That's the most blocks one thing can have.");
    const block = makerNewBlock(type);
    change(function () {
      if (info.shape === "hat") {
        const spot = freeSpot();
        ed.stacks.push({ id: makerId(), x: spot.x, y: spot.y, blocks: [block] });
        ed.caret = { after: block.id };
        say("");
        return;
      }
      if (info.shape === "check") {
        // (into the first empty If box near the glowing line, or on its own)
        const near = ed.caret && makerFind(ed.stacks, ed.caret.after || ed.caret.into);
        const look = near ? [near.stack] : ed.stacks;
        let slot = null;
        const findSlot = function (list) {
          for (const b of list) {
            if (slot) return;
            if ("cond" in b && !b.cond) slot = b;
            findSlot(b.body || []);
            findSlot(b.body2 || []);
          }
        };
        for (const s of look) findSlot(s.blocks);
        if (slot) {
          slot.cond = block;
          say("");
        } else {
          const spot = freeSpot();
          ed.stacks.push({ id: makerId(), x: spot.x, y: spot.y, blocks: [block] });
          say("Checks go in the box of an If block. Drag it into one.");
        }
        return;
      }
      // A block that does something: where the glowing line is
      let list = null;
      let index = 0;
      if (ed.caret && ed.caret.after) {
        const at = makerFind(ed.stacks, ed.caret.after);
        if (at && at.list) {
          list = at.list;
          index = at.index + 1;
        }
      } else if (ed.caret && ed.caret.into) {
        const owner = makerBlockById(ed.stacks, ed.caret.into);
        if (owner) list = owner[ed.caret.which];
      }
      if (!list) {
        // (nowhere yet: a new stack that starts when the game starts)
        if (!ed.stacks.length || !ed.stacks.some((s) => makerBlockInfo[s.blocks[0].type].shape === "hat")) {
          const start = makerNewBlock("start");
          const spot = freeSpot();
          ed.stacks.push({ id: makerId(), x: spot.x, y: spot.y, blocks: [start] });
          list = ed.stacks[ed.stacks.length - 1].blocks;
          index = 1;
          say("Added under “when the game starts”. Blocks only happen under a When block.");
        } else {
          const last = ed.stacks[ed.stacks.length - 1];
          list = last.blocks;
          index = list.length;
        }
      }
      const before = list[index - 1];
      if (before && makerBlockInfo[before.type].end) {
        say("Nothing can go under “" + makerBlockInfo[before.type].words.replace(/{\w+}/g, "…") + "”.");
        return;
      }
      if (index < list.length && info.end) {
        say("“" + info.words + "” can only go at the bottom.");
        return;
      }
      list.splice(index, 0, block);
      ed.caret = block.body ? { into: block.id, which: "body" } : { after: block.id };
      if (!/^Added under/.test(note.textContent)) say("");
    });
    const el = sheet.querySelector('.mkBlock[data-id="' + block.id + '"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  ed.tapAdd = tapAdd;

  // ----- Picking blocks up and putting them down -----
  // Take a block out (with the ones under it): gives back the blocks
  const takeOut = function (id) {
    const at = makerFind(ed.stacks, id);
    if (!at) return [];
    if (at.slotOf) {
      const b = at.slotOf.cond;
      at.slotOf.cond = null;
      return [b];
    }
    const taken = at.list.splice(at.index);
    ed.stacks = ed.stacks.filter((s) => s.blocks.length);
    options.setStacks(ed.stacks);
    return taken;
  };
  // Where the dragged blocks would snap (or null): from where they are on screen
  const snapTarget = function (chunk, x, y) {
    const firstInfo = makerBlockInfo[chunk[0].type];
    const lastInfo = makerBlockInfo[chunk[chunk.length - 1].type];
    let best = null;
    let bestD = 38;
    const consider = function (d, target) {
      if (d < bestD) {
        bestD = d;
        best = target;
      }
    };
    if (firstInfo.shape === "check") {
      for (const slot of sheet.querySelectorAll(".mkSlot")) {
        const r = slot.getBoundingClientRect();
        consider(Math.hypot(x - r.left, y - r.top) * 0.7, { slot: slot.dataset.slot, el: slot });
      }
      return best;
    }
    if (firstInfo.shape === "hat") {
      // (a When block can only go on top of a stack that hasn't got one)
      for (const box of sheet.querySelectorAll(".mkStack")) {
        const s = ed.stacks.find((t) => t.id === box.dataset.stack);
        if (!s || makerBlockInfo[s.blocks[0].type].shape === "hat" || makerBlockInfo[s.blocks[0].type].shape === "check" || lastInfo.end) continue;
        const r = box.getBoundingClientRect();
        consider(Math.hypot(x - r.left, y + chunkHeight - r.top), { top: s.id, el: box });
      }
      return best;
    }
    for (const el of sheet.querySelectorAll(".mkBlock")) {
      const info = makerBlockInfo[el.dataset.type];
      if (info.shape === "check") continue;
      const r = el.getBoundingClientRect();
      const at = makerFind(ed.stacks, el.dataset.id);
      if (!at || !at.list) continue;
      const isLast = at.index === at.list.length - 1;
      if (!info.end && (isLast || !lastInfo.end)) consider(Math.hypot(x - r.left, y - r.bottom), { after: el.dataset.id, el });
    }
    for (const mouth of sheet.querySelectorAll(".mkMouth")) {
      const owner = makerBlockById(ed.stacks, mouth.dataset.into);
      if (!owner) continue;
      const list = owner[mouth.dataset.which];
      if (lastInfo.end && list.length) continue;
      const r = mouth.getBoundingClientRect();
      consider(Math.hypot(x - r.left, y - r.top), { into: mouth.dataset.into, which: mouth.dataset.which, el: mouth });
    }
    for (const box of sheet.querySelectorAll(".mkStack")) {
      const s = ed.stacks.find((t) => t.id === box.dataset.stack);
      if (!s || lastInfo.end || makerBlockInfo[s.blocks[0].type].shape !== "step") continue;
      const r = box.getBoundingClientRect();
      consider(Math.hypot(x - r.left, y + chunkHeight - r.top), { top: s.id, el: box });
    }
    return best;
  };
  let chunkHeight = 0;
  const putDown = function (chunk, target, x, y) {
    if (target && target.slot) {
      const owner = makerBlockById(ed.stacks, target.slot);
      if (owner) {
        if (owner.cond) {
          const spot = freeSpot();
          ed.stacks.push({ id: makerId(), x: spot.x, y: spot.y, blocks: [owner.cond] });
        }
        owner.cond = chunk[0];
        return;
      }
    }
    if (target && target.after) {
      const at = makerFind(ed.stacks, target.after);
      if (at && at.list) {
        at.list.splice(at.index + 1, 0, ...chunk);
        ed.caret = { after: chunk[chunk.length - 1].id };
        return;
      }
    }
    if (target && target.into) {
      const owner = makerBlockById(ed.stacks, target.into);
      if (owner) {
        owner[target.which].unshift(...chunk);
        ed.caret = { after: chunk[chunk.length - 1].id };
        return;
      }
    }
    if (target && target.top) {
      const s = ed.stacks.find((t) => t.id === target.top);
      if (s) {
        s.blocks.unshift(...chunk);
        s.y = Math.max(0, s.y - Math.round(chunkHeight));
        ed.caret = { after: chunk[chunk.length - 1].id };
        return;
      }
    }
    // Nowhere to snap: a stack of its own, where it was let go
    const r = sheet.getBoundingClientRect();
    ed.stacks.push({ id: makerId(), x: Math.max(0, Math.round(x - r.left)), y: Math.max(0, Math.round(y - r.top)), blocks: chunk });
    ed.caret = makerBlockInfo[chunk[0].type].shape === "check" ? ed.caret : { after: chunk[chunk.length - 1].id };
  };

  const startDrag = function (event, source, fromEl) {
    // source: { add: type } (from the shelf) or { id } (a block already there)
    const start = { x: event.clientX, y: event.clientY };
    const pointer = event.pointerId;
    const touch = event.pointerType === "touch";
    let dragging = null;
    const begin = function (e) {
      options.before();
      let chunk;
      if (source.add) {
        if (makerCount(ed.stacks.flatMap((s) => s.blocks)) >= makerMostBlocks) {
          say("That's the most blocks one thing can have.");
          return false;
        }
        chunk = [makerNewBlock(source.add)];
      } else chunk = takeOut(source.id);
      if (!chunk.length) return false;
      const r = fromEl.getBoundingClientRect();
      const ghost = document.createElement("div");
      ghost.className = "mkGhost";
      ghost.appendChild(listElement(chunk, false));
      document.body.appendChild(ghost);
      dragging = { chunk, ghost, dx: start.x - r.left, dy: start.y - r.top, target: null };
      ed.drag = dragging;
      if (!source.add) ed.show();
      chunkHeight = ghost.getBoundingClientRect().height;
      move(e);
      holder.classList.add("mkDragging");
      return true;
    };
    const move = function (e) {
      if (!dragging) return;
      const left = e.clientX - dragging.dx;
      const top = e.clientY - dragging.dy;
      dragging.ghost.style.left = left + "px";
      dragging.ghost.style.top = top + "px";
      // (near the area's edge: scroll it)
      const a = area.getBoundingClientRect();
      if (e.clientY > a.bottom - 8 && e.clientY < a.bottom + 60) area.scrollTop += 12;
      else if (e.clientY < a.top + 8 && e.clientY > a.top - 40) area.scrollTop -= 12;
      const target = snapTarget(dragging.chunk, left, top);
      for (const el of holder.querySelectorAll(".mkSnapHere")) el.classList.remove("mkSnapHere", "mkSnapAfter", "mkSnapInto", "mkSnapTop", "mkSnapSlot");
      if (target) target.el.classList.add("mkSnapHere", target.slot ? "mkSnapSlot" : target.after ? "mkSnapAfter" : target.into ? "mkSnapInto" : "mkSnapTop");
      dragging.target = target;
      const s = shelf.getBoundingClientRect();
      const k = kinds.getBoundingClientRect();
      dragging.bin = (e.clientX >= s.left && e.clientX <= s.right && e.clientY >= Math.min(s.top, k.top) && e.clientY <= s.bottom) || e.clientY < a.top - 60;
      holder.classList.toggle("mkBinning", dragging.bin && !source.add);
    };
    const onMove = function (e) {
      if (e.pointerId !== pointer) return;
      if (!dragging) {
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) < 6) return;
        // (on a phone's shelf, sliding along it scrolls it: picking up is up or down)
        if (touch && source.add && shelf.scrollWidth > shelf.clientWidth + 4 && Math.abs(dx) > Math.abs(dy)) return finish(null, true);
        if (!begin(e)) return finish(null, true);
        try {
          fromEl.setPointerCapture(pointer);
        } catch (problem) {
          // (fine)
        }
      }
      e.preventDefault();
      move(e);
    };
    const finish = function (e, quiet) {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      if (!dragging) {
        if (!quiet && e) {
          // A tap, not a drag
          if (source.add) tapAdd(source.add);
          else {
            const block = makerBlockById(ed.stacks, source.id);
            if (block) {
              ed.caret = block.body && !block.body.length ? { into: block.id, which: "body" } : { after: block.id };
              showCaret();
            }
          }
        }
        return;
      }
      const d = dragging;
      dragging = null;
      ed.drag = null;
      d.ghost.remove();
      holder.classList.remove("mkDragging", "mkBinning");
      if (!e || d.bin) {
        // (back on the shelf: deleted)
        if (!source.add) say(d.chunk.length > 1 ? "Deleted " + d.chunk.length + " blocks. Undo brings them back." : "Deleted. Undo brings it back.");
        ed.show();
        if (!source.add) options.changed();
        return;
      }
      putDown(d.chunk, d.target, e.clientX - d.dx, e.clientY - d.dy);
      say("");
      ed.show();
      options.changed();
    };
    const onUp = (e) => e.pointerId === pointer && finish(e);
    const onCancel = (e) => e.pointerId === pointer && finish(dragging ? { clientX: start.x, clientY: start.y } : null, true);
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
  };

  // Pressing on a block (not in one of its boxes)
  holder.addEventListener("pointerdown", function (event) {
    if (event.button > 0) return;
    if (event.target.closest("input, select, option, button")) return;
    const el = event.target.closest(".mkBlock");
    if (!el || !holder.contains(el)) return;
    if (el.dataset.add) {
      startDrag(event, { add: el.dataset.add }, el);
      return;
    }
    if (!sheet.contains(el)) return;
    event.preventDefault(); // (no text picked by mistake)
    startDrag(event, { id: el.dataset.id }, el);
  });
  // Keys: Enter = add after this one, Delete = delete it (just it)
  sheet.addEventListener("keydown", function (event) {
    const el = event.target.closest && event.target.closest(".mkBlock");
    if (!el || event.target !== el) return;
    if (event.key === "Enter") {
      ed.caret = { after: el.dataset.id };
      showCaret();
      event.preventDefault();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      change(function () {
        const at = makerFind(ed.stacks, el.dataset.id);
        if (!at) return;
        if (at.slotOf) at.slotOf.cond = null;
        else at.list.splice(at.index, 1);
        ed.stacks = ed.stacks.filter((s) => s.blocks.length);
        options.setStacks(ed.stacks);
      });
      say("Deleted. Undo brings it back.");
    }
  });

  ed.setStacks = function (stacks) {
    ed.stacks = stacks;
    ed.caret = null;
    say("");
    ed.show();
  };
  showShelf();
  ed.show();
  return ed;
}

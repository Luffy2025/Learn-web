// Sunrise Maker: help to get started (docs/MAKER-PLAN.md, step M2)
//   * Ready-made behaviours: one tap gives the picked thing the blocks for
//     "Player: arrows move, space jumps", "Collect me", "Enemy"… They're
//     ordinary blocks, so you can open them, see how they work and change them
//   * Starting points for a new game: Blank, Jump game, Collect the stars,
//     Maze, Clicker
//   * Learn to build: short lessons that check what you've done and say
//     why it works, not just how

// A block with its boxes filled in (blocks.js makerNewBlock)
function mkb(type, f, more) {
  const b = makerNewBlock(type);
  Object.assign(b.f, f || {});
  return Object.assign(b, more || {});
}
// The player (the thing the others react to): marked when it gets a Player behaviour
function makerPlayerThing() {
  const things = makerScene().things;
  return things.find((t) => t.player) || null;
}

// ===== Ready-made behaviours =====
const makerBehaviours = [
  {
    id: "jumper",
    icon: "person-standing",
    name: "Player: arrows move, space jumps",
    about: "For a jumping game. It falls down, and only jumps when it's standing on something.",
    apply(t) {
      t.player = true;
      t.falls = true;
      t.solid = false;
      return [
        [mkb("key", { key: "right" }), mkb("move", { dir: "right", n: 8 })],
        [mkb("key", { key: "left" }), mkb("move", { dir: "left", n: 8 })],
        [mkb("key", { key: "space" }), mkb("if", {}, { cond: mkb("ground"), body: [mkb("jump", { n: 16 })] })],
      ];
    },
  },
  {
    id: "walker",
    icon: "map",
    name: "Player: arrows move all ways",
    about: "For a maze or an adventure, seen from above. No falling.",
    apply(t) {
      t.player = true;
      t.falls = false;
      t.solid = false;
      return ["right", "left", "up", "down"].map((dir) => [mkb("key", { key: dir }), mkb("move", { dir, n: 8 })]);
    },
  },
  {
    id: "collect",
    icon: "star",
    name: "Collect me: +1 point, then disappear",
    about: "Stars, coins, fruit… When the player touches it.",
    apply(t) {
      const who = makerPlayerThing();
      t.solid = false;
      t.falls = false;
      return [[mkb("touch", { what: who ? who.id : "anything" }), mkb("add", { n: 1, box: "points" }), mkb("sound", { name: "coin" }), mkb("remove")]];
    },
  },
  {
    id: "enemy",
    icon: "zap",
    name: "Enemy: goes back and forth, touching it loses a life",
    about: "With no lives left, it's Game over.",
    apply(t) {
      const who = makerPlayerThing();
      t.solid = false;
      t.falls = false;
      const x = Math.round(t.x);
      const y = Math.round(t.y);
      return [
        [mkb("start"), mkb("forever", {}, { body: [mkb("glide", { x: Math.min(makerW, x + 150), y, s: 2 }), mkb("glide", { x: Math.max(0, x - 150), y, s: 2 })] })],
        [mkb("touch", { what: who ? who.id : "anything" }), mkb("add", { n: -1, box: "lives" }), mkb("sound", { name: "hit" }), mkb("if", {}, { cond: mkb("compare", { box: "lives", op: "<", n: 1 }), body: [mkb("lose")] })],
      ];
    },
  },
  {
    id: "goal",
    icon: "flag",
    name: "Goal: the player touches it to win",
    about: "A door, a flag, the end of a maze.",
    apply(t) {
      const who = makerPlayerThing();
      t.solid = false;
      t.falls = false;
      return [[mkb("touch", { what: who ? who.id : "anything" }), mkb("win")]];
    },
  },
  {
    id: "wall",
    icon: "square",
    name: "Wall or ground: solid",
    about: "Things stand on it and can't go through it. (No blocks needed.)",
    apply(t) {
      t.solid = true;
      t.falls = false;
      return [];
    },
  },
  {
    id: "clicker",
    icon: "hand",
    name: "Tap me for points",
    about: "Each tap: +1 point, and it gets a little bigger.",
    apply(t) {
      return [[mkb("tapped"), mkb("add", { n: 1, box: "points" }), mkb("sound", { name: "pop" }), mkb("grow", { n: 5 })]];
    },
  },
  {
    id: "winat",
    icon: "trophy",
    name: "Win at 10 points",
    about: "Put this on the player: when the points reach 10, You win!",
    apply() {
      return [[mkb("reach", { box: "points", n: 10 }), mkb("win")]];
    },
  },
];
// Give the picked thing a behaviour (Undo takes it back)
function makerUseBehaviour(id) {
  const t = makerPicked && makerThing(makerPicked);
  const how = makerBehaviours.find((b) => b.id === id);
  if (!t || !how) return;
  makerBefore();
  const stacks = how.apply(t);
  let y = 16;
  for (const s of t.stacks) y = Math.max(y, s.y + 60 + makerCount(s.blocks) * 46);
  for (const blocks of stacks) {
    t.stacks.push({ id: makerId(), x: 16, y, blocks });
    y += 60 + makerCount(blocks) * 46;
  }
  makerShowAll();
  makerChanged();
  makerSays(stacks.length ? "Added “" + how.name + "”. These are ordinary blocks: change them however you like." : "Done: " + t.name + " is solid now.");
}
function makerBehaviourMenu(anchor) {
  showMenu(
    anchor,
    makerBehaviours.map((b) => ({ icon: b.icon, label: b.name, action: () => makerUseBehaviour(b.id) })),
  );
}

// ===== Pictures for starting points (drawn here: nothing to download) =====
function makerDrawn(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  return c.toDataURL("image/png");
}
// Sunny: Sunrise's little character (swap it for your own drawing: ⋮ → Change its picture)
function makerSunny() {
  return makerDrawn(110, 110, function (p) {
    p.fillStyle = "#ffa94d";
    for (let i = 0; i < 8; i++) {
      p.save();
      p.translate(55, 55);
      p.rotate((i * Math.PI) / 4);
      p.beginPath();
      p.moveTo(-9, -40);
      p.lineTo(0, -54);
      p.lineTo(9, -40);
      p.fill();
      p.restore();
    }
    p.fillStyle = "#ffd43b";
    p.strokeStyle = "#f08c00";
    p.lineWidth = 4;
    p.beginPath();
    p.arc(55, 55, 36, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    p.fillStyle = "#343a40";
    p.beginPath();
    p.arc(43, 50, 5, 0, Math.PI * 2);
    p.arc(67, 50, 5, 0, Math.PI * 2);
    p.fill();
    p.strokeStyle = "#343a40";
    p.lineWidth = 3;
    p.beginPath();
    p.arc(55, 60, 14, 0.2 * Math.PI, 0.8 * Math.PI);
    p.stroke();
  });
}
function makerLibraryPicture(id) {
  const item = makerLibrary.find((x) => x[0] === id);
  return makerDrawn(item[2], item[3], item[4]);
}
function makerBoxPicture(colour, w, h) {
  return makerDrawn(w, h, function (p) {
    p.fillStyle = colour;
    p.fillRect(0, 0, w, h);
  });
}
function makerGhostPicture() {
  return makerDrawn(90, 100, function (p) {
    p.fillStyle = "#e03131";
    p.beginPath();
    p.arc(45, 45, 38, Math.PI, 0);
    p.lineTo(83, 95);
    for (let i = 0; i < 4; i++) p.lineTo(83 - i * 19 - 9, i % 2 ? 95 : 82);
    p.lineTo(7, 95);
    p.closePath();
    p.fill();
    p.fillStyle = "white";
    p.beginPath();
    p.arc(32, 45, 9, 0, Math.PI * 2);
    p.arc(58, 45, 9, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = "#212529";
    p.beginPath();
    p.arc(34, 47, 4, 0, Math.PI * 2);
    p.arc(60, 47, 4, 0, Math.PI * 2);
    p.fill();
  });
}

// A thing for a starting point (in its scene being built: game.sceneAt)
function makerStarterThing(game, name, picture, x, y, w, h, extra) {
  const pic = makerId();
  game.pictures[pic] = picture;
  const t = Object.assign({ id: makerId(), name, pic, x, y, w, h, falls: false, solid: false, stay: true, player: false, words: null, stacks: [] }, extra || {});
  game.state.scenes[game.sceneAt || 0].things.push(t);
  return t;
}
// Words or a button for a starting point: its picture made from its words, at x, y
function makerStarterWords(game, kind, words, x, y, more) {
  const w = makerCleanWords(Object.assign({ kind, words }, more || {}));
  const picture = makerWordsPicture(w);
  makerImage(picture); // (ready for the small picture)
  const size = makerPictureSize(picture);
  return makerStarterThing(game, kind === "button" ? "Button: " + words : words.split("\n")[0].slice(0, 30), picture, x, y, size[0], size[1], { words: w });
}
// A picture's size (from the PNG's header: no waiting for it to load)
function makerPictureSize(dataUrl) {
  const bytes = atob(dataUrl.split(",")[1].slice(0, 40));
  const read = (i) => (bytes.charCodeAt(i) << 24) | (bytes.charCodeAt(i + 1) << 16) | (bytes.charCodeAt(i + 2) << 8) | bytes.charCodeAt(i + 3);
  return [read(16), read(20)];
}
// A new scene in a starting point (the things that follow go in it)
function makerStarterScene(game, id, name, bg) {
  game.state.scenes.push({ id, name, bg, things: [] });
  game.sceneAt = game.state.scenes.length - 1;
}
// A pet: happy (1) or sad (2)
function makerPetPicture(happy) {
  return makerDrawn(140, 130, function (p) {
    p.fillStyle = "#b197fc";
    p.beginPath();
    p.ellipse(70, 78, 58, 48, 0, 0, Math.PI * 2);
    p.fill();
    p.beginPath();
    p.moveTo(28, 45);
    p.lineTo(22, 6);
    p.lineTo(52, 34);
    p.moveTo(112, 45);
    p.lineTo(118, 6);
    p.lineTo(88, 34);
    p.fill();
    p.fillStyle = "white";
    p.beginPath();
    p.arc(50, 70, 12, 0, Math.PI * 2);
    p.arc(90, 70, 12, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = "#212529";
    p.beginPath();
    p.arc(52, 72, 6, 0, Math.PI * 2);
    p.arc(92, 72, 6, 0, Math.PI * 2);
    p.fill();
    p.strokeStyle = "#212529";
    p.lineWidth = 4;
    p.beginPath();
    if (happy) p.arc(70, 92, 14, 0.15 * Math.PI, 0.85 * Math.PI);
    else p.arc(70, 108, 14, 1.15 * Math.PI, 1.85 * Math.PI);
    p.stroke();
    if (!happy) {
      p.fillStyle = "#74c0fc";
      p.beginPath();
      p.ellipse(40, 90, 4, 7, 0, 0, Math.PI * 2);
      p.fill();
    }
  });
}
function makerPresentPicture() {
  return makerDrawn(130, 130, function (p) {
    p.fillStyle = "#e64980";
    p.fillRect(10, 45, 110, 80);
    p.fillStyle = "#f783ac";
    p.fillRect(4, 30, 122, 24);
    p.fillStyle = "#fcc419";
    p.fillRect(57, 30, 16, 95);
    p.beginPath();
    p.ellipse(48, 22, 18, 10, -0.5, 0, Math.PI * 2);
    p.ellipse(82, 22, 18, 10, 0.5, 0, Math.PI * 2);
    p.fill();
  });
}
// Give a thing in a starting point a behaviour (like the menu, but not the picked thing)
function makerStarterBehaviour(t, id) {
  const how = makerBehaviours.find((b) => b.id === id);
  const stacks = how.apply(t);
  let y = 16 + t.stacks.length * 170;
  for (const blocks of stacks) {
    t.stacks.push({ id: makerId(), x: 16, y, blocks });
    y += 60 + makerCount(blocks) * 46;
  }
}

// ===== Starting points (Create a game) =====
const makerStarters = [
  { id: "blank", icon: "plus", name: "Blank", about: "An empty stage: start from nothing." },
  { id: "blanktall", icon: "smartphone", name: "Blank, tall", about: "An empty tall stage: for phones, cards and stories." },
  { id: "story", icon: "message-circle", name: "Story", about: "A choose-your-own story: 3 scenes, 2 endings." },
  { id: "quiz", icon: "circle-help", name: "Quiz", about: "Sunny asks 3 questions. Type the answers!" },
  { id: "card", icon: "cake", name: "Card", about: "A birthday card (tall): tap the present." },
  { id: "pet", icon: "heart", name: "Virtual pet", about: "Feed it and play with it, or it gets sad! (Your own boxes, timers, costumes, messages.)" },
  { id: "jump", icon: "person-standing", name: "Jump game", about: "Sunny runs and jumps on platforms to get the stars." },
  { id: "collect", icon: "star", name: "Collect the stars", about: "Get all the stars, and keep away from the ghost." },
  { id: "maze", icon: "map", name: "Maze", about: "Find the way through the walls to the door." },
  { id: "clicker", icon: "hand", name: "Clicker", about: "Tap the star as fast as you can. 20 points wins!" },
];
// Builds a starting point. Gives back { state, pictures }
function makerStarter(id) {
  const game = { state: makerEmptyState(id === "card" || id === "blanktall" ? "tall" : "wide"), pictures: {}, sceneAt: 0 };
  // (makerPlayerThing looks in the open game, and words fit its stage: point them at this one while it's built)
  const was = maker;
  const size = [makerW, makerH];
  maker = game;
  makerUseShape(game.state.stage);
  try {
    const scene = game.state.scenes[0];
    if (id === "jump") {
      scene.bg = "sky";
      const sunny = makerStarterThing(game, "Sunny", makerSunny(), 120, 420, 80, 80);
      makerStarterBehaviour(sunny, "jumper");
      const ground = makerStarterThing(game, "Ground", makerBoxPicture("#2f9e44", 960, 50), 480, 515, 960, 50);
      makerStarterBehaviour(ground, "wall");
      const plat = makerLibraryPicture("platform");
      for (const [x, y] of [[380, 400], [620, 300], [840, 200]]) makerStarterBehaviour(makerStarterThing(game, "Platform", plat, x, y, 200, 34), "wall");
      const star = makerLibraryPicture("star");
      for (const [x, y] of [[380, 340], [620, 240], [840, 140]]) makerStarterBehaviour(makerStarterThing(game, "Star", star, x, y, 56, 56), "collect");
      sunny.stacks.push({ id: makerId(), x: 16, y: 560, blocks: [mkb("reach", { box: "points", n: 3 }), mkb("win")] });
    } else if (id === "collect") {
      scene.bg = "grass";
      const sunny = makerStarterThing(game, "Sunny", makerSunny(), 100, 270, 80, 80);
      makerStarterBehaviour(sunny, "walker");
      const star = makerLibraryPicture("star");
      for (const [x, y] of [[300, 100], [500, 420], [700, 140], [860, 400], [480, 260]]) makerStarterBehaviour(makerStarterThing(game, "Star", star, x, y, 56, 56), "collect");
      const ghost = makerStarterThing(game, "Ghost", makerGhostPicture(), 640, 300, 70, 78);
      makerStarterBehaviour(ghost, "enemy");
      sunny.stacks.push({ id: makerId(), x: 16, y: 760, blocks: [mkb("reach", { box: "points", n: 5 }), mkb("win")] });
    } else if (id === "maze") {
      scene.bg = "white";
      const sunny = makerStarterThing(game, "Sunny", makerSunny(), 60, 60, 60, 60);
      makerStarterBehaviour(sunny, "walker");
      const wall = makerBoxPicture("#5f3dc4", 40, 40);
      for (const [x, y, w, h] of [[200, 170, 30, 340], [420, 370, 30, 340], [640, 170, 30, 340], [530, 200, 220, 30], [310, 330, 220, 30]]) makerStarterBehaviour(makerStarterThing(game, "Wall", wall, x, y, w, h), "wall");
      const door = makerStarterThing(game, "Door", makerLibraryPicture("door"), 880, 460, 60, 90);
      makerStarterBehaviour(door, "goal");
    } else if (id === "story") {
      const s = game.state.scenes[0];
      s.name = "The door";
      s.bg = "grass";
      makerStarterWords(game, "text", "You find a little door in a tree.\nWhat do you do?", 480, 90, { size: "medium" });
      makerStarterThing(game, "Sunny", makerSunny(), 180, 330, 110, 110);
      makerStarterThing(game, "Door", makerLibraryPicture("door"), 480, 330, 80, 120);
      const open = makerStarterWords(game, "button", "Open the door", 760, 300, { colour: "#2f9e44" });
      const away = makerStarterWords(game, "button", "Walk away", 760, 400, { colour: "#7048e8" });
      open.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("sound", { name: "door" }), mkb("open", { scene: "s2" })] });
      away.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("open", { scene: "s3" })] });
      makerStarterScene(game, "s2", "Treasure", "sunset");
      makerStarterWords(game, "text", "Inside: a room full of gold!", 480, 80, { size: "big" });
      const happy = makerStarterThing(game, "Sunny", makerSunny(), 480, 300, 130, 130);
      for (const [x, y] of [[250, 360], [700, 360], [330, 220], [640, 200]]) makerStarterThing(game, "Star", makerLibraryPicture("star"), x, y, 60, 60);
      happy.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("scene"), mkb("say", { text: "Treasure!", s: 2 }), mkb("win")] });
      makerStarterScene(game, "s3", "Lost", "night");
      makerStarterWords(game, "text", "You walk and walk…\nand get lost in the dark.\nThe end.", 480, 180, { size: "medium", colour: "#ffffff" });
      const again = makerStarterWords(game, "button", "Try again", 480, 400, { colour: "#f08c00" });
      again.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("open", { scene: "s1" })] });
    } else if (id === "quiz") {
      scene.bg = "sky";
      makerStarterWords(game, "text", "Sunny's quiz", 480, 70, { size: "big", colour: "#7048e8" });
      const sunny = makerStarterThing(game, "Sunny", makerSunny(), 480, 300, 150, 150);
      const q = (question, right, wrong) =>
        [mkb("ask", { text: question }), mkb("ifelse", {}, { cond: mkb("answer", { text: right }), body: [mkb("add", { n: 1, box: "points" }), mkb("sound", { name: "coin" }), mkb("say", { text: "Yes!", s: 1 })], body2: [mkb("sound", { name: "hit" }), mkb("say", { text: wrong, s: 2 })] })];
      sunny.stacks.push({
        id: makerId(),
        x: 16,
        y: 16,
        blocks: [mkb("start"), ...q("What is 3 + 4?", "7", "Not quite: it's 7"), ...q("What colour is the sky?", "blue", "It's blue!"), ...q("How many legs has a spider?", "8", "Spiders have 8"), mkb("ifelse", {}, { cond: mkb("compare", { box: "points", op: "=", n: 3 }), body: [mkb("win")], body2: [mkb("say", { text: "Play again to get all 3!", s: 3 })] })],
      });
    } else if (id === "card") {
      scene.bg = "sunset";
      const hello = makerStarterWords(game, "text", "Happy\nbirthday!", 270, 200, { size: "big", colour: "#e64980" });
      hello.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("start"), mkb("hide"), mkb("wait", { s: 1 }), mkb("show"), mkb("sound", { name: "win" })] });
      const present = makerStarterThing(game, "Present", makerPresentPicture(), 270, 560, 180, 180);
      present.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("sound", { name: "pop" }), mkb("turn", { n: 15 }), mkb("grow", { n: 5 })] });
      makerStarterWords(game, "text", "Tap the present!", 270, 820, { size: "small" });
    } else if (id === "pet") {
      scene.bg = "grass";
      game.state.boxes = ["food", "fun"];
      const happy = makerPetPicture(true);
      const sad = makerPetPicture(false);
      const pet = makerStarterThing(game, "Pet", happy, 480, 260, 180, 167);
      const sadPic = makerId();
      game.pictures[sadPic] = sad;
      pet.costumes = [pet.pic, sadPic];
      const mood = mkb("ifelse", {}, { cond: mkb("compare", { box: "food", op: "<", n: 3 }), body: [mkb("costume", { n: 2 }), mkb("say", { text: "I'm hungry!", s: 1 })], body2: [mkb("ifelse", {}, { cond: mkb("compare", { box: "fun", op: "<", n: 3 }), body: [mkb("costume", { n: 2 }), mkb("say", { text: "I'm bored!", s: 1 })], body2: [mkb("costume", { n: 1 })] })] });
      pet.stacks.push(
        { id: makerId(), x: 16, y: 16, blocks: [mkb("start"), mkb("set", { box: "food", n: 5 }), mkb("set", { box: "fun", n: 5 })] },
        { id: makerId(), x: 16, y: 170, blocks: [mkb("every", { s: 3 }), mkb("add", { n: -1, box: "food" }), mkb("add", { n: -1, box: "fun" }), mood] },
        { id: makerId(), x: 16, y: 560, blocks: [mkb("receive", { msg: "eat" }), mkb("sound", { name: "meow" }), mkb("say", { text: "Yum!", s: 1 }), mkb("costume", { n: 1 })] },
        { id: makerId(), x: 16, y: 720, blocks: [mkb("receive", { msg: "play" }), mkb("sound", { name: "boing" }), mkb("jump", { n: 14 }), mkb("costume", { n: 1 })] },
      );
      pet.falls = true;
      makerStarterThing(game, "Ground", makerBoxPicture("#2f9e44", 960, 40), 480, 520, 960, 40, { solid: true });
      const feed = makerStarterWords(game, "button", "Feed", 300, 440, { colour: "#f08c00" });
      feed.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("add", { n: 2, box: "food" }), mkb("send", { msg: "eat" })] });
      const play = makerStarterWords(game, "button", "Play", 660, 440, { colour: "#1c7ed6" });
      play.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("tapped"), mkb("add", { n: 2, box: "fun" }), mkb("send", { msg: "play" })] });
    } else if (id === "clicker") {
      scene.bg = "sunset";
      const star = makerStarterThing(game, "Big star", makerLibraryPicture("star"), 480, 270, 160, 160);
      makerStarterBehaviour(star, "clicker");
      star.stacks.push({ id: makerId(), x: 16, y: 260, blocks: [mkb("reach", { box: "points", n: 20 }), mkb("win")] });
      star.stacks.push({ id: makerId(), x: 16, y: 380, blocks: [mkb("start"), mkb("say", { text: "Tap me 20 times!", s: 3 })] });
    }
  } finally {
    maker = was;
    [makerW, makerH] = size;
  }
  delete game.sceneAt;
  return game;
}
// Create a game → which starting point?
function makerPickStarter() {
  let dialog = document.getElementById("makerStartDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerStartDialog";
  dialog.setAttribute("aria-labelledby", "makerStartTitle");
  const title = document.createElement("h3");
  title.id = "makerStartTitle";
  setIconLabel(title, "plus", "Create a game");
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Start from nothing, or from a game that already works: play it, then change it into your own.";
  const ways = document.createElement("div");
  ways.className = "makerAddWays";
  for (const s of makerStarters) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerAddWay";
    b.dataset.starter = s.id;
    const i = document.createElement("span");
    i.className = "makerAddIcon";
    i.appendChild(iconElement(s.icon));
    const t = document.createElement("b");
    t.textContent = s.name;
    const small = document.createElement("small");
    small.textContent = s.about;
    b.append(i, t, small);
    b.addEventListener("click", function () {
      dialog.close();
      makerNewGame(s.id);
    });
    ways.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  buttons.appendChild(cancel);
  dialog.append(title, about, ways, buttons);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}

// ===== Learn to build =====
// Each step: what to do, why it works, and how to tell it's done
const makerBlocksOf = (t) => (t ? t.stacks.flatMap((s) => s.blocks) : []);
const makerHasHat = (t, test) => Boolean(t && t.stacks.some((s) => s.blocks[0] && test(s.blocks[0])));
const makerStackWith = (t, hatTest) => (t ? t.stacks.find((s) => s.blocks[0] && hatTest(s.blocks[0])) : null);
function makerAnyBlock(list, test) {
  for (const b of list || []) {
    if (test(b) || (b.cond && test(b.cond)) || makerAnyBlock(b.body, test) || makerAnyBlock(b.body2, test)) return true;
  }
  return false;
}
const makerSunnyNow = () => makerScene().things.find((t) => t.name === "Sunny") || null;
const makerLessons = [
  {
    id: "move",
    name: "Your first moving character",
    about: "Make Sunny walk with the arrow keys.",
    start: () => {
      const g = { state: makerEmptyState(), pictures: {} };
      makerStarterThing(g, "Sunny", makerSunny(), 200, 300, 90, 90);
      return g;
    },
    steps: [
      { words: "Tap Sunny on the stage (or in Things) to pick it.", why: "Every thing has its own blocks. Picking one shows its blocks.", done: () => makerSunnyNow() && makerPicked === makerSunnyNow().id },
      { words: "Open the yellow When blocks and add “when the space key is pressed”. Then change space to right arrow.", why: "A yellow When block waits for something to happen. Nothing happens until it does.", done: () => makerHasHat(makerSunnyNow(), (b) => b.type === "key" && b.f.key === "right") },
      { words: "From the blue Move blocks, add “move right 10 steps” under it.", why: "The blocks under a When block are what happens, from top to bottom.", done: () => { const s = makerStackWith(makerSunnyNow(), (b) => b.type === "key" && b.f.key === "right"); return Boolean(s && s.blocks.some((b) => b.type === "move" && b.f.dir === "right")); } },
      { words: "Now the same for the left arrow: “when the left arrow key is pressed” → “move left 10 steps”.", why: "Each key needs its own When block. The game checks the keys 60 times a second.", done: () => { const s = makerStackWith(makerSunnyNow(), (b) => b.type === "key" && b.f.key === "left"); return Boolean(s && s.blocks.some((b) => b.type === "move" && b.f.dir === "left")); } },
      { words: "Press ▶ Play and walk Sunny with the arrow keys (on a phone: the buttons). Then Stop.", why: "Holding a key down keeps doing it, a few times a second, like typing a letter and holding it.", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "jump",
    name: "A jumping game",
    about: "Gravity, the ground, and jumping only when you can.",
    start: () => {
      const g = makerStarter("blank");
      const sunny = makerStarterThing(g, "Sunny", makerSunny(), 200, 300, 80, 80);
      sunny.stacks.push({ id: makerId(), x: 16, y: 16, blocks: [mkb("key", { key: "right" }), mkb("move", { dir: "right", n: 8 })] }, { id: makerId(), x: 16, y: 140, blocks: [mkb("key", { key: "left" }), mkb("move", { dir: "left", n: 8 })] });
      makerStarterThing(g, "Ground", makerBoxPicture("#2f9e44", 960, 50), 480, 515, 960, 50, { solid: true });
      return g;
    },
    steps: [
      { words: "Pick Sunny. In Things, tick “Falls down”.", why: "Gravity pulls it down every step, faster and faster, like a real fall.", done: () => makerSunnyNow() && makerSunnyNow().falls },
      { words: "Pick the Ground. See: it's already “Solid”.", why: "Solid things are what others stand on. Without that, Sunny would fall straight through.", done: () => makerPicked && makerThing(makerPicked) && makerThing(makerPicked).name === "Ground" },
      { words: "Pick Sunny again, and add “when the space key is pressed” → “jump 12 high”.", why: "Jump throws it up; gravity brings it back down.", done: () => { const s = makerStackWith(makerSunnyNow(), (b) => b.type === "key" && b.f.key === "space"); return Boolean(s && makerAnyBlock(s.blocks, (b) => b.type === "jump")); } },
      { words: "Press ▶ Play. Press space a few times, quickly, while it's in the air. It flies! Then Stop.", why: "Jump happens every time, even in the air. Real games only let you jump from the ground.", done: () => makerLessonPlayed },
      { words: "From Control, drag “if” in under the When block, and put “jump” inside it. From Checks, put “standing on something” in the If's box.", why: "If only does what's inside it when its check is true. Now jumping only works when Sunny is standing on something.", done: () => { const s = makerStackWith(makerSunnyNow(), (b) => b.type === "key" && b.f.key === "space"); return Boolean(s && s.blocks.some((b) => (b.type === "if" || b.type === "ifelse") && b.cond && b.cond.type === "ground" && makerAnyBlock(b.body, (x) => x.type === "jump"))); } },
      { words: "Play again: no more flying. That's a real jumping game!", why: "Checks like this are how every game makes its rules.", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "collect",
    name: "Collect the stars",
    about: "Touching things, points, and removing things.",
    start: () => {
      const g = makerStarter("blank");
      g.state.scenes[0].bg = "grass";
      const sunny = makerStarterThing(g, "Sunny", makerSunny(), 100, 270, 80, 80);
      const was = maker;
      maker = g;
      makerStarterBehaviour(sunny, "walker");
      maker = was;
      const star = makerLibraryPicture("star");
      for (const [x, y] of [[350, 150], [600, 380], [820, 200]]) makerStarterThing(g, "Star", star, x, y, 56, 56);
      return g;
    },
    steps: [
      { words: "Pick a star. Add “when this touches …” and choose Sunny in its box.", why: "“When this touches” happens the moment they start touching.", done: () => makerScene().things.some((t) => t.name === "Star" && makerHasHat(t, (b) => b.type === "touch" && b.f.what === (makerSunnyNow() || {}).id)) },
      { words: "Under it, from the green Points blocks, add “add 1 to points”.", why: "Points are a box the game remembers a number in. They show in the corner while you play.", done: () => makerScene().things.some((t) => t.name === "Star" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "add" && b.f.box === "points")) },
      { words: "Then, from Control, add “remove this” at the bottom.", why: "Removing it means it can't be collected twice. A removed thing's blocks stop, too.", done: () => makerScene().things.some((t) => t.name === "Star" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "remove")) },
      { words: "The other stars need the same blocks. Shortcut: pick each one, then Ready-made → “Collect me”.", why: "Ready-made gives a thing blocks you could make yourself. Open them: they're the same as yours.", done: () => makerScene().things.filter((t) => t.name === "Star").every((t) => makerAnyBlock(makerBlocksOf(t), (b) => b.type === "remove")) },
      { words: "Play, and collect all three stars.", why: "Each star looks after itself: that's how games with lots of things stay simple.", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "win",
    name: "Win and lose",
    about: "A goal to reach, and something to avoid.",
    start: () => {
      const g = makerStarter("collect");
      for (const t of g.state.scenes[0].things) if (t.name === "Sunny") t.stacks = t.stacks.filter((s) => s.blocks[0].type !== "reach");
      for (const t of g.state.scenes[0].things) if (t.name === "Ghost") t.stacks = t.stacks.filter((s) => s.blocks[0].type !== "touch");
      return g;
    },
    steps: [
      { words: "Pick Sunny. Add “when points reach 10” and change 10 to 5. Under it, from Control: “show You win!”.", why: "Put it on Sunny, not on a star: the stars are removed, and their blocks stop with them.", done: () => { const s = makerStackWith(makerSunnyNow(), (b) => b.type === "reach" && b.f.box === "points"); return Boolean(s && s.blocks.some((b) => b.type === "win")); } },
      { words: "Pick the ghost. Add “when this touches Sunny” → “add -1 to lives”.", why: "Lives start at 3. Taking one away is adding minus one.", done: () => makerScene().things.some((t) => t.name === "Ghost" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "add" && b.f.box === "lives" && Number(b.f.n) < 0)) },
      { words: "Under that: “if ⟨lives less than 1⟩” with “show Game over” inside it.", why: "The check looks at the number in the box: when there are no lives left, the game ends.", done: () => makerScene().things.some((t) => t.name === "Ghost" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "lose")) },
      { words: "Play: win once, and lose once!", why: "A goal and a danger: that's what makes it a game.", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "maze",
    name: "A maze",
    about: "Solid walls and a way out.",
    start: () => {
      const g = makerStarter("maze");
      for (const t of g.state.scenes[0].things) {
        if (t.name === "Wall") t.solid = false;
        if (t.name === "Door") t.stacks = [];
      }
      return g;
    },
    steps: [
      { words: "Play first: Sunny walks straight through the walls!", why: "The walls are just pictures until they're solid.", done: () => makerLessonPlayed },
      { words: "Pick each wall and tick “Solid”. (Or Ready-made → “Wall or ground”.)", why: "Solid things push others back out, so they can't go through.", done: () => makerScene().things.filter((t) => t.name === "Wall").every((t) => t.solid) },
      { words: "Pick the door. Add “when this touches Sunny” → “show You win!”. (Or Ready-made → Goal.)", why: "The way out is just a thing that ends the game when you touch it.", done: () => makerScene().things.some((t) => t.name === "Door" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "win")) },
      { words: "Play, and find the way out.", why: "Now change the maze: move the walls, make it harder, add a ghost (Ready-made → Enemy).", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "story",
    name: "An interactive story",
    about: "Scenes, and buttons that choose what happens.",
    start: () => {
      const g = makerStarter("story");
      for (const t of g.state.scenes[0].things) if (t.words && t.words.kind === "button") t.stacks = [];
      return g;
    },
    steps: [
      { words: "This story has 3 scenes. Above the stage, change Scene to “2. Treasure” to see it.", why: "Each scene has its own background and things, like the pages of a book.", done: () => maker.state.scenes[maker.sceneAt || 0].id === "s2" },
      { words: "Go back to “1. The door”, and pick the “Open the door” button.", why: "A button is a thing like any other: it does what its blocks say.", done: () => { const t = makerPicked && makerThing(makerPicked); return Boolean(t && t.words && /Open the door/.test(t.words.words)); } },
      { words: "Give it “when this is tapped” (When) and “open scene” (Control): choose Treasure.", why: "Open scene takes the story to another scene: that's the choice.", done: () => makerStoryButton(/Open the door/, "s2") },
      { words: "Now the “Walk away” button: “when this is tapped” → “open scene” Lost.", why: "Two buttons, two scenes: two endings. That's a choose-your-own story!", done: () => makerStoryButton(/Walk away/, "s3") },
      { words: "Play, and try both ways. (Start again for the other one.)", why: "Now add your own scenes: + Scene, some words, and buttons that open them.", done: () => makerLessonPlayed },
    ],
  },
  {
    id: "pet",
    name: "A virtual pet",
    about: "Your own boxes, timers, and messages between things.",
    start: () => {
      const g = makerStarter("pet");
      g.state.boxes = [];
      for (const t of g.state.scenes[0].things) {
        if (t.name === "Pet") t.stacks = t.stacks.filter((s) => s.blocks[0].type === "receive");
        if (t.words && t.words.kind === "button" && t.words.words === "Feed") t.stacks = [];
        if (t.words && t.words.kind === "button" && t.words.words === "Play") t.stacks = [];
      }
      return g;
    },
    steps: [
      { words: "Pick the pet. In the green Points blocks, press “Make a box” and call it food.", why: "A box keeps a number while the game plays. Points and lives are boxes too; this one is yours.", done: () => (maker.state.boxes || []).includes("food") },
      { words: "Give the pet “every 3 seconds” (When) → “add -1 to food”.", why: "Every few seconds the pet gets a bit hungrier, on its own: that's a timer.", done: () => makerScene().things.some((t) => t.name === "Pet" && t.stacks.some((s) => s.blocks[0].type === "every" && makerAnyBlock(s.blocks, (b) => b.type === "add" && b.f.box === "food" && Number(b.f.n) < 0))) },
      { words: "Pick the Feed button: “when this is tapped” → “add 2 to food” → “send message eat” (Control).", why: "A message is how one thing tells others something happened. The pet already has “when I receive eat”: look!", done: () => makerScene().things.some((t) => t.words && t.words.words === "Feed" && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "send") && makerAnyBlock(makerBlocksOf(t), (b) => b.type === "add" && b.f.box === "food")) },
      { words: "Play: watch food go down in the corner, and feed your pet.", why: "Now add the Play button the same way (a fun box, and the message play), and costume 2 when it's sad: “switch to costume 2”.", done: () => makerLessonPlayed },
    ],
  },
];
// (lesson 6: a button in the first scene that opens a scene)
function makerStoryButton(words, sceneId) {
  const t = maker.state.scenes[0].things.find((x) => x.words && words.test(x.words.words));
  const s = t && makerStackWith(t, (b) => b.type === "tapped");
  return Boolean(s && makerAnyBlock(s.blocks, (b) => b.type === "open" && b.f.scene === sceneId));
}
let makerLesson = null; // { lesson, at }
let makerLessonPlayed = false;
function makerLessonsDone() {
  try {
    return JSON.parse(localStorage.getItem("sunrise-maker-lessons") || "[]");
  } catch (problem) {
    return [];
  }
}
function makerLessonCards() {
  const done = makerLessonsDone();
  const list = document.createElement("div");
  list.className = "makerLessons";
  list.id = "makerLessons";
  makerLessons.forEach(function (l, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerLessonCard" + (done.includes(l.id) ? " done" : "");
    b.dataset.lesson = l.id;
    const n = document.createElement("span");
    n.className = "makerLessonNumber";
    if (done.includes(l.id)) n.appendChild(iconElement("check"));
    else n.textContent = String(i + 1);
    const words = document.createElement("span");
    words.className = "makerLessonWords";
    const t = document.createElement("b");
    t.textContent = l.name;
    const s = document.createElement("small");
    s.textContent = l.about + " · " + l.steps.length + " steps";
    words.append(t, s);
    b.append(n, words);
    b.addEventListener("click", () => makerStartLesson(l.id));
    list.appendChild(b);
  });
  return list;
}
async function makerStartLesson(id) {
  const lesson = makerLessons.find((l) => l.id === id);
  if (!lesson) return;
  const start = lesson.start();
  const ok = await makerNewGame(null, { title: "Lesson " + (makerLessons.indexOf(lesson) + 1) + ": " + lesson.name, state: start.state, pictures: start.pictures, quiet: true });
  if (!ok) return;
  makerLesson = { lesson, at: 0 };
  makerLessonPlayed = false;
  makerPicked = null;
  makerShowAll();
  makerShowLesson();
}
function makerShowLesson() {
  let panel = document.getElementById("makerLesson");
  if (!makerLesson || !maker) {
    if (panel) panel.remove();
    return;
  }
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "makerLesson";
    panel.className = "makerLesson";
    panel.setAttribute("aria-live", "polite");
    const top = document.querySelector("#makerApp .makerTop");
    top.after(panel);
  }
  const { lesson, at } = makerLesson;
  const step = lesson.steps[at];
  const done = Boolean(step.done());
  panel.textContent = "";
  const head = document.createElement("div");
  head.className = "makerLessonHead";
  const label = document.createElement("small");
  label.textContent = lesson.name + " · step " + (at + 1) + " of " + lesson.steps.length;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "makerLessonClose";
  close.id = "makerLessonClose";
  close.title = "Stop the lesson (your game stays)";
  close.setAttribute("aria-label", close.title);
  close.appendChild(iconElement("x"));
  close.addEventListener("click", function () {
    makerLesson = null;
    makerShowLesson();
  });
  head.append(label, close);
  const words = document.createElement("p");
  words.className = "makerLessonWords";
  words.id = "makerLessonWords";
  if (done) words.appendChild(iconElement("circle-check"));
  words.appendChild(document.createTextNode(" " + step.words));
  const why = document.createElement("p");
  why.className = "makerLessonWhy";
  why.textContent = "Why: " + step.why;
  const buttons = document.createElement("div");
  buttons.className = "makerLessonButtons";
  const back = document.createElement("button");
  back.type = "button";
  back.id = "makerLessonBack";
  back.textContent = "Back";
  back.disabled = at === 0;
  back.addEventListener("click", function () {
    makerLesson.at--;
    makerShowLesson();
  });
  const next = document.createElement("button");
  next.type = "button";
  next.id = "makerLessonNext";
  next.className = done ? "ready" : "";
  const last = at === lesson.steps.length - 1;
  next.textContent = last ? (done ? "Finished!" : "Finish") : done ? "Next step" : "Skip this step";
  next.addEventListener("click", function () {
    if (last) {
      if (done) {
        const all = makerLessonsDone();
        if (!all.includes(lesson.id)) all.push(lesson.id);
        try {
          localStorage.setItem("sunrise-maker-lessons", JSON.stringify(all));
        } catch (problem) {
          // (private browsing)
        }
        makerSays("Lesson finished! It's your game now: change anything you like.");
      }
      makerLesson = null;
      makerShowLesson();
      return;
    }
    makerLesson.at++;
    makerLessonPlayed = false;
    makerShowLesson();
  });
  buttons.append(back, next);
  panel.append(head, words, why, buttons);
}
// After any change: is the step done now?
function makerLessonCheck() {
  if (makerLesson) makerShowLesson();
}

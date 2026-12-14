// Learn to draw: step-by-step lessons ("Draw a cat in 6 steps").
// On the Home page under "Learn to draw". Each one starts a new drawing
// with a little window of steps. Each step shows faint lines where to
// draw (on top of the drawing, never saved), with the steps you've done
// fainter still. Draw over them with any brush, then Next. At the end,
// colour it in!
// The steps are drawn in a 100 × 100 box in the middle of the page, like
// the colouring pages (colouring.js drawColouringPage).

const drawingLessons = [
  {
    id: "cat",
    title: "Cat",
    steps: [
      { words: "Start with a big circle for the head.", draw: (o) => o.circle(50, 42, 22) },
      { words: "Two pointy ears on top.", draw: (o) => { o.shape([[32, 30], [30, 10], [44, 22]]); o.shape([[68, 30], [70, 10], [56, 22]]); } },
      { words: "Eyes and a little triangle nose.", draw: (o) => { o.ellipse(42, 40, 3.5, 5); o.ellipse(58, 40, 3.5, 5); o.shape([[47, 48], [53, 48], [50, 52]]); } },
      { words: "A smile and whiskers.", draw: (o) => { o.curve([[44, 55], [50, 60], [56, 55]]); o.line(36, 50, 20, 47); o.line(36, 53, 20, 55); o.line(64, 50, 80, 47); o.line(64, 53, 80, 55); } },
      { words: "A round body under the head.", draw: (o) => o.ellipse(50, 80, 18, 14) },
      { words: "And a curly tail. Done! Now colour it in.", draw: (o) => o.curve([[68, 84], [92, 82], [84, 62]]) },
    ],
  },
  {
    id: "owl",
    title: "Owl",
    steps: [
      { words: "Draw a tall egg shape for the body.", draw: (o) => o.ellipse(50, 54, 26, 34) },
      { words: "Two big circles for eyes.", draw: (o) => { o.circle(40, 40, 9); o.circle(60, 40, 9); } },
      { words: "Dots in the eyes, and a little beak.", draw: (o) => { o.circle(40, 40, 3); o.circle(60, 40, 3); o.shape([[46, 50], [54, 50], [50, 57]]); } },
      { words: "Ear tufts on top of the head.", draw: (o) => { o.shape([[30, 28], [28, 16], [38, 24]]); o.shape([[70, 28], [72, 16], [62, 24]]); } },
      { words: "Wings on each side.", draw: (o) => { o.curve([[26, 50], [16, 66], [30, 78]]); o.curve([[74, 50], [84, 66], [70, 78]]); } },
      { words: "Feathers on its tummy, and feet. Done!", draw: (o) => { o.curve([[42, 66], [46, 70], [50, 66]]); o.curve([[50, 66], [54, 70], [58, 66]]); o.curve([[46, 74], [50, 78], [54, 74]]); o.line(44, 88, 44, 94); o.line(56, 88, 56, 94); } },
    ],
  },
  {
    id: "turtle",
    title: "Turtle",
    steps: [
      { words: "A big half-circle for the shell.", draw: (o) => o.path((p, X, Y) => { p.moveTo(X(22), Y(64)); p.quadraticCurveTo(X(50), Y(14), X(78), Y(64)); p.closePath(); }) },
      { words: "Patterns on the shell.", draw: (o) => { o.shape([[42, 46], [50, 40], [58, 46], [56, 56], [44, 56]]); o.line(42, 46, 32, 50); o.line(58, 46, 68, 50); o.line(50, 40, 50, 30); } },
      { words: "A round head at the front.", draw: (o) => o.circle(86, 56, 8) },
      { words: "An eye and a smile.", draw: (o) => { o.circle(88, 54, 1.5); o.curve([[84, 60], [87, 62], [90, 60]]); } },
      { words: "Four little legs.", draw: (o) => { o.rect(28, 64, 8, 10); o.rect(42, 64, 8, 10); o.rect(56, 64, 8, 10); o.rect(68, 64, 8, 10); } },
      { words: "A tiny tail, and the ground. Done!", draw: (o) => { o.shape([[22, 62], [12, 66], [22, 66]]); o.line(6, 76, 94, 76); } },
    ],
  },
  {
    id: "rocket",
    title: "Rocket",
    steps: [
      { words: "Draw the rocket's long body.", draw: (o) => o.path((p, X, Y) => { p.moveTo(X(50), Y(8)); p.quadraticCurveTo(X(66), Y(22), X(64), Y(70)); p.lineTo(X(36), Y(70)); p.quadraticCurveTo(X(34), Y(22), X(50), Y(8)); }) },
      { words: "A round window.", draw: (o) => { o.circle(50, 36, 8); o.circle(50, 36, 5); } },
      { words: "Fins on each side.", draw: (o) => { o.shape([[36, 52], [22, 76], [36, 70]]); o.shape([[64, 52], [78, 76], [64, 70]]); } },
      { words: "Flames coming out the bottom.", draw: (o) => o.path((p, X, Y) => { p.moveTo(X(40), Y(70)); p.lineTo(X(44), Y(86)); p.lineTo(X(50), Y(78)); p.lineTo(X(56), Y(90)); p.lineTo(X(60), Y(70)); }) },
      { words: "Stars around it. Done!", draw: (o) => { for (const [x, y] of [[16, 20], [82, 16], [86, 50], [14, 54]]) { o.line(x - 4, y, x + 4, y); o.line(x, y - 4, x, y + 4); } } },
    ],
  },
  {
    id: "butterfly",
    title: "Butterfly",
    steps: [
      { words: "A long thin body down the middle.", draw: (o) => o.ellipse(50, 52, 4, 26) },
      { words: "A round head, and two feelers.", draw: (o) => { o.circle(50, 22, 5); o.curve([[48, 18], [44, 8], [38, 8]]); o.curve([[52, 18], [56, 8], [62, 8]]); } },
      { words: "Two big wings at the top.", draw: (o) => { o.ellipse(32, 40, 17, 14, -0.5); o.ellipse(68, 40, 17, 14, 0.5); } },
      { words: "Two smaller wings at the bottom.", draw: (o) => { o.ellipse(36, 66, 12, 10, 0.4); o.ellipse(64, 66, 12, 10, -0.4); } },
      { words: "Spots on the wings, the same on both sides. Done!", draw: (o) => { o.circle(30, 40, 5); o.circle(70, 40, 5); o.circle(36, 66, 3.5); o.circle(64, 66, 3.5); } },
    ],
  },
];

let learning = null; // { lesson, step } while a lesson is going

// The cards on the Home page (a little picture of each finished drawing)
for (const lesson of drawingLessons) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "colouringCard learnCard";
  card.id = "learn-" + lesson.id;
  card.title = "Learn to draw a " + lesson.title.toLowerCase() + ", in " + lesson.steps.length + " steps";
  const preview = document.createElement("canvas");
  preview.width = 220;
  preview.height = 150;
  const p = preview.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, preview.width, preview.height);
  for (const step of lesson.steps) drawColouringPage(step, p, preview.width, preview.height);
  const name = document.createElement("span");
  name.textContent = lesson.title;
  const steps = document.createElement("small");
  steps.className = "learnSteps";
  steps.textContent = lesson.steps.length + " steps";
  name.appendChild(steps);
  card.append(preview, name);
  card.addEventListener("click", () => startLearning(lesson));
  document.getElementById("learnList").appendChild(card);
}

// Start one: a new drawing, the steps window, and the first step's lines
async function startLearning(lesson) {
  await startFromTemplate({ title: "Learn: " + lesson.title, parts: [] });
  if (currentScreen !== "editor") return; // (too many drawings: it said so)
  currentDrawing.title = "Learn: " + lesson.title;
  document.getElementById("drawingTitle").value = currentDrawing.title;
  scheduleAutosave();
  learning = { lesson, step: 0 };
  setTool("brush");
  showLearnStep();
}

// The faint lines: steps done (very faint), this step (dashed, in colour)
function learnGuide() {
  let guide = document.getElementById("learnGuide");
  const area = areaSize();
  if (!guide) {
    guide = document.createElement("canvas");
    guide.id = "learnGuide";
    stage.appendChild(guide);
  }
  if (guide.width !== Math.round(area.w) || guide.height !== Math.round(area.h)) {
    guide.width = Math.round(area.w);
    guide.height = Math.round(area.h);
  }
  guide.style.width = area.w + "px";
  guide.style.height = area.h + "px";
  return guide;
}
function drawLearnGuide() {
  if (!learning) return;
  const guide = learnGuide();
  const p = guide.getContext("2d");
  p.clearRect(0, 0, guide.width, guide.height);
  const steps = learning.lesson.steps;
  for (let i = 0; i < learning.step; i++) drawColouringPage(steps[i], p, guide.width, guide.height, { colour: "rgba(120, 96, 216, 0.22)" });
  drawColouringPage(steps[learning.step], p, guide.width, guide.height, { colour: "rgba(255, 107, 107, 0.85)", width: 1.4, dash: true });
}

// The little window with the steps
function showLearnStep() {
  if (!learning) return;
  const { lesson, step } = learning;
  let panel = document.getElementById("learnPanel");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "learnPanel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "learnTitle");
    panel.innerHTML =
      '<div class="learnTop"><b id="learnTitle"></b><span id="learnReadHolder"></span><button type="button" id="learnStop" class="roundButton" title="Stop the lesson (your drawing stays)" aria-label="Stop the lesson"></button></div>' +
      '<div class="learnDots" id="learnDots"></div>' +
      '<p id="learnWords"></p>' +
      '<div class="learnButtons"><button type="button" id="learnBack"></button><button type="button" id="learnNext" class="weeklyGo"></button></div>';
    panel.querySelector("#learnStop").appendChild(iconElement("x"));
    panel.querySelector("#learnReadHolder").appendChild(readAloudButton(() => document.getElementById("learnWords").textContent, "learnRead")); // (readaloud.js)
    panel.querySelector("#learnStop").addEventListener("click", () => stopLearning(false));
    panel.querySelector("#learnBack").addEventListener("click", () => goToLearnStep(learning.step - 1));
    panel.querySelector("#learnNext").addEventListener("click", function () {
      if (learning.step === learning.lesson.steps.length - 1) stopLearning(true);
      else goToLearnStep(learning.step + 1);
    });
    document.body.appendChild(panel);
  }
  setIconLabel(panel.querySelector("#learnTitle"), "pencil", "Draw a " + lesson.title.toLowerCase() + ": step " + (step + 1) + " of " + lesson.steps.length);
  const dots = panel.querySelector("#learnDots");
  dots.textContent = "";
  lesson.steps.forEach(function (s, i) {
    const dot = document.createElement("span");
    dot.className = i < step ? "done" : i === step ? "now" : "";
    dots.appendChild(dot);
  });
  panel.querySelector("#learnWords").textContent = lesson.steps[step].words + (step === 0 ? " Draw over the dashed red lines." : "");
  const back = panel.querySelector("#learnBack");
  back.disabled = step === 0;
  setIconLabel(back, "chevron-left", "Back");
  setIconLabel(panel.querySelector("#learnNext"), step === lesson.steps.length - 1 ? "check" : "chevron-right", step === lesson.steps.length - 1 ? "Finished!" : "Next step");
  drawLearnGuide();
}
function goToLearnStep(n) {
  if (!learning) return;
  learning.step = Math.max(0, Math.min(learning.lesson.steps.length - 1, n));
  showLearnStep();
}
// The end (finished = you did every step): the lines and the window go
function stopLearning(finished) {
  const lesson = learning && learning.lesson;
  learning = null;
  const panel = document.getElementById("learnPanel");
  if (panel) panel.remove();
  const guide = document.getElementById("learnGuide");
  if (guide) guide.remove();
  if (finished && lesson) {
    setTool("fill");
    tellUser("Well done!", { words: "You drew a " + lesson.title.toLowerCase() + ". Now colour it in: the paint bucket is ready." });
  }
}

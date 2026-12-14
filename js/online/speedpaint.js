// Share a speed paint: the drawing's time-lapse (history.js) as a short
// video, about 15 seconds however long you drew, with a Sunrise bar along
// the bottom (its name, and "sunrise."). Send it to a chat, or save it.
// (The time-lapse window → Share speed paint.)

const speedPaintMost = 15000; // (about this long, in milliseconds)

async function makeSpeedPaint() {
  if (!timelapseFrames.length || !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
  const first = await loadPicture(timelapseFrames[0]);
  const bar = 44;
  const screen = document.createElement("canvas");
  screen.width = Math.max(320, first.width);
  screen.height = Math.round((screen.width / first.width) * first.height) + bar;
  const p = screen.getContext("2d");
  const type = ["video/webm;codecs=vp9", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) || "video/webm";
  const recorder = new MediaRecorder(screen.captureStream(30), { mimeType: type, videoBitsPerSecond: 1200000 });
  const pieces = [];
  recorder.ondataavailable = (event) => event.data.size > 0 && pieces.push(event.data);
  const finished = new Promise((resolve) => (recorder.onstop = resolve));
  const title = String((currentDrawing && currentDrawing.title) || "My drawing").slice(0, 40);
  const draw = async function (frame) {
    p.fillStyle = "white";
    p.fillRect(0, 0, screen.width, screen.height);
    p.drawImage(await loadPicture(frame), 0, 0, screen.width, screen.height - bar);
    const band = p.createLinearGradient(0, 0, screen.width, 0);
    band.addColorStop(0, "#ff9a76");
    band.addColorStop(0.5, "#ff6f91");
    band.addColorStop(1, "#7860d8");
    p.fillStyle = band;
    p.fillRect(0, screen.height - bar, screen.width, bar);
    p.fillStyle = "white";
    p.font = "600 18px Inter, Arial, sans-serif";
    p.textBaseline = "middle";
    p.textAlign = "left";
    p.fillText(title, 14, screen.height - bar / 2);
    p.font = "800 20px Inter, Arial, sans-serif";
    p.textAlign = "right";
    p.fillText("sunrise.", screen.width - 14, screen.height - bar / 2);
  };
  recorder.start();
  // (each picture for long enough that the whole thing is about 15 seconds)
  const frameTime = Math.max(40, Math.min(250, speedPaintMost / timelapseFrames.length));
  for (const frame of timelapseFrames) {
    await draw(frame);
    await new Promise((r) => setTimeout(r, frameTime));
  }
  await new Promise((r) => setTimeout(r, 1500)); // (hold the finished drawing)
  recorder.stop();
  await finished;
  return new Blob(pieces, { type: type.split(";")[0] });
}

async function shareSpeedPaint() {
  const button = document.getElementById("speedPaintButton");
  button.disabled = true;
  setIconLabel(button, "hourglass", "Making it…");
  let video = null;
  try {
    video = await makeSpeedPaint();
  } catch (problem) {
    video = null;
  }
  button.disabled = false;
  setIconLabel(button, "film", "Share speed paint");
  if (!video) return tellUser("Couldn't make it", { words: "This browser can't make videos. Try Chrome or Edge." });
  if (video.size > biggestVideo) return tellUser("It's too big to send", { words: "Videos can be up to 5 MB. Save it instead (Save video)." });
  openSpeedPaintShare(video);
}
function openSpeedPaintShare(video) {
  let dialog = document.getElementById("speedPaintDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "speedPaintDialog";
    dialog.setAttribute("aria-labelledby", "speedPaintTitle");
    dialog.innerHTML =
      '<h3 id="speedPaintTitle"></h3><video id="speedPaintVideo" class="speedPaintVideo" controls playsinline muted loop></video>' +
      '<b class="pollLabel">Send it to a chat</b><div id="speedPaintChats" class="forwardList"></div><p id="speedPaintNote" class="profileMessage" role="status"></p>' +
      '<div class="binButtons"><button type="button" id="speedPaintSave"></button><button type="button" id="speedPaintClose">Close</button></div>';
    setIconLabel(dialog.querySelector("#speedPaintTitle"), "film", "Your speed paint");
    setIconLabel(dialog.querySelector("#speedPaintSave"), "download", "Save video");
    dialog.querySelector("#speedPaintClose").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", function () {
      const v = dialog.querySelector("#speedPaintVideo");
      if (v.src) URL.revokeObjectURL(v.src);
      v.removeAttribute("src");
    });
    document.body.appendChild(dialog);
  }
  const player = dialog.querySelector("#speedPaintVideo");
  player.src = URL.createObjectURL(video);
  player.play().catch(function () {});
  const ending = video.type === "video/mp4" ? "mp4" : "webm";
  const name = saveFileName("-speed-paint." + ending); // (export.js)
  dialog.querySelector("#speedPaintSave").onclick = () => downloadFile(video, name);
  const list = dialog.querySelector("#speedPaintChats");
  list.textContent = "";
  for (const chat of chats) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "guessChat forwardChoice";
    b.appendChild(chatAvatar(chat, 36));
    const title = document.createElement("b");
    title.textContent = chatTitle(chat);
    b.appendChild(title);
    b.addEventListener("click", async function () {
      b.disabled = true;
      const note = dialog.querySelector("#speedPaintNote");
      note.textContent = "Sending…";
      const ok = await sendChatFile(new File([video], "speed-paint." + ending, { type: video.type }), chat.id); // (chat.js)
      note.textContent = ok ? "Sent to " + chatTitle(chat) + "!" : "Couldn't send it.";
      b.disabled = false;
    });
    list.appendChild(b);
  }
  if (!chats.length) list.textContent = "No chats yet: you can still save it.";
  const timelapse = document.getElementById("timelapseDialog");
  if (timelapse.open) timelapse.close();
  if (!dialog.open) dialog.showModal();
}

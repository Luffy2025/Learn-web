// Sunrise World's feature: Take a photo (the side button, or R): the island
// as you see it, no buttons in it; then draw on it (a new drawing) or
// download it.

// The photo now (a picture of the 3D view), in its window
function takePhoto(game) {
  const app = game.app;
  if (!game.shown || !game.me) return;
  const v = game.shown.view;
  let picture = "";
  try {
    v.renderer.render(v.scene, v.camera); // (drawn now, so the picture is there to copy)
    picture = v.renderer.domElement.toDataURL("image/jpeg", 0.9);
  } catch (problem) {
    return app.say("Couldn't take a photo: " + app.friendlyError(problem), false, true);
  }
  // (a flash)
  const flash = document.createElement("div");
  flash.className = "worldFlash";
  document.getElementById("worldApp").appendChild(flash);
  setTimeout(() => flash.remove(), 450);
  const old = document.getElementById("worldPhotoDialog");
  if (old) old.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "worldPhotoDialog";
  const h = document.createElement("h3");
  h.append(app.iconElement("camera"), document.createTextNode(" Your photo"));
  const img = document.createElement("img");
  img.className = "worldPhotoPicture";
  img.alt = "A photo of " + ((game.world && game.world.name) || "the island");
  img.src = picture;
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = "Keep it as one of your drawings (and draw on it), or save it to this device.";
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const keep = document.createElement("button");
  keep.type = "button";
  keep.id = "worldPhotoKeep";
  keep.append(app.iconElement("brush"), document.createTextNode(" Draw on it"));
  keep.addEventListener("click", async function () {
    dialog.close();
    dialog.remove();
    const pic = new Image();
    pic.src = picture;
    try {
      await pic.decode();
    } catch (problem) {
      return;
    }
    const title = ("Photo of " + ((game.world && game.world.name) || "my island")).slice(0, 60);
    await app.closeWorld();
    await app.startFromTemplate({ title, picture: pic, parts: [] }); // (a new drawing, saved straight away: templates.js)
  });
  const save = document.createElement("a");
  save.className = "worldPhotoSave";
  save.href = picture;
  save.download = "sunrise-world-photo.jpg";
  save.append(app.iconElement("download"), document.createTextNode(" Download"));
  const close = document.createElement("button");
  close.type = "button";
  close.className = "primary";
  close.textContent = "Not now";
  close.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.append(keep, save, close);
  dialog.append(h, img, note, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}

export default {
  name: "photo",
  setup(game) {
    game.ui.sideButton({ id: "worldPhoto", label: "Photo", title: "Take a photo (R)", ariaLabel: "Take a photo", className: "worldSideButton", icon: "camera", run: () => takePhoto(game), order: 60, when: (g) => g.mode !== "build" });
    // (R, while you're playing and nothing else has the keys)
    document.addEventListener("keydown", function (e) {
      const app = document.getElementById("worldApp");
      if (!app || app.hidden || !game.shown || game.mode !== "play" || e.code !== "KeyR" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      const t = /** @type {HTMLElement} */ (e.target);
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      takePhoto(game);
    });
  },
};

// Sunrise's own Ask panel (instead of prompt / confirm / alert)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
Object.assign(window, realAsk); askText = realAsk.askText; askYesNo = realAsk.askYesNo; tellUser = realAsk.tellUser;
let browserBoxes = 0;
window.prompt = window.confirm = window.alert = () => { browserBoxes++; return null; };
const D = () => $("askDialog");
const vis = (id) => $(id).style.display !== "none";
const typeIn = (id, text) => { $(id).value = text; $(id).dispatchEvent(new Event("input", { bubbles: true })); };
const esc = () => D().dispatchEvent(new Event("cancel", { cancelable: true }));
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    // ----- Rename a layer -----
    const layer = drawLayers()[0];
    renameDrawingLayer(layer); await wait(30);
    check(D() && D().open, "Rename layer opens Sunrise's own panel");
    check($("askTitle").textContent === "Rename layer" && $("askYes").textContent === "Rename" && $("askNo").textContent === "Cancel", "title and buttons: Rename layer / Cancel / Rename");
    check(vis("askInput") && !vis("askArea") && $("askInput").value === "Layer 1", "a box with the old name in it");
    check(document.activeElement === $("askInput") && $("askInput").selectionEnd - $("askInput").selectionStart === 7, "ready to type: the old name is selected");
    typeIn("askInput", "   ");
    check($("askYes").disabled, "OK is greyed out while the box is empty");
    typeIn("askInput", "  Sky  ");
    $("askYes").click(); await wait(30);
    check(!D().open && layer.dataset.name === "Sky", "Rename → the layer is called Sky (spaces trimmed)");
    check(/Sky/.test($("layerList").textContent), "the Layers list shows the new name");
    // Enter = OK (the form submits)
    renameDrawingLayer(layer); await wait(30);
    typeIn("askInput", "Ground");
    D().querySelector("form").requestSubmit(); await wait(30);
    check(layer.dataset.name === "Ground", "Enter renames it too");
    // Escape and Cancel change nothing
    renameDrawingLayer(layer); await wait(30); typeIn("askInput", "Nope"); esc(); await wait(30);
    check(!D().open && layer.dataset.name === "Ground", "Escape = Cancel (nothing changes)");
    renameDrawingLayer(layer); await wait(30); typeIn("askInput", "Nope"); $("askNo").click(); await wait(30);
    check(layer.dataset.name === "Ground", "Cancel changes nothing");
    // ----- Delete a layer: a red Delete, Cancel picked first -----
    addDrawingLayer(); const l2 = canvas;
    deleteDrawingLayer(l2); await wait(30);
    check(D().open && !vis("askInput") && !vis("askArea"), "Delete layer asks (no typing box)");
    check($("askYes").classList.contains("askDanger") && $("askYes").textContent === "Delete", "the Delete button is red");
    check(document.activeElement === $("askNo"), "Cancel is picked first (pressing Enter by accident is safe)");
    check(/goes too/.test($("askWords").textContent), "it says what will happen");
    $("askNo").click(); await wait(30);
    check(drawLayers().length === 2, "Cancel keeps the layer");
    deleteDrawingLayer(l2); await wait(30); $("askYes").click(); await wait(30);
    check(drawLayers().length === 1, "Delete deletes it");
    // ----- A message (OK only) -----
    tellUser("Hello", { words: "Just saying." }); await wait(30);
    check(D().open && !vis("askNo") && $("askYes").textContent === "OK" && !$("askYes").classList.contains("askDanger"), "a message has just an OK button");
    $("askYes").click(); await wait(30);
    check(!D().open, "OK closes it");
    // ----- A bigger box (comments, group descriptions) -----
    const p = askText("Add a comment", { lines: 3, most: 500, yes: "Post" }); await wait(30);
    check(vis("askArea") && !vis("askInput") && $("askArea").maxLength === 500, "comments get a bigger box (up to 500 letters)");
    typeIn("askArea", "line one\nline two");
    $("askArea").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true, cancelable: true }));
    check((await p) === "line one\nline two", "Ctrl+Enter posts it (Enter alone makes a new line)");
    // Allowed empty (nickname: empty = use their real name)
    const q = askText("Nickname", { value: "Bo", allowEmpty: true }); await wait(30);
    typeIn("askInput", "");
    check(!$("askYes").disabled, "where empty is allowed, OK still works");
    $("askYes").click();
    check((await q) === "", "…and gives back empty");
    // Letter count near the limit
    const r = askText("Name", { most: 10 }); await wait(30);
    typeIn("askInput", "abcdefghi");
    check($("askCount").textContent === "9 / 10", "a letter count shows near the limit");
    esc(); check((await r) === null, "Escape gives back nothing");
    // ----- Rename a drawing on the home page -----
    await saveNow(); await wait(200);
    const id = currentDrawing.id;
    renameDrawing(FB.drawings[id] ? Object.assign({ id }, FB.drawings[id]) : currentDrawing); await wait(30);
    check(D().open && $("askTitle").textContent === "Rename drawing", "Rename drawing uses the panel");
    $("askNo").click(); await wait(20);
    // ----- Dark mode -----
    document.documentElement.dataset.theme = "dark";
    tellUser("Dark?"); await wait(30);
    const bg = getComputedStyle(D()).backgroundColor;
    check(bg !== "rgb(255, 255, 255)", "dark mode: the panel is dark (" + bg + ")");
    $("askYes").click(); await wait(20);
    check(browserBoxes === 0, "the browser's own boxes were never used");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();

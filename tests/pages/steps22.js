// Dragging rows in the Layers list
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const rows = () => Array.from($("layerList").children).filter((r) => !r.classList.contains("layerDropLine"));
const names = () => rows().map((r) => r.textContent.trim());
const rowOf = (el) => rows().find((r) => r.dataset.id === el.dataset.id);
// Drag a row onto another row's top (before) or bottom half
async function dragRow(from, onto, half) {
  const a = from.getBoundingClientRect(), b = onto.getBoundingClientRect();
  const y = half === "top" ? b.top + 2 : b.bottom - 2;
  from.querySelector("span").dispatchEvent(PE("pointerdown", a.left + 20, a.top + a.height / 2));
  for (let i = 1; i <= 6; i++) window.dispatchEvent(PE("pointermove", a.left + 20, a.top + a.height / 2 + ((y - a.top - a.height / 2) * i) / 6));
  const line = !!$("layerList").querySelector(".layerDropLine");
  window.dispatchEvent(PE("pointerup", a.left + 20, y));
  from.dispatchEvent(new MouseEvent("click", { bubbles: true })); // the browser's click after the drag
  await wait(50);
  return line;
}
const order = () => stackItems().map((el) => el.dataset.id);
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    makeShape("circle", 100, 100); let circle = selectedItem;
    makeShape("square", 300, 100); let square = selectedItem;
    makeShape("star", 500, 100); let star = selectedItem;
    const ids = [circle, square, star].map((e) => e.dataset.id);
    const refind = () => ([circle, square, star] = ids.map((id) => stackItems().find((e) => e.dataset.id === id)));
    addDrawingLayer(); const layer2 = canvas;
    const layer1 = drawLayers()[0];
    await wait(50);
    log("INFO list: " + names().join(" | "));
    check(rows().length === 5, "5 rows: 2 layers and 3 shapes");
    // 1. Drag the bottom row (Layer 1, at the back) to the top
    const before = order();
    const sawLine = await dragRow(rowOf(layer1), rows()[0], "top");
    check(sawLine, "a line shows where it will go while dragging");
    check(stackItems()[stackItems().length - 1] === layer1, "Layer 1 dragged to the top is now in front");
    check(!$("layerList").querySelector(".layerDropLine"), "the line goes away after dropping");
    check(canvas === layer2, "dragging didn't count as a click (still drawing on Layer 2)");
    undo(); await wait(100);
    check(order().join() === before.join(), "Undo puts it back");
    refind();
    // 2. Several selected items move together, keeping their order
    setTool("cursor"); selectItem(circle);
    rowOf(star).dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })); await wait(50);
    check(selectedSet.has(circle) && selectedSet.has(star) && !selectedSet.has(square), "Shift+click in the list adds to the selection");
    check(rowOf(circle).style.background && rowOf(star).style.background && !rowOf(square).style.background, "both selected rows are highlighted");
    const back = stackItems()[0];
    await dragRow(rowOf(star), rowOf(back), "bottom");
    const s = stackItems();
    check(s[0] === circle && s[1] === star, "circle and star dragged together to the back (circle still behind star): " + s.map((e) => stackLabel(e)).join(","));
    check(s.includes(square) && s.length === 5, "nothing lost");
    // 3. Selecting on the canvas shows in the list
    selectItem(square); await wait(20);
    check(rowOf(square).style.background && !rowOf(circle).style.background, "selecting on the canvas highlights it in the list");
    // 4. A tiny wobble is still a click, not a drag
    const o = order();
    const r = rowOf(circle).getBoundingClientRect();
    rowOf(circle).querySelector("span").dispatchEvent(PE("pointerdown", r.left + 20, r.top + 5));
    window.dispatchEvent(PE("pointermove", r.left + 21, r.top + 7));
    window.dispatchEvent(PE("pointerup", r.left + 21, r.top + 7));
    rowOf(circle).dispatchEvent(new MouseEvent("click", { bubbles: true })); await wait(30);
    check(order().join() === o.join() && selectedItem === circle && selectedSet.size === 1, "a small wobble is a normal click (selects it)");
    // 5. The ▲▼ buttons still work and don't start a drag
    const btn = rowOf(circle).querySelector("button");
    btn.dispatchEvent(PE("pointerdown", 0, 0)); btn.click(); await wait(30);
    check(order().indexOf(circle.dataset.id) === o.indexOf(circle.dataset.id) + 1, "the Forward button still works");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();

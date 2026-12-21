// Sunrise World: the big Model Maker (like the product owner's picture): the layout (rail, Primitives / Parts / Templates, the 3D view with tools and a view cube, Style / Detail / Behavior, layers, views, model info, the in-world preview), new shapes and smart parts, material presets, patterns, roughness, the move handles, name, hide and lock a part, a template, Publish to My World
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const q = (sel) => document.querySelector("#worldModelMaker " + sel);
const mm = () => window.worldModelMakerOpen;
(async () => {
  try {
    window.confirm = () => true;
    window.askYesNo = async () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    await worldShowTray("models");
    document.querySelector('#worldTray [data-item="model-maker"]').click();
    check(await until(() => $("worldTemplateDialog") && document.querySelector('#worldTemplateDialog [data-template="cafe"]'), 20000), "templates: a café chair too");
    document.querySelector('#worldTemplateDialog [data-template="empty"]').click();
    check(await until(() => mm() && $("worldModelMaker")), "Model Maker opens");

    // ----- The layout -----
    check(["build", "edit", "paint", "material", "texture", "behavior", "settings"].every((id) => q('[data-rail="' + id + '"]')), "the left rail: Build, Edit, Paint, Material, Texture, Behavior, Settings");
    check(["shapes", "smart", "templates"].every((id) => q('[data-lib="' + id + '"]')) && ["style", "detail", "behavior"].every((id) => q('[data-prop="' + id + '"]')), "tabs: Primitives / Parts / Templates; Style / Detail / Behavior");
    check(["cube", "sphere", "cylinder", "cone", "torus", "pyramid", "plane", "wedge", "capsule"].every((n) => [...document.querySelectorAll("#worldModelMaker .mmAdd [data-shape]")].some((b) => b.textContent.trim().toLowerCase() === n)), "Primitives: cube, sphere, cylinder, cone, torus, pyramid, plane, wedge, capsule (and more)");
    check(["seat", "back", "arm", "leg", "cushion", "pillow"].every((id) => q('.mmSmart [data-shape="' + id + '"]')), "Smart parts: chair seat, chair back, armrest, leg, cushion, pillow");
    check(await until(() => q('.mmAdd [data-shape="torus"] img[src^="data:image"]'), 15000), "…with little 3D pictures");
    check(q(".mmTools [data-tool='move']") && q(".mmTools [data-tool='turn']") && q(".mmTools [data-tool='size']") && q(".mmTools [data-tool='grid']") && q(".mmTools [data-tool='snap']") && q(".mmCam [data-tool='in']") && document.querySelectorAll("#worldModelMaker .mmFace").length === 6, "over the view: pick, move, turn, size, grid, snap; camera; a view cube");
    check(q(".mmTree") && q(".mmViews [data-view='wire']") && q(".mmInfoList") && q('[data-mm="publish"]'), "layers, views, model info, Publish to My World");

    // ----- Smart parts, styles -----
    q('.mmSmart [data-shape="cushion"]').click();
    check(await until(() => mm().model().parts.length === 2 && mm().model().parts[1].s === "cushion" && mm().model().parts[1].t === "gingham" && mm().picked() === 1), "a cushion (gingham fabric), picked");
    q('[data-material="ceramic"]').click();
    check(mm().model().parts[1].m === "ceramic", "Material preset: ceramic");
    q('[data-pattern="polka"]').click();
    check(mm().model().parts[1].t === "polka", "Texture: dots");
    const rough = q('[data-slider="look-Roughness"]');
    rough.value = "0.2"; rough.dispatchEvent(new Event("input")); rough.dispatchEvent(new Event("change"));
    check(Math.abs(mm().model().parts[1].ro - 0.2) < 0.001, "Roughness: 0.2");
    q('[data-colour="#b197fc"]').click();
    check(mm().model().parts[1].c === "#b197fc", "Colour: lilac");
    // ----- The Material panel: more materials, glow, a colour code, the wheel -----
    q('[data-material="gold"]').click();
    check(mm().model().parts[1].m === "gold" && q('[data-material="marble"]') && q('[data-material="brick"]'), "Material: gold (and marble, brick…)");
    const glow = q('[data-slider="look-Emission"]');
    glow.value = "0.5"; glow.dispatchEvent(new Event("input")); glow.dispatchEvent(new Event("change"));
    check(Math.abs(mm().model().parts[1].em - 0.5) < 0.001, "Emission: it glows");
    const hex = q(".mmHex");
    hex.value = "#123456"; hex.dispatchEvent(new Event("change"));
    check(mm().model().parts[1].c === "#123456", "type a colour code: #123456");
    const wr = q(".mmWheel").getBoundingClientRect();
    const ringY = wr.top + ((160 - 134) / 320) * wr.height;
    const wx = wr.left + wr.width / 2;
    q(".mmWheel").dispatchEvent(new PointerEvent("pointerdown", { clientX: wx, clientY: ringY, pointerId: 3, bubbles: true }));
    q(".mmWheel").dispatchEvent(new PointerEvent("pointerup", { clientX: wx, clientY: ringY, pointerId: 3, bubbles: true }));
    check(mm().model().parts[1].c !== "#123456" && q(".mmHex").value === mm().model().parts[1].c.toUpperCase(), "the colour wheel: tap the ring, a new colour (" + mm().model().parts[1].c + ")");
    // ----- Detail: a name; the handles move it -----
    q('[data-prop="detail"]').click();
    const nm = q(".mmPartName");
    nm.value = "Comfy cushion"; nm.dispatchEvent(new Event("change"));
    check(mm().model().parts[1].n === "Comfy cushion" && /Comfy cushion/.test(q(".mmTree").textContent), "name it: in the layers too");
    const g = mm().gizmo();
    check(g.object && g.mode === "translate", "the move handles are on it");
    const x0 = mm().model().parts[1].p[0];
    g.dispatchEvent({ type: "dragging-changed", value: true });
    g.object.position.x += 0.3;
    g.dispatchEvent({ type: "objectChange" });
    g.dispatchEvent({ type: "dragging-changed", value: false });
    check(Math.abs(mm().model().parts[1].p[0] - (x0 + 0.3)) < 0.01, "drag the arrow: it moves");
    q('[data-mm="undo"]').click();
    check(Math.abs(mm().model().parts[1].p[0] - x0) < 0.01, "Undo: back");
    mm().tool("turn");
    check(mm().gizmo().mode === "rotate", "Turn: rings to turn it");
    // ----- Layers: hide and lock -----
    q('.mmTree li:nth-child(3) .mmTreeLock').click();
    check(mm().model().parts[1].l === true && !mm().gizmo().object, "lock it: no handles");
    q('.mmTree li:nth-child(3) .mmTreeEye').click();
    check(mm().model().parts[1].h === true, "hide it (while you work)");
    // ----- Info -----
    const info = mm().info();
    check(info.parts === 2 && info.tris > 0 && /Polygons/.test(q(".mmInfoList").textContent) && /Optimised/.test(q(".mmBadge").textContent), "Model info: polygons, parts, materials, size; Optimised");
    // ----- A template -----
    q('[data-lib="templates"]').click();
    q('.mmTemplates [data-template="cafe"]').click();
    check(await until(() => mm().model().parts.length === 10 && mm().model().seat), "Templates: the café chair (10 parts, a seat)");
    // ----- Model info: category and tags -----
    const cat = q(".mmCategory");
    cat.value = "furniture"; cat.dispatchEvent(new Event("change"));
    check(mm().model().cat === "furniture", "Category: furniture");
    for (const t of ["garden", "cosy"]) {
      const box = q(".mmTagAdd");
      box.value = t;
      box.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }
    check(JSON.stringify(mm().model().tags) === '["garden","cosy"]' && document.querySelectorAll("#worldModelMaker .mmTag").length === 2, "Tags: #garden #cosy");
    q(".mmTag button").click();
    check(JSON.stringify(mm().model().tags) === '["cosy"]', "take a tag away");
    if (!q(".mmPreview").hidden) {
      q('[data-preview="1"]').click();
      check(/Sunset/.test(q(".mmPreviewWhere").textContent), "Preview in World: the next garden (sunset)");
    }
    // ----- Publish to My World -----
    q(".mmName").value = "Café chair"; q(".mmName").dispatchEvent(new Event("input"));
    q('[data-mm="publish"]').click();
    check(await until(() => !$("worldModelMaker") && (FB.models || []).length === 1 && worldBuilder && /^custom\./.test(worldBuilder.state().picked || ""), 15000), "Publish to My World: saved, and ready to put on your island");
    await worldBuilder.tapTile(12.5, 20.5);
    check(worldShown.entries.some((e) => /^custom\./.test(e.a)), "tap: it's on your island");
    check(FB.models[0].parts.cat === "furniture" && JSON.stringify(FB.models[0].parts.tags) === '["cosy"]', "…saved with its category and tags");

    // ----- Placing it, like the pictures: a glow, arrows and a ring round it -----
    const placed = worldBuilder.selected() || worldShown.entries.find((e) => /^custom\./.test(e.a));
    if (!worldBuilder.selected()) worldBuilder.select(placed);
    check(worldBuilder.selected() === placed && typeof worldShown.handleAt === "function", "it's picked: glowing, with arrows and a ring");
    const px = placed.x;
    const pz = placed.z;
    worldBuilder.dragHandle("x", 2);
    check(placed.x === px + 2 && placed.z === pz, "drag the red arrow: it slides left and right only (" + placed.x + ", " + placed.z + ")");
    worldBuilder.dragHandle("z", -1);
    check(placed.z === pz - 1 && placed.x === px + 2, "the blue arrow: front and back only");
    const r0 = placed.r;
    worldBuilder.dragHandle("turn", 1, 0);
    check(placed.r !== r0, "drag round the ring: it turns");
    $("worldUndo").click();
    check(placed.r === r0, "Undo: back as it was");
    check(document.querySelector("#worldApp.building") && getComputedStyle($("worldThingBar")).position === "absolute" && getComputedStyle(document.querySelector(".worldBuildCard")).position === "absolute", "on a computer: the catalogue down the left, the tools along the top");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();

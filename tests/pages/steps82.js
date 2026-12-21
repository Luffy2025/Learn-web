// Sunrise World: Model Maker's Edit Mode on a phone (390 × 844; docs/design/CORE_MODEL_EDIT_MODE_PRD.md, R9): every
// tool's button on the screen, 44 px and more, with its words; pressing each one works; what's picked in words;
// Done gives the shape back
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const mm = () => window.worldModelMakerOpen;
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens (" + innerWidth + " × " + innerHeight + ")");
    worldGame.ask("model-maker").openModelMaker(); // (not waited for: it waits for the template you pick)
    await until(() => document.querySelector('#worldTemplateDialog [data-template="empty"]'));
    document.querySelector('#worldTemplateDialog [data-template="empty"]').click();
    check(await until(() => mm() && mm().model().parts.length === 1), "Model Maker: a cube");
    mm().pick(0);
    const go = document.querySelector('#worldModelMaker [data-tool="editshape"]');
    const r0 = go && go.getBoundingClientRect();
    check(go && r0.width >= 44 && r0.height >= 44 && r0.right <= innerWidth && r0.bottom <= innerHeight, "the Edit shape button: on the screen, 44 px");
    go.click();
    check(await until(() => mm().editing()), "tap it: Edit Mode");
    const sb = document.querySelector("#worldModelMaker .mmStage").getBoundingClientRect();
    check(sb.width > innerWidth * 0.85 && sb.height > innerHeight * 0.6, "the view fills the phone while editing (" + Math.round(sb.width) + " × " + Math.round(sb.height) + ")");
    const buttons = [...document.querySelectorAll("#worldModelMaker [data-edit]")];
    const off = buttons.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; });
    check(buttons.length >= 16 && !off.length, buttons.length + " tool buttons, all on the screen and 44 px or more" + (off.length ? " (not: " + off.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const wordless = buttons.filter((b) => !b.textContent.trim() || !b.getAttribute("aria-label"));
    check(!wordless.length, "…each with its words" + (wordless.length ? " (not: " + wordless.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const small = buttons.filter((b) => parseFloat(getComputedStyle(b).fontSize) < 13);
    check(!small.length, "…words 13 px or bigger");
    const say = document.querySelector("#worldModelMaker .mmEditSay");
    const sr = say.getBoundingClientRect();
    check(sr.bottom <= innerHeight && sr.top >= 0 && /Nothing picked/.test(say.textContent), "what to do next, in words, on the screen: \"" + say.textContent + "\"");
    const ed = mm().editing();
    for (const id of ["all", "point", "edge", "face", "grow", "shrink", "invert", "all", "move", "turn", "size", "add", "box"]) document.querySelector('#worldModelMaker [data-edit="' + id + '"]').click();
    check(ed.selection.mode === "face" && ed.selection.items.size === 6, "pressing every picking and handle button works (all 6 faces picked at the end)");
    check(document.querySelector('#worldModelMaker [data-edit="box"]').getAttribute("aria-pressed") === "true" && document.querySelector('#worldModelMaker [data-edit="add"]').getAttribute("aria-pressed") === "true", "Add and Box show they're on");
    const nums = document.querySelector("#worldModelMaker .mmEditNumbers").getBoundingClientRect();
    check(nums.right <= innerWidth + 1 && nums.bottom <= innerHeight, "the typed numbers on the screen");
    document.querySelector('#worldModelMaker [data-edit="done"]').click();
    check(await until(() => !mm().editing() && mm().model().parts[0].s === "mesh"), "Done: the cube, a mesh part");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();

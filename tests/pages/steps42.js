// Picking several drawings on the Home page, to delete them at once
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const cards = () => [...$("drawingList").children];
const cardFor = (title) => cards().find((c) => c.textContent.includes(title));
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    const bob = addUser("bob", "bob@drawlab.invalid", "password2");
    const pic = (() => { const c = document.createElement("canvas"); c.width = 40; c.height = 30; c.getContext("2d").fillRect(5, 5, 20, 20); return c.toDataURL("image/png"); })();
    const make = (n, title, owner) => { const id = "00000000-0000-4000-8000-0000000d00" + n; FB.drawings[id] = { id, owner: owner || FB.me.id, title, thumbnail: pic, state: { image: pic, items: "[]", lineEnds: "[]" }, pictures: {}, updated_at: new Date(Date.now() - n * 60000).toISOString() }; return id; };
    make(11, "Cat"); make(12, "Dog"); make(13, "Fish"); make(14, "Tree");
    make(15, "Bob's boat", bob.id);
    // (the list also has a drawing a friend shared with sam)
    const own = Server.listDrawings;
    Server.listDrawings = async () => (await own()).concat([{ id: "00000000-0000-4000-8000-0000000d0015", owner: bob.id, title: "Bob's boat", thumbnail: pic, updated_at: new Date().toISOString() }]);
    await afterLogIn(); await wait(400);
    check(cards().length === 5, "home: 4 drawings and 1 shared");
    check($("pickDrawingsButton").offsetWidth > 0 && $("drawingPickBar").hidden, "a Select button next to the search box");
    // ----- Pick some -----
    $("pickDrawingsButton").click(); await wait(100);
    check(!$("drawingPickBar").hidden && $("pickDrawingsButton").hidden && /Tap drawings to pick them/.test($("drawingPickCount").textContent) && $("drawingPickDelete").disabled, "Select: the bar shows, Delete is off until you pick");
    check(!cardFor("Cat").querySelector(".drawingButtons") && cardFor("Cat").querySelector(".drawingPickMark"), "the cards lose their buttons and get a tick");
    check(cardFor("Bob's boat").classList.contains("notPickable") && !cardFor("Bob's boat").querySelector(".drawingPickMark"), "a drawing shared with you can't be picked");
    cardFor("Cat").click(); await wait(50);
    cardFor("Fish").querySelector("img").click(); await wait(50);
    check(cardFor("Cat").classList.contains("picked") && cardFor("Fish").getAttribute("aria-checked") === "true" && !cardFor("Dog").classList.contains("picked"), "tap to pick (the picture too)");
    check(currentScreen === "home", "(tapping doesn't open the drawing)");
    check($("drawingPickCount").textContent === "2 picked" && /Delete 2/.test($("drawingPickDelete").textContent) && !$("drawingPickDelete").disabled, "2 picked, Delete 2");
    cardFor("Fish").click(); await wait(50);
    check($("drawingPickCount").textContent === "1 picked", "tap again: unpicked");
    cardFor("Bob's boat").click(); await wait(50);
    check($("drawingPickCount").textContent === "1 picked", "(tapping the shared one does nothing)");
    // ----- Select all, none -----
    $("drawingPickAll").click(); await wait(50);
    check($("drawingPickCount").textContent === "4 picked" && $("drawingPickAll").textContent === "Select none", "Select all: your 4 (not the shared one)");
    $("drawingPickAll").click(); await wait(50);
    check($("drawingPickCount").textContent === "Tap drawings to pick them", "Select none");
    // ----- Delete asks first -----
    cardFor("Cat").click(); cardFor("Dog").click(); await wait(50);
    let asked = "";
    window.confirm = (q) => { asked = q; return false; };
    $("drawingPickDelete").click(); await wait(200);
    check(/Delete 2 drawings\?/.test(asked) && FB.drawings["00000000-0000-4000-8000-0000000d0011"], "Delete asks first; Keep them keeps them");
    check(!$("drawingPickBar").hidden && $("drawingPickCount").textContent === "2 picked", "(still picking)");
    window.confirm = () => true;
    $("drawingPickDelete").click(); await wait(600);
    check(FB.drawings["00000000-0000-4000-8000-0000000d0011"].deleted_at && FB.drawings["00000000-0000-4000-8000-0000000d0012"].deleted_at && !FB.drawings["00000000-0000-4000-8000-0000000d0013"].deleted_at, "Delete: Cat and Dog go to Recently deleted, Fish stays");
    check(cards().length === 3 && $("drawingPickBar").hidden && /Moved 2 drawings to Recently deleted/.test($("homeMessage").textContent), "the list updates, picking stops: Moved 2 drawings to Recently deleted");
    check(cardFor("Fish").querySelector(".drawingButtons"), "the cards have their buttons again");
    // ----- Recently deleted -----
    check(!$("binButton").hidden && /Recently deleted \(2\)/.test($("binButton").textContent), "a Recently deleted (2) button");
    $("binButton").click(); await wait(100);
    const rows = () => [...$("binList").querySelectorAll(".binRow")];
    check($("binDialog").open && rows().length === 2 && /Gone for good in 7 days/.test(rows()[0].textContent), "it lists them: gone for good in 7 days");
    check(Math.round($("binDialog").getBoundingClientRect().width) === 620 || innerWidth < 600, "(a medium window)");
    const rowFor = (t) => rows().find((r) => r.textContent.includes(t));
    [...rowFor("Cat").querySelectorAll("button")].find((b) => /Restore/.test(b.textContent)).click(); await wait(300);
    check(!FB.drawings["00000000-0000-4000-8000-0000000d0011"].deleted_at && cardFor("Cat") && rows().length === 1 && /Cat.*is back/.test($("binMessage").textContent), "Restore: Cat is back in your drawings");
    window.confirm = () => false;
    [...rowFor("Dog").querySelectorAll("button")].find((b) => /Delete for good/.test(b.textContent)).click(); await wait(200);
    check(FB.drawings["00000000-0000-4000-8000-0000000d0012"], "Delete for good asks first (Keep it)");
    window.confirm = () => true;
    [...rowFor("Dog").querySelectorAll("button")].find((b) => /Delete for good/.test(b.textContent)).click(); await wait(300);
    check(!FB.drawings["00000000-0000-4000-8000-0000000d0012"] && rows().length === 0 && /Nothing here/.test($("binList").textContent), "Delete for good: gone");
    $("binCloseButton").click(); await wait(50);
    check($("binButton").hidden, "an empty bin: no button");
    // One at a time (the card's Delete): to the bin too
    [...cardFor("Fish").querySelectorAll("button")].find((b) => /Delete/.test(b.textContent)).click(); await wait(100);
    check(/Recently deleted for 7 days/.test($("deleteDrawingText").textContent), "a drawing's own Delete says it goes to Recently deleted");
    $("deleteDrawingDialog").close("delete"); await wait(400);
    check(FB.drawings["00000000-0000-4000-8000-0000000d0013"].deleted_at && !cardFor("Fish") && /in Recently deleted/.test($("homeMessage").textContent), "…and it does");
    // After 7 days: gone by itself
    FB.drawings["00000000-0000-4000-8000-0000000d0013"].deleted_at = new Date(Date.now() - 8 * 864e5).toISOString();
    await refreshDrawingList(); await wait(300);
    check(!FB.drawings["00000000-0000-4000-8000-0000000d0013"], "after 7 days it's deleted for good by itself");
    // Binned ones don't count towards 20
    check(myDrawingCount === 2, "(drawings in the bin don't count: 2 of 20)");
    // ----- Cancel and Escape -----
    $("pickDrawingsButton").click(); cardFor("Cat").click(); await wait(50);
    $("drawingPickCancel").click(); await wait(50);
    check($("drawingPickBar").hidden && !FB.drawings["00000000-0000-4000-8000-0000000d0011"].deleted_at, "Cancel: nothing deleted");
    $("pickDrawingsButton").click(); await wait(50);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await wait(50);
    check($("drawingPickBar").hidden, "Escape stops picking");
    // ----- Hold a drawing down: start picking with it -----
    const img = cardFor("Tree").querySelector("img");
    const r = img.getBoundingClientRect();
    img.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + 20, clientY: r.top + 20, button: 0, pointerType: "touch", pointerId: 3 }));
    await wait(700);
    check(!$("drawingPickBar").hidden && cardFor("Tree").classList.contains("picked") && $("drawingPickCount").textContent === "1 picked", "hold a drawing down: picking starts, with it picked");
    cardFor("Tree").click(); await wait(50);
    check(cardFor("Tree").classList.contains("picked"), "(letting go doesn't unpick it straight away)");
    stopPickingDrawings();
    // ----- Only shared drawings: no Select button -----
    for (const id of Object.keys(FB.drawings)) if (FB.drawings[id].owner === FB.me.id) delete FB.drawings[id];
    await refreshDrawingList(); await wait(100);
    check($("pickDrawingsButton").hidden, "none of your own: no Select button");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();

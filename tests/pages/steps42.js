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
    check(!FB.drawings["00000000-0000-4000-8000-0000000d0011"] && !FB.drawings["00000000-0000-4000-8000-0000000d0012"] && FB.drawings["00000000-0000-4000-8000-0000000d0013"], "Delete: Cat and Dog are gone, Fish is still there");
    check(cards().length === 3 && $("drawingPickBar").hidden && /Deleted 2 drawings/.test($("homeMessage").textContent), "the list updates, picking stops: Deleted 2 drawings.");
    check(cardFor("Fish").querySelector(".drawingButtons"), "the cards have their buttons again");
    // ----- Cancel and Escape -----
    $("pickDrawingsButton").click(); cardFor("Fish").click(); await wait(50);
    $("drawingPickCancel").click(); await wait(50);
    check($("drawingPickBar").hidden && FB.drawings["00000000-0000-4000-8000-0000000d0013"], "Cancel: nothing deleted");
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

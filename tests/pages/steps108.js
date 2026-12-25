// Sunrise: the Farm's stage 6a1 (pet trips and the album), on a phone's size, from the Dashboard's farm window (no
// World): before update 63 no Trips; no pet: Trips says to choose one; the three lengths as boxes; the bag filled for you
// (plain crops and goods only), its − and + (the number read out), Go off when it's short; Go asked first, saying what's
// used up; sent: away words with their day; a postcard come while it's away (its card); home: the card, what it
// brought; the album: found postcards with your pet's picture and words, the rest "Not found yet"; every button 44 px
// inside the window.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.words) || "")), true);
    const H = 3600000;
    // (the farm's clock at 10 am: a 20-hour trip is back tomorrow, whatever hour the test runs)
    const ten = new Date();
    ten.setHours(10, 0, 0, 0);
    FB.farmShift = ten.getTime() - Date.now();
    const tia = addUser("tia", "tia@drawlab.invalid", "password1");
    tia.display_name = "Tia";
    FB.me = tia;
    await Server.farmGet();
    const f = FB.farms[tia.id];
    Object.assign(f, { level: 12 });
    f.totals.days = 5;
    f.wallet.gold = 1000000;
    Object.assign(f.items, { "veg.potato": 200, "goods.egg": 30, "veg.potato~plump": 4, "veg.grass": 40 });
    FB.worlds = [{ id: "00000000-0000-0000-0000-0000000000a8", owner: tia.id, name: "My island", theme: "meadow", settings: {}, created_at: new Date(Date.now() - 86400000).toISOString() }];
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const trips = async () => {
      place("trips").click();
      return until(() => panel() && panel().querySelector(".farmTripTabs"));
    };

    // ----- before update 63: no Trips -----
    FB.farmTripsOff = true;
    check(await open() && !place("trips"), "before update 63: no Trips place");
    await close();
    FB.farmTripsOff = false;

    // ----- no pet yet: said; on the Dashboard, where Your look is -----
    check(await open() && place("trips"), "Trips in the farm's places (update 63)");
    await trips();
    check(/Choose a cat, a dog or a bunny in Your look/.test(panel().textContent) && /Avatar button/.test(panel().textContent), "no pet yet: Trips says to choose one (on the Dashboard: where Your look is)");

    // ----- a cat: the lengths, the bag filled for you -----
    FB.worlds[0].settings = { avatar: { pet: "cat" } };
    await open();
    await trips();
    const lens = () => [...panel().querySelectorAll('input[name="farmTripLength"]')];
    check(lens().length === 3 && lens().find((r) => r.checked).value === "day" && /Once a day/.test(panel().textContent) && /Back in a couple of hours/.test(panel().textContent) && /Overnight/.test(panel().textContent), "the three lengths as boxes (once a day chosen)");
    const line = (item) => panel().querySelector('.farmTripItem[data-item="' + item + '"]');
    const bag = FAKE_FARM.rowsNow().tripBags.find((b) => b.level === 12 && b.length === "day");
    check(await until(() => line("veg.potato") || line("goods.egg")) && !line("veg.potato~plump") && !line("veg.grass") && /Snacks worth [\d,]+ farm gold for this bag/.test(panel().textContent), "the bag filled for you: plain crops and goods only (no lucky fruit, no grass) (" + [...panel().querySelectorAll(".farmTripItem")].map((x) => x.dataset.item).join(", ") + ")");
    const first = panel().querySelector(".farmTripItem");
    const item = first.dataset.item;
    const n0 = Number(first.querySelector(".farmTripCount").textContent);
    first.querySelector(".farmTripLess").click();
    check(await until(() => line(item) ? Number(line(item).querySelector(".farmTripCount").textContent) === n0 - 1 : n0 === 1) && panel().querySelector(".farmTripGo").disabled && /Pack a little more/.test(panel().textContent), "− takes one off (read out): short of its worth, Go waits and says so");
    (line(item) || panel()).querySelector(".farmTripMore") && line(item).querySelector(".farmTripMore").click();
    check(await until(() => !panel().querySelector(".farmTripGo").disabled), "+ puts it back: Go ready");
    // (the phone: every button 44 px, inside the window)
    const box = farmWin().getBoundingClientRect();
    const btns = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent);
    check(innerWidth < 600 && btns.length > 3 && btns.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5 && r.left >= box.left - 1 && r.right <= box.right + 1; }), "a phone (" + innerWidth + " px): every Trips button 44 px, inside the window");

    // ----- Go: asked first; sent; away words with their day -----
    const before = Object.assign({}, f.items);
    panel().querySelector(".farmTripGo").click();
    check(await until(() => f.trip && !f.trip.home) && /^Send your cat off\? \| It takes .+ \(used up\), and it's away about a day\.$/.test(asked[asked.length - 1] || "") && Object.keys(before).some((k) => (f.items[k] || 0) < before[k]), "Go: asked first, saying what's used up; sent, its snacks taken (" + (asked[asked.length - 1] || "") + ")");
    const where = (FAKE_FARM.rowsNow().places.find((p) => p.id === f.trip.place) || {}).name;
    check(await until(() => new RegExp("Your cat's off to " + where).test(said())) && /Away on a trip to .+: back tomorrow about \d/.test(panel().textContent) && !panel().querySelector(".farmTripGo"), "sent: \"Your cat's off to " + where + "!\"; away, its words with their day (" + (panel().querySelector(".farmTripAway") || {}).textContent + ")");

    // ----- halfway: a postcard come while it's away -----
    FB.farmShift = (FB.farmShift || 0) + 10.5 * H;
    await open();
    const tc = () => farmWin().querySelector(".farmTripCard");
    check(await until(() => tc() && /A postcard came from your pet's trip/.test(tc().textContent)) && f.trip.cards.filter((c) => c.found).length === 1, "halfway: a postcard came while it's away (its card)");
    tc().querySelector(".farmGiftClose:last-child").click();

    // ----- home: the card, what it brought; the album -----
    FB.farmShift += 10 * H;
    await open();
    check(await until(() => tc() && new RegExp("Your cat's back from " + where + "! It brought 2 postcards\\.").test(tc().textContent)) && f.trip.home, "home: the card (\"Your cat's back from " + where + "! It brought 2 postcards.\")");
    [...tc().querySelectorAll("button")].find((b) => /See the album/.test(b.textContent)).click();
    const tiles = () => [...panel().querySelectorAll(".farmAlbumTile:not(.farmShelfTile)")]; // (the postcards' tiles; stage 6b1's shelf apart)
    const openPlaces = FAKE_FARM.rowsNow().places.filter((p) => p.level <= 12);
    const shutPlaces = FAKE_FARM.rowsNow().places.filter((p) => p.level > 12);
    check(openPlaces.length === 2 && shutPlaces.length === 6 && await until(() => tiles().length === openPlaces.length * 6) && [...panel().querySelectorAll(".farmAlbumPlace.locked")].length === shutPlaces.length && shutPlaces.every((p) => new RegExp(p.name + ": opens at level " + p.level).test(panel().textContent)), "the album: the open places' six postcards each (" + openPlaces.length * 6 + "); a place above your level one line, \"opens at level …\" (" + shutPlaces.length + ")");
    const got = tiles().filter((t) => !t.classList.contains("blank"));
    const img = got[0] && got[0].querySelector("img");
    check(got.length === 2 && img && /postcards\/[a-z_]+_\d_cat\.webp\?v=/.test(img.getAttribute("src")) && /, postcard \d: .+ \(your cat\)$/.test(img.alt) && tiles().filter((t) => t.classList.contains("blank")).every((t) => /not found yet/.test(t.getAttribute("aria-label")) && /Not found yet/.test(t.textContent)), "found: their picture with your cat and its words; the rest \"Not found yet\" (" + (img ? img.alt : "none") + ")");
    check(await until(() => img.complete && img.naturalWidth === 360), "the postcard's picture loads (360 × 240)");

    // ----- stage 6b1 (update 65): the shelf; a souvenir once a place's postcards are all found -----
    const shelfTiles = () => [...panel().querySelectorAll(".farmShelfTile")];
    check(await until(() => shelfTiles().length === openPlaces.length * 4) && shelfTiles().every((t) => t.classList.contains("blank") && /Not found yet: your cat will bring it home one day/.test(t.textContent)), "the shelf: each open place's three keepsakes and its decoration, none found yet (said kindly)");
    for (const c of FAKE_FARM.rowsNow().postcards.filter((q) => openPlaces.some((p) => p.id === q.place))) f.postcards[c.id] = f.postcards[c.id] || { card: c.id, n: 1, pet: "cat", first_at: new Date().toISOString() };
    await open();
    await trips();
    check(await until(() => panel().querySelector(".farmTripGo") && !panel().querySelector(".farmTripGo").disabled), "every postcard of the open places found: the bag packed again");
    panel().querySelector(".farmTripGo").click();
    check(await until(() => f.trip && !f.trip.home && f.trip.place === "pebble_bay" && f.trip.cards[0].souvenir === "sea_glass") && !JSON.stringify(FAKE_FARM.json(f).trip).includes("sea_glass"), "sent: to Pebble Bay (finished first), its first souvenir rolled at once and hidden (" + JSON.stringify(f.trip && f.trip.cards) + ")");
    FB.farmShift += 20.5 * H;
    await open();
    check(await until(() => tc() && /Your cat's back from Pebble Bay! It brought a jar of sea glass and (a postcard|a packet of sea kale seeds)\./.test(tc().textContent) && tc().querySelector("img.farmTripCardPic")), "home: the card says it brought a jar of sea glass, with its picture (" + (tc() ? tc().textContent : "no card") + ")");
    [...tc().querySelectorAll("button")].find((b) => /See the album/.test(b.textContent)).click();
    const glassTile = () => panel().querySelector('.farmShelfTile[data-souvenir="sea_glass"]');
    check(await until(() => glassTile() && !glassTile().classList.contains("blank") && /Jar of sea glass/.test(glassTile().textContent) && /Smooth bits of glass/.test(glassTile().textContent) && glassTile().querySelector("img.farmSouvenir")) && shelfTiles().filter((t) => !t.classList.contains("blank")).length === 1, "the album's shelf: the jar of sea glass found, its picture, name and line; the rest still blank");
    const sImg = glassTile().querySelector("img.farmSouvenir");
    check(await until(() => sImg.complete && sImg.naturalWidth === 240) && /souvenirs\/sea_glass\.webp\?v=/.test(sImg.getAttribute("src")) && /Jar of sea glass, from Pebble Bay \(your cat brought it\)/.test(sImg.alt), "its picture loads (240 × 240), its words read out");
    // (a shelf read that fails: said, with Try again; never every souvenir shown as not found)
    FB.farmShelfFail = true;
    await open();
    await trips();
    panel().querySelector('.farmTripTab[data-tab="album"]').click();
    check(await until(() => /The souvenirs couldn't be read\./.test(panel().textContent) && tiles().length === openPlaces.length * 6) && !shelfTiles().length, "a shelf read that fails: said, the postcards still there, no souvenir shown as not found");
    FB.farmShelfFail = false;
    panel().querySelector(".farmShelfAgain").click();
    check(await until(() => shelfTiles().length === openPlaces.length * 4 && glassTile() && !glassTile().classList.contains("blank")), "Try again: the shelf back, the sea glass found");
    const box2 = farmWin().getBoundingClientRect();
    check(shelfTiles().every((t) => { const r = t.getBoundingClientRect(); return r.left >= box2.left - 1 && r.right <= box2.right + 1; }), "the shelf fits a phone's width");
    // ----- stage 6b2 (update 66): nothing new due: the trip's plain finds bring seed packets (the place with fewest first) -----
    f.totals.trip_quiet = 1000000; // (no souvenir due for a long while)
    f.totals.trip_plain = 0;
    const kale0 = f.items["seed.veg.sea_kale"] || 0;
    const cloud0 = f.items["seed.fruit.cloudberry"] || 0;
    await open();
    await trips();
    check(await until(() => panel().querySelector(".farmTripGo") && !panel().querySelector(".farmTripGo").disabled), "the bag packed for the next trip");
    panel().querySelector(".farmTripGo").click();
    check(await until(() => f.trip && !f.trip.home && f.trip.cards.length === 2 && f.trip.cards.every((c) => c.seeds)), "sent: its two finds seed packets (" + JSON.stringify(f.trip && f.trip.cards) + ")");
    FB.farmShift += 20.5 * H;
    await open();
    check(await until(() => tc() && /It brought a packet of (sea kale seeds and a packet of cloudberry|cloudberry seeds and a packet of sea kale) seeds\./.test(tc().textContent)) && f.items["seed.veg.sea_kale"] === kale0 + 1 && f.items["seed.fruit.cloudberry"] === cloud0 + 1, "home: a packet of sea kale seeds and one of cloudberry seeds (the place you've had fewest of first), held as seeds (" + (tc() ? tc().textContent : "no card") + ")");
    [...tc().querySelectorAll("button")].find((b) => /Close/.test(b.textContent)).click();
    // (before update 66: those finds spares, as before)
    FB.farmTravelOff = true;
    f.totals.trip_plain = 0;
    await open();
    await trips();
    await until(() => panel().querySelector(".farmTripGo") && !panel().querySelector(".farmTripGo").disabled);
    panel().querySelector(".farmTripGo").click();
    check(await until(() => f.trip && !f.trip.home && f.trip.cards.length === 2 && f.trip.cards.every((c) => c.card && !c.seeds)), "before update 66: the same finds spare postcards, as before");
    FB.farmShift += 20.5 * H;
    await open();
    await until(() => f.trip.home);
    FB.farmTravelOff = false;
    // (a server before update 65: the album as before, no shelf)
    FB.farmShelfOff = true;
    await open();
    await trips();
    panel().querySelector('.farmTripTab[data-tab="album"]').click();
    check(await until(() => tiles().length === openPlaces.length * 6) && !shelfTiles().length, "before update 65: the album as before, no shelf");
    FB.farmShelfOff = false;
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

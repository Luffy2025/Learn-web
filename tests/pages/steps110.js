// Sunrise: the Farm's stage 6c1 (swapping spare postcards with real friends), on a phone's size, from the Dashboard's
// farm window: before update 67 no Swaps tab; Sam's Swaps: his real friend Mia with her spares; one of hers ("new for
// you") and one of his chosen, Offer asked first; his offer waiting (Take back); Mia (the pretend server) says yes: Sam
// reads "Mia swapped", his album's peek at Starry Dunes (above his level) with "from Mia"; Mia offers him one: the Trips
// place's dot, opening at Swaps, View, both cards, Swap; a No and "kept their cards"; Take back; offers from Mia turned
// off (asked first) and on again; every button 44 px inside the window.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.words) || "")), true);
    const mk = async (name) => {
      const u = addUser(name, name + "@drawlab.invalid", "password1");
      u.display_name = name[0].toUpperCase() + name.slice(1);
      FB.me = u;
      await Server.farmGet();
      return u;
    };
    const mia = await mk("mia");
    const sam = await mk("sam");
    FB.friendships.push({ requester: sam.id, addressee: mia.id, status: "accepted" });
    const at = new Date().toISOString();
    const own = (u, card, n) => (FB.farms[u.id].postcards = FB.farms[u.id].postcards || {}, (FB.farms[u.id].postcards[card] = { card, n, pet: u === sam ? "cat" : "dog", first_at: at }));
    for (const [u, level] of [[sam, 30], [mia, 50]]) Object.assign(FB.farms[u.id], { level }), (FB.farms[u.id].totals.days = 5);
    own(sam, "snowcap.3", 2);
    own(sam, "pebble_bay.1", 3);
    own(sam, "pebble_bay.4", 2);
    own(mia, "starry_dunes.5", 2);
    own(mia, "snowcap.3", 1);
    own(mia, "coral_cove.1", 2);
    own(mia, "coral_cove.2", 2);
    FB.worlds = [{ id: "00000000-0000-0000-0000-0000000000b1", owner: sam.id, name: "My island", theme: "meadow", settings: { avatar: { pet: "cat" } }, created_at: new Date(Date.now() - 86400000).toISOString() }];
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const tab = (k) => panel() && panel().querySelector('.farmTripTab[data-tab="' + k + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const swaps = async () => {
      place("trips").click();
      await until(() => tab("swaps"));
      if (tab("swaps").getAttribute("aria-pressed") !== "true") tab("swaps").click();
      return until(() => panel() && /Swap with a friend/.test(panel().textContent));
    };
    // (Mia's side, by the pretend server: as Mia, then back to Sam)
    const asMia = async (fn) => {
      FB.me = mia;
      try { return await fn(); } finally { FB.me = sam; }
    };

    // ----- before update 67: no Swaps tab -----
    FB.farmSwapsOff = true;
    await open();
    place("trips").click();
    check(await until(() => tab("album")) && !tab("swaps"), "before update 67: Trips as before, no Swaps tab");
    FB.farmSwapsOff = false;

    // ----- Sam's Swaps: Mia with her spares; one of each chosen; Offer asked first -----
    await open();
    check(await swaps(), "the Swaps tab (update 67) (" + (panel() ? panel().textContent.slice(0, 300) : "no panel") + " | " + (farmWin() ? farmWin().querySelector(".farmSaid").textContent : "") + ")");
    const friendRow = () => panel().querySelector('.farmSwapItem[data-friend="' + mia.id + '"]');
    check(/No offers waiting/.test(panel().textContent) && friendRow() && /Mia: 3 spares \(3 new for you\)/.test(friendRow().textContent), "no offers yet; his real friend Mia: her 3 spares, all new for him (" + (friendRow() ? friendRow().textContent : "none") + ")");
    friendRow().querySelector(".farmSwapFriend").click();
    const pick = (side, cardId) => friendRow() && friendRow().querySelector('.farmSwapPick[data-n="' + side + ":" + cardId + '"]');
    check(await until(() => pick("take", "starry_dunes.5")), "Mia's spares shown");
    check(/new for you/.test(pick("take", "starry_dunes.5").textContent) && /Mia has this one already/.test(pick("give", "snowcap.3").textContent) && /new for Mia/.test(pick("give", "pebble_bay.1").textContent) && !friendRow().querySelector(".farmSwapPick[data-n='take:snowcap.3']"), "her spares only (Starry Dunes 5 new for you); his marked: Mia has Snowcap Village 3 already, Pebble Bay 1 new for Mia");
    check(friendRow().querySelector(".farmSwapOffer").disabled && /Choose one of each\./.test(friendRow().textContent), "Offer waits till one of each is chosen, and says so");
    pick("take", "starry_dunes.5").click();
    await until(() => pick("take", "starry_dunes.5").getAttribute("aria-pressed") === "true");
    pick("give", "snowcap.3").click();
    await until(() => !friendRow().querySelector(".farmSwapOffer").disabled);
    check(pick("give", "snowcap.3").getAttribute("aria-pressed") === "true" && document.activeElement === pick("give", "snowcap.3"), "chosen: pressed, focus kept on it (" + (document.activeElement ? document.activeElement.tagName + "." + document.activeElement.className + " " + (document.activeElement.dataset.n || "") : "none") + ")");
    friendRow().querySelector(".farmSwapOffer").click();
    check(await until(() => /Offered to Mia: Snowcap Village 3 for Starry Dunes 5/.test(said())) && asked.some((q) => /^Offer your Snowcap Village 3 for Mia's Starry Dunes 5\? \| Mia can say yes or no\. It lasts 3 days/.test(q)), "Offer asked first (\"Offer your Snowcap Village 3 for Mia's Starry Dunes 5?\"), then said (" + said() + ")");
    const mineRow = () => [...panel().querySelectorAll(".farmSwapItem")].find((li) => /You offered Mia/.test(li.textContent));
    check(await until(() => mineRow() && mineRow().querySelector(".farmSwapBack")), "his offer waiting: \"You offered Mia …\", Take back");
    check(FB.farms[sam.id].postcards["snowcap.3"].n === 2, "nothing taken while it waits");

    // ----- Mia says yes: Sam reads it; his album's peek at Starry Dunes, "from Mia" -----
    const id1 = FB.farmSwaps[0].id;
    const y = await asMia(() => Server.farmSwapAnswer(id1, true, null));
    check(y && y.swap && y.swap.state === "swapped", "Mia says yes (the pretend server)");
    await open();
    await swaps();
    check(await until(() => /Mia swapped: Starry Dunes 5 is yours\./.test(panel().textContent)), "Sam's Swaps: \"Mia swapped: Starry Dunes 5 is yours.\"");
    tab("album").click();
    const peek = () => panel().querySelector('.farmAlbumPlace.locked[data-place="starry_dunes"]');
    check(await until(() => peek() && peek().querySelector('.farmAlbumTile[data-card="starry_dunes.5"]')), "the album: Starry Dunes above his level, its swapped postcard shown (a peek)");
    check(/Starry Dunes: opens at level 50\./.test(peek().textContent) && /1 of 6 found, from friends\./.test(peek().textContent) && /from Mia/.test(peek().querySelector('[data-card="starry_dunes.5"]').textContent) && /Mia's|from Mia/.test(peek().querySelector("img").alt) && /starry_dunes_5_dog/.test(peek().querySelector("img").src), "…\"opens at level 50\", \"from Mia\", her dog's picture");

    // ----- Mia offers him one: the Trips dot, opening at Swaps, View, Swap -----
    const o2 = await asMia(() => Server.farmSwapOffer(sam.id, "coral_cove.1", "pebble_bay.1", null));
    check(o2 && o2.offered, "Mia offers Coral Cove 1 for his Pebble Bay 1 (the pretend server)");
    await open();
    check(await until(() => place("trips").querySelector(".farmDot") && place("trips").getAttribute("aria-label") === "Trips: 1 swap offer"), "the Trips place's dot: 1 swap offer");
    place("trips").click();
    check(await until(() => tab("swaps") && tab("swaps").getAttribute("aria-pressed") === "true" && /Mia offers Coral Cove 1 for your Pebble Bay 1\./.test(panel().textContent)), "the dot opens Trips at Swaps: \"Mia offers Coral Cove 1 for your Pebble Bay 1.\"");
    const offerRow = () => panel().querySelector('.farmSwapItem[data-item="swap:' + o2.offered + '"]');
    offerRow().querySelector(".farmSwapView").click();
    check(await until(() => offerRow().querySelectorAll(".farmSwapCard").length === 2) && /You get: Coral Cove 1/.test(offerRow().textContent) && /new for you/.test(offerRow().textContent) && /You give: Pebble Bay 1/.test(offerRow().textContent) && document.activeElement === offerRow().querySelector(".farmSwapYes"), "View: both cards (Coral Cove 1 new for you), focus on Swap (" + (document.activeElement ? document.activeElement.tagName + "." + document.activeElement.className : "none") + ")");
    offerRow().querySelector(".farmSwapYes").click();
    check(await until(() => /You swapped with Mia: Coral Cove 1 is yours\./.test(said())) && FB.farms[sam.id].postcards["coral_cove.1"] && FB.farms[sam.id].postcards["pebble_bay.1"].n === 2, "Swap: \"You swapped with Mia: Coral Cove 1 is yours.\" One copy each way");
    check(await until(() => !place("trips").querySelector(".farmDot")), "the dot gone");
    check(await until(() => document.activeElement === offerRow() && /You swapped with Mia/.test(offerRow().textContent)), "after Swap (its button gone once the offers are read again): focus on its row, its words saying what happened (" + (document.activeElement ? document.activeElement.tagName + "." + document.activeElement.className : "none") + ")");

    // ----- a No: Mia's offer refused, kept; his offer said no to: "Mia kept their cards this time." -----
    const o3 = await asMia(() => Server.farmSwapOffer(sam.id, "coral_cove.2", "pebble_bay.4", null));
    await open();
    await swaps();
    const row3 = () => panel().querySelector('.farmSwapItem[data-item="swap:' + o3.offered + '"]');
    await until(() => row3());
    row3().querySelector(".farmSwapView").click();
    await until(() => row3().querySelector(".farmSwapNo"));
    row3().querySelector(".farmSwapNo").click();
    check(await until(() => /You kept your Pebble Bay 4\./.test(said())) && FB.farms[sam.id].postcards["pebble_bay.4"].n === 2, "No: \"You kept your Pebble Bay 4.\" Nothing moves");
    const o4 = await Server.farmSwapOffer(mia.id, "pebble_bay.4", "coral_cove.2", null);
    await asMia(() => Server.farmSwapAnswer(o4.offered, false, null));
    await open();
    await swaps();
    check(await until(() => /Mia kept their cards this time\./.test(panel().textContent)), "his offer said no to: \"Mia kept their cards this time.\"");

    // ----- Take back -----
    const o5 = await Server.farmSwapOffer(mia.id, "pebble_bay.1", "coral_cove.2", null);
    await open();
    await swaps();
    const row5 = () => panel().querySelector('.farmSwapItem[data-item="swap:' + o5.offered + '"]');
    await until(() => row5() && row5().querySelector(".farmSwapBack"));
    row5().querySelector(".farmSwapBack").click();
    check(await until(() => /Your offer to Mia is taken back\./.test(said()) && !row5()) && !FB.farmSwaps.some((s) => s.id === o5.offered), "Take back: said; gone");
    check(await until(() => document.activeElement && document.activeElement.id === "farmSwapsMine"), "…focus on \"Your offers\" (its row gone) (" + (document.activeElement ? document.activeElement.tagName + "#" + document.activeElement.id : "none") + ")");

    // ----- offers from Mia turned off (asked first), then on again -----
    const o6 = await asMia(() => Server.farmSwapOffer(sam.id, "coral_cove.2", "pebble_bay.1", null));
    await open();
    await swaps();
    const row6 = () => panel().querySelector('.farmSwapItem[data-item="swap:' + o6.offered + '"]');
    await until(() => row6());
    row6().querySelector(".farmSwapView").click();
    await until(() => row6().querySelector(".farmSwapOff"));
    row6().querySelector(".farmSwapOff").click();
    check(await until(() => /Swap offers from Mia are off\./.test(said())) && asked.some((q) => /^Turn off swap offers from Mia\? \| .*They aren't told\./.test(q)), "Turn off offers from Mia: asked first, then said");
    check(await until(() => friendRow() && /Swap offers from Mia are off\./.test(friendRow().textContent) && friendRow().querySelector(".farmSwapOn")) && /lapsed/.test(FB.farmSwaps.find((s) => s.id === o6.offered).state), "Mia stays on his list, marked off, with Turn on; her offer waiting lapsed");
    // (the phone: every button 44 px, inside the window)
    const box = farmWin().getBoundingClientRect();
    const btns = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent);
    check(innerWidth < 600 && btns.length > 3 && btns.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.width >= 43.5 && r.left >= box.left - 1 && r.right <= box.right + 1; }), "a phone (" + innerWidth + " px): every Swaps button 44 px, inside the window");
    friendRow().querySelector(".farmSwapOn").click();
    check(await until(() => /Swap offers from Mia are on again\./.test(said())) && !(FB.farmSwapBlocks || []).length, "Turn on: on again");
    // ----- stage F1 (update 69): a spare sold from the album, asked first, never the last copy -----
    own(sam, "windmill_hill.4", 2);
    FB.farms[sam.id].level = 30;
    await open();
    place("trips").click();
    await until(() => tab("album"));
    tab("album").click();
    const tileWH = () => panel().querySelector('.farmAlbumTile[data-card="windmill_hill.4"]');
    check(await until(() => tileWH() && tileWH().querySelector(".farmSpareSell")), "the album: a spare has Sell");
    const goldS = FB.farms[sam.id].wallet.gold;
    asked.length = 0;
    tileWH().querySelector(".farmSpareSell").click();
    check(await until(() => FB.farms[sam.id].postcards["windmill_hill.4"].n === 1 && FB.farms[sam.id].wallet.gold > goldS) && asked.some((q) => /^Sell your spare Windmill Hill 4 for [\d,]+ farm gold\? \| You keep one\./.test(q)) && await until(() => /Sold a spare Windmill Hill 4/.test(said())), "sold, asked first (\"You keep one.\")");
    check(await until(() => tileWH() && !tileWH().querySelector(".farmSpareSell")), "the last copy: no Sell");
    // (a spare in a live offer: kept, and said so (not only on hover))
    own(sam, "windmill_hill.5", 2);
    FB.farmSwaps = (FB.farmSwaps || []).filter((s) => !(s.from === sam.id && s.state === "open"));
    FB.farmSwaps.push({ id: 9901, from: sam.id, to: mia.id, give: "windmill_hill.5", take: "starry_dunes.5", made: Date.now() + (FB.farmShift || 0), state: "open" });
    await open();
    place("trips").click();
    await until(() => tab("album"));
    tab("album").click();
    const tileW5 = () => panel().querySelector('.farmAlbumTile[data-card="windmill_hill.5"]');
    check(await until(() => tileW5() && tileW5().querySelector(".farmSpareSell")) && tileW5().querySelector(".farmSpareSell").disabled && /Your spares are in your offers\./.test(tileW5().textContent) && /^Sell a spare Windmill Hill 5 for [\d,]+ farm gold$/.test(tileW5().querySelector(".farmSpareSell").getAttribute("aria-label")), "a spare in a live offer: Sell can't be pressed, and it says why; its label names the card and the price");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

// Sunrise: the Farm's stage 6c2 (trips together with a friend's pet), on a phone's size, from the Dashboard's farm window:
// before update 71 nothing new; Mia's dog invites Sam's cat (the pretend server): Sam's Trips lists it, Not this time
// hides it; Kim's bunny invites him: Join (asked first: free, the gold said), away "with Kim's bunny", home: the card's
// "And a postcard of you both!" and the album's seventh tile (Who with); Sam's own trip inviting Mia (Go's question says
// so, the answer that it went); every button 44 px inside the window.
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
    const mk = async (name, pet) => {
      const u = addUser(name, name + "@drawlab.invalid", "password1");
      u.display_name = name[0].toUpperCase() + name.slice(1);
      FB.me = u;
      await Server.farmGet();
      FB.worlds = (FB.worlds || []).concat([{ id: "00000000-0000-0000-0000-0000000001" + String((FB.worlds || []).length).padStart(2, "0"), owner: u.id, name: "My island", theme: "meadow", settings: { avatar: { pet } }, created_at: new Date(Date.now() - 86400000).toISOString() }]);
      return u;
    };
    const mia = await mk("mia", "dog");
    const kim = await mk("kim", "bunny");
    const sam = await mk("sam", "cat");
    for (const u of [mia, kim]) FB.friendships.push({ requester: sam.id, addressee: u.id, status: "accepted" });
    for (const u of [sam, mia, kim]) Object.assign(FB.farms[u.id], { level: 30 }), (FB.farms[u.id].totals.days = 5), (FB.farms[u.id].items["fruit.travel_berry"] = 30);
    FB.farmTripPlace = "pebble_bay";
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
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
    const trips = async (k) => {
      place("trips").click();
      await until(() => tab(k || "trip"));
      if (tab(k || "trip").getAttribute("aria-pressed") !== "true") tab(k || "trip").click();
      return until(() => panel() && panel().childElementCount > 1);
    };
    const as = async (u, fn) => {
      FB.me = u;
      try { return await fn(); } finally { FB.me = sam; }
    };
    const invite = (inviter) => panel().querySelector('.farmTripInvite[data-item="invite:' + inviter.id + '"]');
    const small = () => [...farmWin().querySelectorAll("button")].filter((b) => b.offsetParent && b.closest(".farmTripInvite, .farmTripFriends, .farmTogetherTile") && b.getBoundingClientRect().height < 43.5);

    // ----- before update 71: nothing new -----
    FB.farmTogetherOff = true;
    await as(mia, () => Server.farmTripGo("night", null, null));
    await open();
    await trips();
    check(await until(() => /is home/.test(panel().textContent)) && !panel().querySelector(".farmTripInvites") && !panel().querySelector(".farmTripFriends"), "before update 71: Trips as before, no invites, no Invite a friend's pet");
    FB.farmTogetherOff = false;
    FB.farms[mia.id].trip.back = FAKE_FARM.now() - 1000;
    await as(mia, () => Server.farmTripHome(null));

    // ----- Mia invites; Not this time hides it -----
    const m1 = await as(mia, () => Server.farmTripGo("night", sam.id, null));
    check(m1.invite && m1.invite.state === "sent", "Mia's dog goes overnight, inviting Sam (the pretend server)");
    await open();
    await trips();
    check(await until(() => invite(mia)) && /Mia's dog invites your cat on a trip to Pebble Bay: join by .+, back (tomorrow )?about .+\./.test(invite(mia).textContent), "Sam's Trips: \"Mia's dog invites your cat on a trip to Pebble Bay: join by …, back about …\"");
    check(!small().length, "the invite's buttons at least 44 px (" + small().map((b) => b.textContent).join(", ") + ")");
    invite(mia).querySelector(".farmTripDecline").click();
    check(await until(() => !invite(mia)) && (FB.farmTripInvites || []).some((i) => i.inviter === mia.id && i.declined), "Not this time: hidden (nothing said to Mia)");

    // ----- Kim invites; Join, asked first: free, the gold said; away together -----
    await as(kim, () => Server.farmTripGo("day", sam.id, null));
    await open();
    await trips();
    check(await until(() => invite(kim)), "Kim's bunny's invite");
    asked.length = 0;
    const berries0 = FB.farms[sam.id].items["fruit.travel_berry"];
    invite(kim).querySelector(".farmTripJoin").click();
    check(await until(() => FB.farms[sam.id].trip && FB.farms[sam.id].trip.with_pet === "bunny") && /^Join Kim's trip to Pebble Bay\? \| Free: your cat comes home with Kim's bunny .*about .+, with about [\d,]+ farm gold and a small chance of a rare seed\.$/.test(asked[0] || "") && FB.farms[sam.id].items["fruit.travel_berry"] === berries0, "Join asked first (free: the gold and the chance said); no berries taken (" + asked[0] + ")");
    check(await until(() => /Your cat's off to Pebble Bay with Kim's bunny!/.test(said())) && FB.farms[kim.id].trip.with_pet === "cat", "joined: said; Kim's trip with Sam's cat");
    await open();
    await trips();
    check(await until(() => /Your cat's at Pebble Bay with Kim's bunny\./.test(panel().textContent)), "away: \"Your cat's at Pebble Bay with Kim's bunny.\"");

    // ----- home: the postcard of both; the album's seventh tile -----
    FB.farmShift = (FB.farmShift || 0) + 21 * H;
    await open();
    check(await until(() => farmWin().querySelector(".farmTripCard") && /And a postcard of you both!/.test(farmWin().querySelector(".farmTripCard").textContent) && farmWin().querySelector(".farmTripCardTogether"), 12000), "home: the card's \"And a postcard of you both!\" with its picture");
    await trips("album");
    const tile = () => panel().querySelector('.farmTogetherTile[data-item="together:pebble_bay"]');
    check(await until(() => tile() && /Your cat and Kim's bunny at Pebble Bay/.test(tile().textContent)) && /together\/pebble_bay_bunny_cat\.webp/.test(tile().querySelector("img").getAttribute("src") || ""), "the album's seventh tile: \"Your cat and Kim's bunny at Pebble Bay\", its picture");
    const sec = panel().querySelector('.farmAlbumPlace[data-place="pebble_bay"]');
    const nFound = Object.keys(FB.farms[sam.id].postcards || {}).filter((k) => k.startsWith("pebble_bay.")).length;
    check(new RegExp(nFound === 6 ? "All 6 found" : nFound + " of 6 found").test(sec.textContent) && sec.querySelector(".farmAlbumTiles").querySelectorAll(".farmAlbumTile:not(.farmTogetherTile)").length === 6, "the seventh tile never counted toward the place's six (" + nFound + " found)");
    tile().querySelector(".farmTogetherWho").click();
    check(await until(() => /Been to Pebble Bay with Kim\./.test(said())), "Who with: \"Been to Pebble Bay with Kim.\"");
    const blank = panel().querySelector('.farmTogetherTile.blank');
    check(blank && /Travel with a friend's pet to find it/.test(blank.textContent), "another place's: \"Travel with a friend's pet to find it\"");
    check(!small().length, "the tile's button at least 44 px");

    // ----- Sam invites Mia: chosen at Go, said in its question, the invite went -----
    FB.farms[mia.id].trip.back = FAKE_FARM.now() - 1000;
    await as(mia, () => Server.farmTripHome(null));
    await open();
    await trips();
    const friendBox = () => panel().querySelector(".farmTripFriends");
    check(await until(() => friendBox() && friendBox().querySelector('input[value=""]').checked && friendBox().querySelector('input[value="' + mia.id + '"]')), "Invite a friend's pet: \"No one this time\" chosen at first, Mia listed (her pet's home)");
    friendBox().querySelector('input[value="' + mia.id + '"]').click();
    await until(() => friendBox() && friendBox().querySelector('input[value="' + mia.id + '"]').checked);
    asked.length = 0;
    panel().querySelector(".farmTripGo").click();
    check(await until(() => FB.farms[sam.id].trip && !FB.farms[sam.id].trip.home) && /Mia's pet can join if the place your pet goes to is open to them\./.test(asked[0] || "") && await until(() => /You invited Mia's pet/.test(said())) && (FB.farmTripInvites || []).some((i) => i.inviter === sam.id && i.invitee === mia.id), "Go with Mia chosen: asked (\"Mia's pet can join if …\"), the invite went (" + said() + ")");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

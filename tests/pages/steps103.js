// Sunrise World: the Farm's stage 5c1 (friends on the ranch: brushing and feeding), on a phone's size: before update 57
// nothing new (a friend's Ranch: Pet only); on a real friend's Ranch view: Brush on each grown paddock animal (said, its
// share; once today; one waiting), Feed 5 and Feed all with your grass (all asked first, your own trough's time; a
// thank-you egg); the buttons 44 px inside the window; your own cards ("Brushed by Alex…", the goods made after it); your
// log (Alex's brushes on one line, the grass put in) with Thank you; "How luck works" with the brushed odds; a giant from a
// good made after a brush.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70 (steps96 and steps104 check after it))
    const asked = [];
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), true);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (Alex: a real friend with a ranch of their own)
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const view = () => farmWin().querySelector(".farmRanch");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const ranchTab = () => farmWin().querySelector('.farmBedTab[data-view="ranch"]');
    const card = (id) => view().querySelector('[data-rcard="' + id + '"]');
    const sec = () => Math.floor(FAKE_FARM.now() / 1000);
    const U = 60000;
    // (yours: level 40, the paddock, three chickens)
    check(await open(), "the farm opens");
    const me = FB.farms[sam.id];
    me.level = 40;
    me.wallet.gold = 50000000;
    me.totals.days = 5;
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 3; i++) await Server.farmBuyAnimal("chicken", null);
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: 0 });
    Object.assign(me.ranch, { trough: 20 * U, settled_at: sec(), trough_out: null });
    // (Alex's: two grown chickens, a grown duck, a young pig, all in the paddock)
    const af = FB.farms[alex.id];
    af.level = 40;
    af.totals.days = 5;
    af.ranch = { paddock: FAKE_FARM.now(), room: 3, trough: 10 * U, settled_at: sec(), trough_out: null, animals: [
      { id: 1, kind: "chicken", name: "Clover", favourite: true, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 },
      { id: 2, kind: "duck", name: "Daisy", favourite: false, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0, brushed_by: "someone-else" },
      { id: 3, kind: "pig", name: "Hazel", favourite: false, grown_at: sec() + 86400, place: "paddock", progress: 0, goods: 0 },
      { id: 4, kind: "chicken", name: "Maple", favourite: false, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 },
    ] };
    const visitAlex = async () => {
      await open();
      place("friends").click();
      const row = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
      await until(() => row());
      row().querySelector(".farmVisit").click();
      await until(() => /Alex's farm/.test(farmWin().querySelector(".farmTitle").textContent) && ranchTab());
      ranchTab().click();
      return until(() => view() && !view().hidden && card(1));
    };

    // ----- before update 57: a friend's Ranch, Pet only -----
    FB.farmBrushOff = true;
    check(await visitAlex(), "Alex's Ranch (before update 57)");
    check(!view().querySelector(".farmBrush, .farmFeedFriend") && card(1).querySelector(".farmPet"), "before update 57: Pet only, no Brush or Feed");
    FB.farmBrushOff = false;

    // ----- Brush on a real friend's grown animals -----
    check(await visitAlex(), "Alex's Ranch");
    const brush = (id) => card(id) && card(id).querySelector(".farmBrush");
    check(await until(() => brush(1) && !brush(1).disabled) && !brush(3) && brush(2) && brush(2).disabled && /Brushed already: its next duck egg has the better chance\./.test(card(2).textContent), "Brush on each grown animal; none on the young pig; Daisy brushed already, said");
    check(!/Brushed by/.test(view().textContent), "a visitor never told who brushed (only that it's brushed)");
    brush(1).click();
    check(await until(() => af.ranch.animals[0].brushed_by === sam.id && /^You brushed Clover: the next egg it makes has a 1 in 25 chance of coming out giant \(\+0\.25 XP\)\. 19 more chicken brushes for an egg of your own\./.test(said())), "brushed Clover: said, with its share (" + said() + ")");
    check(await until(() => brush(1) && brush(1).disabled && /You brushed Clover today\./.test(card(1).textContent) && brush(1).getAttribute("aria-label") === "Brush Clover: you brushed it today"), "once today: its words, its spoken name");
    FB.farmShares[sam.id].chicken = 19;
    const eggs0 = me.items["goods.egg"] || 0;
    brush(4).click();
    check(await until(() => (me.items["goods.egg"] || 0) === eggs0 + 1 && /An egg of your own!/.test(said())), "the 20th chicken brush: an egg of your own (" + said() + ")");

    // ----- Feed 5 and Feed all with your grass -----
    me.items["veg.grass"] = 8;
    me.items["veg.long_grass"] = 4;
    check(await visitAlex(), "Alex's Ranch again");
    const feedBtns = () => [...view().querySelectorAll(".farmFeedFriend")];
    check(await until(() => feedBtns().length === 2) && feedBtns()[0].textContent === "Feed 5" && feedBtns()[1].textContent === "Feed all (12)", "Feed 5 and Feed all (12) on Alex's trough");
    const tr0 = af.ranch.trough;
    feedBtns()[0].click();
    check(await until(() => af.ranch.trough >= tr0 + 5 * U - 10 * 3600 * 20 && me.items["veg.grass"] === 3 && /^You put 5 grass in Alex's trough \(\+0\.5 XP\)\. 5 more grass for a thank-you egg\./.test(said())), "Feed 5: your grass in their trough (" + said() + ")");
    asked.length = 0;
    const eggs1 = me.items["goods.egg"] || 0;
    await until(() => feedBtns().length && /Feed all \(7\)/.test(feedBtns().map((b) => b.textContent).join()));
    feedBtns().find((b) => /Feed all/.test(b.textContent)).click();
    check(await until(() => !me.items["veg.grass"] && !me.items["veg.long_grass"] && (me.items["goods.egg"] || 0) === eggs1 + 1) && /^Put all 7 of your grass in Alex's trough\?\|Your own trough: grass for about/.test(asked[0] || "") && /A thank-you egg for you!/.test(said()), "Feed all, asked first with your own trough's time: a thank-you egg (" + (asked[0] || "") + ")");
    check(await until(() => /You have no grass to give: grow grass on your field\./.test(view().textContent) && !feedBtns().length), "no grass left: said, no buttons");
    // (a phone: the friend's cards and the trough inside the window, every button 44 px)
    const box = farmWin().getBoundingClientRect();
    const btns = [...view().querySelectorAll(".farmAnimalCard button, .farmTrough button")];
    check(innerWidth < 600 && btns.length && btns.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.left >= box.left - 1 && r.right <= box.right + 1; }), "a phone (" + innerWidth + " px): every button 44 px, inside the window");
    farmWin().querySelector(".farmBack").click();
    await until(() => !/Alex's/.test(farmWin().querySelector(".farmTitle").textContent));

    // ----- your own: Alex brushes and feeds yours; your cards; the log and Thank you -----
    FB.me = alex;
    const mine = me.ranch.animals.map((a) => a.id);
    await Server.farmBrush(sam.id, mine[0], null);
    await Server.farmBrush(sam.id, mine[1], null);
    af.items["veg.grass"] = 10;
    await Server.farmFeedFriend(sam.id, 10, null);
    FB.me = sam;
    check(await open(), "your farm again");
    ranchTab().click();
    const first = me.ranch.animals.find((a) => a.id === mine[0]);
    check(await until(() => card(first.id) && /Brushed by Alex: the next egg it makes has a 1 in 25 chance of coming out giant/.test(card(first.id).textContent)), "your card: \"Brushed by Alex: the next egg it makes has a 1 in 25 chance…\"");
    FB.farmShift = (FB.farmShift || 0) + 3700 * 1000;
    await open();
    ranchTab().click();
    check(await until(() => card(first.id) && /1 egg with a 1 in 25 chance, ready to collect/.test(card(first.id).textContent) && !/Brushed by Alex/.test(card(first.id).textContent)), "its next egg made: \"1 egg with a 1 in 25 chance, ready to collect\"");
    place("friends").click();
    const logLines = () => [...panel().querySelectorAll(".farmLog")];
    check(await until(() => logLines().some((r) => /Alex brushed .+ and .+ ·/.test(r.textContent))) && logLines().some((r) => /Alex put 10 grass in your trough/.test(r.textContent)), "your log: Alex's brushes on one line, the grass put in (" + logLines().map((r) => r.textContent.split(" · ")[0]).join("; ") + ")");
    const thank = () => logLines().map((r) => r.querySelector(".farmThank")).find(Boolean);
    check(await until(() => thank()), "Thank you beside Alex's ranch help");
    thank().click();
    check(await until(() => /You thanked Alex\./.test(said())), "thanked");
    // ----- the odds: How luck works; a giant from a good made after a brush -----
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookHow")) && /Giant goods: each good 1 in 50; a good made after a friend's brush 1 in 25\. Without brushes, on average about 1 in 39/.test(panel().querySelector(".farmBookHow").textContent), "How luck works: the brushed odds, the average the friendless one");
    FB.farmGiantRoll = 0.03;
    const giant0 = me.items["goods.egg~giant"] || 0;
    await Server.farmCollect([first.id], null);
    FB.farmGiantRoll = 0.5;
    check((me.items["goods.egg~giant"] || 0) === giant0 + 1 && !me.ranch.animals.find((a) => a.id === mine[0]).boosted, "collected: the egg made after the brush rolled at 1 in 25 (giant); the others at 1 in 50");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

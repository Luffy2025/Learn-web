// Sunrise World: the Farm's stage 5c3 (mosquitoes that reward both), on a phone's size: before update 61 nothing new; on
// a real friend's Ranch view: Put mosquitoes on a grown paddock animal (your thanks, how long they have; none on a young
// one; never a second while one's on, nor between their collects); their card's words; the owner's card: who sent them,
// Wave them off in time (the reward said), a cloud left to hold (half pace said) waved off late (still the reward); the
// Shop's Tricks part; the log's line with Block and Report; a friend's wave as help; the cloud over a clouded animal in
// 3D, a tap waving it off; the buttons 44 px inside the window.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const R = () => garden().ranch;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70; its own checks after them)
    window.confirm = () => true;
    askYesNo = async () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    // (yours: level 40, the paddock, two grown chickens, bought before World opens (so its 3D paddock is there); mosquitoes
    // in your bag)
    const sec = () => Math.floor(FAKE_FARM.now() / 1000);
    const U = 60000;
    await Server.farmGet();
    const me = FB.farms[sam.id];
    Object.assign(me, { level: 40 });
    me.wallet.gold = 50000000;
    me.totals.days = 5;
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 2; i++) await Server.farmBuyAnimal("chicken", null);
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: 0 });
    Object.assign(me.ranch, { trough: 20 * U, settled_at: sec(), trough_out: null });
    me.items["trick.mosquito"] = 3;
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
    check(await open(), "the farm opens");
    // (Alex's: a grown chicken, a grown cow, a young pig)
    const af = FB.farms[alex.id];
    af.level = 40;
    af.totals.days = 5;
    af.ranch = { paddock: FAKE_FARM.now(), room: 3, trough: 30 * U, settled_at: sec(), trough_out: null, animals: [
      { id: 1, kind: "chicken", name: "Clover", favourite: true, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 },
      { id: 2, kind: "cow", name: "Bess", favourite: false, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 },
      { id: 3, kind: "pig", name: "Hazel", favourite: false, grown_at: sec() + 86400, place: "paddock", progress: 0, goods: 0 },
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
    const mosq = (id) => card(id) && card(id).querySelector(".farmMosquito");
    const wave = (id) => card(id) && card(id).querySelector(".farmWave");

    // ----- before update 61: nothing new -----
    FB.farmMosquitoOff = true;
    check(await visitAlex(), "Alex's Ranch (before update 61)");
    check(!view().querySelector(".farmMosquito, .farmWave"), "before update 61: no Put mosquitoes, no Wave them off");
    FB.farmMosquitoOff = false;

    // ----- Put mosquitoes on a real friend's grown animals -----
    check(await visitAlex(), "Alex's Ranch");
    check(await until(() => mosq(1) && !mosq(1).disabled && /Put mosquitoes \(3\)/.test(mosq(1).textContent) && mosq(2) && !mosq(3)), "Put mosquitoes (3) on each grown animal; none on the young pig");
    const g0 = me.wallet.gold;
    mosq(1).click();
    check(await until(() => af.ranch.animals[0].mosquito_friend === sam.id && /^\+0\.02 XP and \d+ farm gold\. Alex has till .+ to wave them off before Clover slows down\.$/.test(said())) && me.wallet.gold > g0 && me.items["trick.mosquito"] === 2, "mosquitoes on Clover: your thanks, how long Alex has (" + said() + ")");
    check(await until(() => mosq(1) && mosq(1).disabled && /has mosquitoes already/.test(mosq(1).getAttribute("aria-label")) && /Your mosquitoes: they have till/.test(card(1).textContent) && !wave(1)), "…one on now: its button off, its words yours, no Wave for its sender");
    // (a phone: the friend's cards inside the window, every button 44 px)
    const box = farmWin().getBoundingClientRect();
    const btns = [...view().querySelectorAll(".farmAnimalCard button")];
    check(innerWidth < 600 && btns.length && btns.every((b) => { const r = b.getBoundingClientRect(); return r.height >= 43.5 && r.left >= box.left - 1 && r.right <= box.right + 1; }), "a phone (" + innerWidth + " px): every card button 44 px, inside the window");
    // (the cow too, left to hold later)
    mosq(2).click();
    check(await until(() => af.ranch.animals[1].mosquito_friend === sam.id && me.items["trick.mosquito"] === 1), "mosquitoes on Bess the cow");
    // ----- Alex's own cards: who sent them, Wave them off in time -----
    await close();
    FB.me = alex;
    FB.farmShift = (FB.farmShift || 0) + 5 * 60000; // (five minutes on: Clover's still in time)
    const ag0 = af.wallet.gold;
    const asOwner = async () => {
      button().click();
      await until(() => farmWin() && farmWin().open && ranchTab());
      ranchTab().click();
      return until(() => view() && !view().hidden && card(1));
    };
    check(await asOwner(), "Alex's own Ranch");
    check(/Mosquitoes from Sam: waving them off by .+ keeps Clover eating and laying at full pace\. Waving them off gives you XP and farm gold\./.test(card(1).textContent) && wave(1), "Clover's card: who sent them, till when, Wave them off");
    wave(1).click();
    check(await until(() => /^You waved the mosquitoes off Clover: \+0\.21 XP and \d+ farm gold\.$/.test(said())) && af.wallet.gold > ag0 && af.ranch.animals[0].mosquito_pulled !== null, "waved off in time: the reward said (" + said() + ")");
    // (Bess: past her quarter, held at half pace; waved off late, still the reward)
    FB.farmShift += 2 * 3600000;
    await close();
    check(await asOwner(), "two hours on");
    check(/Sam's mosquitoes are slowing Bess to half pace: wave them off to stop that \(you still get XP and farm gold\)\./.test(card(2).textContent) && card(2).querySelector('.farmCloudPic[data-sprite="mosquitoes"]'), "Bess's card: slowing her to half pace, the cloud's picture beside");
    wave(2).click();
    check(await until(() => /^You waved the mosquitoes off Bess: \+0\.84 XP and \d+ farm gold\.$/.test(said())), "waved off late: still the reward (" + said() + ")");
    // (the log's line)
    place("friends").click();
    const sLine = () => [...farmWin().querySelectorAll(".farmLog")].find((r) => /Sam/.test(r.textContent) && /put mosquitoes on|clouds of mosquitoes/.test(r.textContent));
    check(await until(() => panel() && sLine() && sLine().querySelector(".farmBlockTricks") && sLine().querySelector(".farmReport")), "the log: Sam's mosquitoes on one line, with Block and Report on it (" + (sLine() ? sLine().textContent : "none") + ")");
    await close();
    // ----- back as Sam: one between collects; the Shop's Tricks part -----
    FB.me = sam;
    check(await visitAlex(), "Sam visits again");
    check(mosq(1) && mosq(1).disabled && /Clover's had mosquitoes since it was last collected/.test(card(1).textContent), "one between collects: Clover's had them since it was last collected");
    // (a friend's wave as help: Pia's mosquitoes on Bess, Sam waves them off for Alex: a tenth of the owner's reward)
    const pia = addUser("pia", "pia@drawlab.invalid", "password1");
    pia.display_name = "Pia";
    Object.assign(af.ranch.animals[1], { mosquito_at: sec(), mosquito_pulled: null, mosquito_friend: pia.id, mosquito_pay: 480, clouded: true, half: 0 });
    const hg0 = me.wallet.gold;
    check(await visitAlex() && wave(2), "a friend's mosquitoes on Bess: Wave them off, as help");
    wave(2).click();
    check(await until(() => /^You waved the mosquitoes off Bess for Alex: \+0\.08 XP and \d+ farm gold\.$/.test(said())) && me.wallet.gold > hg0 && af.ranch.animals[1].mosquito_pulled !== null, "waved off for a friend: a tenth of the reward (" + said() + ")");
    await close();
    await open();
    place("shop").click();
    await until(() => panel().querySelector('.farmShopTab[data-tab="items"]'));
    panel().querySelector('.farmShopTab[data-tab="items"]').click();
    check(await until(() => panel().querySelector('.farmTrickItem[data-item="trick.mosquito"]') && /Mosquitoes · you have 1/.test(panel().querySelector('.farmTrickItem[data-item="trick.mosquito"]').textContent)), "the Shop's Tricks part: mosquitoes, your 1, what they do");
    await close();
    // ----- the cloud over a clouded animal of yours, in 3D -----
    FB.me = alex;
    FB.farmShift += 60000;
    af.items["trick.mosquito"] = 1;
    await Server.farmMosquito(sam.id, me.ranch.animals[0].id, null);
    FB.me = sam;
    await open(); // (your farm read again: World's 3D ranch from it)
    await close();
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    await until(() => R() && R().entry, 20000); // (the paddock put down beside the field)
    check(await until(() => R() && R().clouds === 1, 20000), "the cloud over your clouded chicken in 3D (" + JSON.stringify(R() && { clouds: R().clouds, animals: R().animals.length, layers: R().layers, bubbles: R().bubbles, cloud: me.ranch.animals[0].mosquito_at }) + ")");
    // (a tap on it waves them off first: your reward said, the cloud gone)
    await R().tapAnimal(me.ranch.animals[0].id);
    check(await until(() => me.ranch.animals[0].mosquito_pulled !== null && R().clouds === 0, 10000) && /You waved the mosquitoes off/.test(document.body.textContent), "a tap on the clouded chicken in 3D waves them off (" + JSON.stringify({ pulled: me.ranch.animals[0].mosquito_pulled, clouds: R().clouds }) + ")");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

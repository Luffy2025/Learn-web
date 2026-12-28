// Sunrise: the Farm's stage 7b1 (decorating your field), on a phone's size, from the Dashboard's farm window: before
// update 74 no Field tab; after it, the Shop's Field tab: a card a spot, its first style's picture and price; Try it
// (the field shown with it, never bought); Buy (asked first: its gold and what's left), shown at once; the spot's radio
// choice (None, the style you have) with its live line; the pieces over the field's picture; a friend sees what's shown;
// every button and choice 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.words) || "")), true);
    const gus = addUser("gus", "gus@drawlab.invalid", "password1");
    const fay = addUser("fay", "fay@drawlab.invalid", "password1");
    fay.display_name = "Fay";
    FB.me = gus;
    await Server.farmGet();
    FB.me = fay;
    await Server.farmGet();
    FB.friendships.push({ requester: gus.id, addressee: fay.id, status: "accepted" });
    const me = FB.farms[fay.id];
    me.level = 30;
    me.wallet.gold = 50000000;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const tab = (k) => panel() && panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
    const row = (id) => panel() && panel().querySelector('.farmFieldStyle[data-item="deco:' + id + '"]');
    const pieces = (id) => [...farmWin().querySelectorAll('.farmFieldDeco[data-deco="' + id + '"]')];
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const fieldTab = async () => {
      place("shop").click();
      await until(() => tab("seeds"));
      if (!tab("field")) return false;
      tab("field").click();
      return until(() => row("path_gravel"));
    };

    // ----- before update 74: no Field tab -----
    FB.farmFieldDecoOff = true;
    check(await open(), "the farm opens from the Dashboard");
    place("shop").click();
    await until(() => tab("seeds"));
    check(!tab("field") && !farmWin().querySelector(".farmFieldDeco"), "before update 74: no Field tab, nothing on the field");

    // ----- update 74: the Field tab -----
    FB.farmFieldDecoOff = false;
    check(await open(), "opened again after update 74");
    check(await fieldTab(), "the Shop's Field tab");
    check([...panel().querySelectorAll(".farmFieldSpot h4")].map((h) => h.textContent).join() === "Path,Arch,Post caps,Border", "a card a spot: Path, Arch, Post caps, Border");
    check(/Gravel path · 2,000,000 farm gold/.test(row("path_gravel").textContent) && row("path_gravel").querySelector(".farmFieldThumb").style.backgroundImage && row("path_gravel").querySelector(".farmFieldBuy").getAttribute("aria-label") === "Buy the gravel path", "the gravel path: its picture, its price, its Buy named for it");
    // (Try it: the field shown with it; nothing bought)
    row("arch_wood").querySelector(".farmFieldTry").click();
    check(await until(() => !panel() || panel().hidden || farmWin().querySelector(".farmSlant:not([hidden])")) && await until(() => pieces("arch_wood").length === 1) && /Trying the wooden arch on your field/.test(said()) && me.wallet.gold === 50000000, "Try it: the field shown with the wooden arch on it, said; nothing bought");
    check(await fieldTab() && row("arch_wood").querySelector(".farmFieldTry").getAttribute("aria-pressed") === "true" && /Stop trying/.test(row("arch_wood").querySelector(".farmFieldTry").textContent), "back in the Field tab: Stop trying, pressed");
    row("arch_wood").querySelector(".farmFieldTry").click();
    // (Buy: asked first; shown at once; the radio choice)
    row("path_gravel").querySelector(".farmFieldBuy").click();
    check(await until(() => /The gravel path is yours: it shows on your field now\./.test(said())), "bought: \"The gravel path is yours: it shows on your field now.\" (" + said() + ")");
    check(asked.some((q) => /^Buy the gravel path for 2,000,000 farm gold\? \| You'll have 48,000,000 farm gold left\./.test(q)) && me.wallet.gold === 48000000 && JSON.stringify(me.fieldShown) === JSON.stringify({ path: "path_gravel" }), "asked first, with what's left; 2,000,000 paid; shown on its spot");
    const radios = () => [...panel().querySelectorAll('input[name="farm-field-path"]')];
    check(await until(() => radios().length === 2) && radios()[1].checked && /The path shows the gravel path\./.test(panel().querySelector(".farmFieldSpot[data-item=\"spot:path\"] .farmFieldLive").textContent) && /Yours/.test(row("path_gravel").textContent), "the path's choice: None and Gravel path, the gravel chosen, its live line; Yours");
    radios()[0].click();
    check(await until(() => /The path shows nothing\./.test(said()) && !me.fieldShown.path), "None chosen: the path shows nothing");
    await until(() => radios().length === 2);
    radios()[1].click();
    check(await until(() => me.fieldShown.path === "path_gravel"), "the gravel chosen again");
    // (the pieces over the field's picture: the path under every plant)
    place("field").click();
    check(await until(() => pieces("path_gravel").length === 1 && pieces("path_gravel")[0].style.zIndex === "1" && pieces("path_gravel")[0].style.backgroundImage), "on the field's picture: the gravel path, under every plant");
    // (a weed or a bug over a piece is drawn above it)
    const rect = (e) => e.getBoundingClientRect();
    const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const under = [...farmWin().querySelectorAll(".farmPest, .farmWeed, .farmBug")].filter((p) => [...farmWin().querySelectorAll(".farmFieldDeco")].some((d) => overlaps(rect(p), rect(d)) && Number(d.style.zIndex) > 2 && Number(d.style.zIndex) >= Number(p.style.zIndex)));
    check(!under.length, "no weed or bug under a decoration (" + under.length + ")");
    // (a friend sees what's shown)
    FB.me = gus;
    const look = await Server.farmLook(fay.id);
    FB.me = fay;
    check(look && look.field_decos && look.field_decos.shown.path === "path_gravel", "a friend sees the gravel path on Fay's field");
    // ----- every button and choice 44 px -----
    await fieldTab();
    const small = [...farmWin().querySelectorAll(".farmFieldStyle button, .farmFieldOption")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every Try it, Buy and choice at least 44 px (" + small.map((b) => b.textContent + " " + b.getBoundingClientRect().height).join(", ") + ")");
    // ----- update 75: each spot's three styles; one bought out of order at its level -----
    check([...panel().querySelectorAll('.farmFieldSpot[data-item="spot:border"] .farmFieldStyle b')].map((b) => b.textContent).join() === "Marigold border,Lavender border,Tulip and daisy border" && /From level 42/.test(row("border_lavender").textContent), "the border's three styles; lavender from level 42");
    me.level = 45;
    await open();
    await fieldTab();
    row("border_lavender").querySelector(".farmFieldBuy").click();
    check(await until(() => /The lavender border is yours/.test(said()) && me.fieldShown.border === "border_lavender"), "at 45 the lavender border bought without the marigolds, shown on its spot");
    place("field").click();
    check(await until(() => pieces("border_lavender").length === 8), "on the field's picture: the lavender border, a piece a run");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

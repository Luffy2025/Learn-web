// Sunrise: the farm's Admin panel and big messages (docs/design/GARDEN_FARM_PRD.md, "stage A"), from the Dashboard's
// farm window (no World): before update 59 the panel as before (renamed Admin); for the admin (the account named owner)
// the row Me | Username | Everyone, Me first, typing a name choosing Username, the choice kept after an action, the
// outline and dot; for a player only what adds, asked first; a gift opened on the player's farm with its card; a big
// message to yourself shown once when the farm window closes (Escape counts as read), one waiting at sign-in, gone at
// sign-out; test1 without the row.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const big = () => document.getElementById("bigMessageDialog");
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q) => (asked.push(q), true);
    const pia = addUser("pia", "pia@drawlab.invalid", "password1");
    pia.display_name = "Pia";
    FB.me = pia;
    await Server.farmGet(); // (pia's farm, made before)
    const tess = addUser("test1", "test1@drawlab.invalid", "password1");
    const owner = addUser("owner", "owner@drawlab.invalid", "password1");
    owner.display_name = "Owner";
    FB.me = owner;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const row = (k) => panel().querySelector('.farmTesterRow[data-item="' + k + '"]');
    const radio = (v) => panel().querySelector('.farmAdminWho input[value="' + v + '"]');
    const box = (v) => radio(v).closest(".farmAdminChoice");
    const line = () => panel().querySelector(".farmAdminFor").textContent;
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000);
    };
    const admin = async () => {
      place("testing").click();
      return until(() => panel() && panel().querySelector("h3") && row("level"));
    };

    // ----- before update 59: the panel as before, renamed; no row, no big messages -----
    FB.adminOff = true;
    check(await open(), "the farm opens");
    check(place("testing") && place("testing").getAttribute("aria-label") === "Admin", "the place's word: Admin");
    await admin();
    check(panel().querySelector("h3").textContent === "Admin panel" && !panel().querySelector(".farmAdminWho") && !panel().querySelector(".farmAdminMessage") && row("grow"), "before 59: the Admin panel, your own farm's tools, no row and no big message box");
    // ----- update 59: the row, Me first -----
    FB.adminOff = false;
    await open();
    await admin();
    check(await until(() => panel().querySelector(".farmAdminWho")), "the admin: the row at the top");
    const order = [...panel().querySelectorAll(".farmAdminWho input[type=radio]")].map((r) => r.value).join(",");
    check(order === "me,user,everyone" && radio("me").checked && box("me").classList.contains("chosen") && !box("user").classList.contains("chosen") && line() === "For you.", "Me | Username | Everyone: Me chosen first, outlined, \"For you.\"");
    const ring = getComputedStyle(box("me"));
    check(ring.borderColor !== getComputedStyle(box("everyone")).borderColor && radio("me").type === "radio", "…the chosen box outlined apart from the others, a real radio (its dot)");
    check(row("grow") && row("time") && panel().querySelector(".farmAdminMessage") && panel().querySelector(".farmAdminSent"), "…Me: every tool of your own farm, the big message box, what you've sent");
    // ----- typing a name chooses Username; only what adds -----
    const name = /** @type {HTMLInputElement} */ (panel().querySelector(".farmAdminName"));
    name.focus();
    name.value = "Pia";
    name.dispatchEvent(new Event("input", { bubbles: true }));
    check(await until(() => radio("user").checked && box("user").classList.contains("chosen") && line() === "For pia (Pia)."), "typing a name chooses Username: \"For pia (Pia).\" (" + line() + ")");
    check(!row("grow") && !row("time") && row("level") && /Level up to/.test(row("level").textContent) && /for your own farm/.test(panel().querySelector(".farmAdminOwnOnly").textContent), "…only what adds: no grow or time, level up, the line on your own farm's tools");
    check(![...row("item").querySelectorAll("option")].some((o) => o.value === "trick.weed"), "…no weeds or bugs for tricks to give");
    check(![...row("item").querySelectorAll("option")].some((o) => o.value === "seed.fruit.grape~rare") && [...row("item").querySelectorAll("option")].some((o) => o.value === "seed.veg.potato~rare"), "stage F1: only rare seeds that can be planted (no rare grape seed)");
    // (a gift: asked first, sent; nothing moves on pia's farm till she opens it)
    const pg = FB.farms[pia.id].wallet.gold;
    /** @type {HTMLInputElement} */ (row("money").querySelector("input")).value = "2000";
    row("money").querySelector(".farmTesterGo").click();
    check(await until(() => /Sent to pia: 2,000 farm gold\. They get it when they next open their farm\./.test(said())), "give pia 2,000 farm gold: sent (" + said() + ")");
    check(asked.some((q) => q === "Give 2,000 farm gold to pia (Pia)?") && FB.sunriseGifts.length === 1 && FB.sunriseGifts[0].to === pia.id && FB.farms[pia.id].wallet.gold === pg, "…asked first, exactly; one gift for pia; her farm untouched till she opens it");
    check(await until(() => radio("user").checked && /** @type {HTMLInputElement} */ (panel().querySelector(".farmAdminName")).value === "Pia" && box("user").classList.contains("chosen")), "…the choice kept after the action (still Pia)");
    check(await until(() => /a gift, to pia: 2,000 farm gold \(not opened yet\)/.test(panel().querySelector(".farmAdminSent").textContent) && panel().querySelector(".farmAdminSent .farmTesterGo")), "what you've sent: the gift, not opened yet, with Take back");
    // (everyone: the accounts counted)
    radio("everyone").click();
    check(await until(() => /^For every player \(about \d+ accounts\)\.$/.test(line())), "Everyone: \"For every player (about N accounts).\" (" + line() + ")");
    // ----- a big message to yourself: shown when the farm window closes; Escape counts as read -----
    radio("me").click();
    await until(() => line() === "For you.");
    const text = /** @type {HTMLTextAreaElement} */ (panel().querySelector(".farmAdminText"));
    text.value = "Merry Christmas from the farm!";
    text.dispatchEvent(new Event("input", { bubbles: true }));
    check(/30 of 300/.test(panel().querySelector(".farmAdminCount").textContent), "the message's count: 30 of 300");
    panel().querySelector('.farmAdminMessage .farmTesterGo').click();
    check(await until(() => /Sent to you: it shows when you close this window\./.test(said())), "sent to yourself (" + said() + ")");
    await wait(600);
    check(!(big() && big().open), "…held while the farm window is open");
    await close();
    check(await until(() => big() && big().open, 6000), "the farm window closed: the big window opens");
    check(/A message from Sunrise/.test(big().querySelector("h2").textContent) && big().querySelector("#bigMessageWords").textContent === "Merry Christmas from the farm!" && /never asks for your password/.test(big().textContent) && document.activeElement && document.activeElement.id === "bigMessageClose", "…its heading, the words, the password line, focus on Close");
    check(big().getAttribute("aria-labelledby") === "bigMessageTitle" && big().getAttribute("aria-describedby") === "bigMessageWords", "…labelled and described for screen readers");
    big().dispatchEvent(new Event("cancel"));
    big().close();
    check(await until(() => !big().open && (FB.bigReads || []).length === 1), "Escape (closing it any way): read");
    await checkBigMessages();
    await wait(400);
    check(!big().open, "…never shown again");
    // ----- a big message waiting for pia at sign-in; her gift's card -----
    await Server.bigMessageSend({ user: "pia" }, "Thanks for playing, Pia.", "big-req-steps105");
    stopChat();
    FB.me = pia;
    await afterLogIn(); await wait(300);
    check(await until(() => big() && big().open && big().querySelector("#bigMessageWords").textContent === "Thanks for playing, Pia.", 8000), "pia signs in: the big message waiting for her shows");
    big().querySelector("#bigMessageClose").click();
    await until(() => !big().open);
    await openApp("dashboard"); await wait(300);
    card().click();
    check(await until(() => farmWin() && farmWin().querySelector(".farmSunriseGift"), 15000), "pia opens her farm: a gift's card");
    check(/A gift from Sunrise: 2,000 farm gold\./.test(farmWin().querySelector(".farmSunriseGift").textContent) && FB.farms[pia.id].wallet.gold === pg + 2000 && FB.farms[pia.id].ledger.some((l) => l.reason === "A gift from Sunrise"), "…\"A gift from Sunrise: 2,000 farm gold.\", the gold hers, in her history");
    check(!place("testing"), "…a player: no Admin place");
    farmWin().querySelector(".farmSunriseGift .farmGiftClose").click();
    check(await until(() => !farmWin().querySelector(".farmSunriseGift")), "the card's Close");
    await close();
    // ----- sign-out: a message showing is closed and forgotten -----
    const ownerNow = FB.me;
    FB.me = owner;
    await Server.bigMessageSend({ user: "pia" }, "One more for Pia.", "big-req-steps105b");
    FB.me = ownerNow;
    await checkBigMessages();
    check(await until(() => big().open && /One more for Pia/.test(big().textContent)), "another for pia shows");
    stopChat();
    check(!big().open && bigQueue.length === 0, "signing out: closed, the queue forgotten");
    // ----- test1: the Admin panel, no row -----
    FB.me = tess;
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    await open();
    await admin();
    check(panel().querySelector("h3").textContent === "Admin panel" && !panel().querySelector(".farmAdminWho") && row("grow"), "test1: the Admin panel for their own farm, no row");
    check(/admin only/.test(await Server.farmTester("give", { money: "gold", n: 5, target: "everyone" }, null).then(() => "", (e) => e.message)), "…the server refuses test1 for everyone");
    await close();
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();

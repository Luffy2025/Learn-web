// Safety: the admin's alerts, and the note for someone who's blocked
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
let tAdmin = true, tBlock = null, seen = false, unblocked = null;
// The moderator page (update 20)
const tReports = [
  { id: 7, reporter: "00000000-0000-4000-8000-0000000000c1", reported_user: "00000000-0000-4000-8000-0000000000bb", message_id: 5, message_text: "go away loser", reason: "bullying", details: "in the group chat", created_at: new Date().toISOString(), handled: false },
  { id: 6, reporter: "00000000-0000-4000-8000-0000000000c1", reported_user: "00000000-0000-4000-8000-0000000000bb", message_id: null, reason: "spam", details: "", created_at: new Date(Date.now() - 3600e3).toISOString(), handled: true },
];
let tWarned = null, tBlocked = null, tWarnings = [], tWarningsSeen = false;
let tWords = ["fudge", "poop"]; // (blocked words: update 21)
const tBad = { id: "00000000-0000-4000-8000-0000000000bb", username: "meanie", display_name: "Meanie", avatar: null };
Object.assign(Server, {
  async amIAdmin() { return tAdmin; },
  async myRestriction() { return tBlock; },
  async adminAlerts() { return [{ id: 1, user_id: tBad.id, times: 1, until: new Date(Date.now() + 6 * 864e5).toISOString(), seen, created_at: new Date().toISOString(), reports: [
    { by: "Kid A", reason: "bullying", details: "keeps saying mean things", message: "you are dumb", file: false },
    { by: "Kid B", reason: "spam", details: "", message: null, file: false } ] }]; },
  async adminRestrictions() { return unblocked ? [{ user_id: tBad.id, until: new Date(Date.now() - 1000).toISOString(), times: 1 }] : [{ user_id: tBad.id, until: new Date(Date.now() + 6 * 864e5).toISOString(), times: 1 }]; },
  async adminUnblock(id) { unblocked = id; },
  async adminAlertsSeen() { seen = true; },
  async modReports() { if (!tAdmin) throw new Error("Only the admin can do that."); return JSON.parse(JSON.stringify(tReports)); },
  async modHandled(id, done) { tReports.find((r) => r.id === id).handled = done; },
  async modWarn(id, words) { tWarned = { id, words }; },
  async modBlock(id, days) { tBlocked = { id, days }; },
  async myWarnings() { return tWarnings; },
  async modWords() { return tWords.slice().sort(); },
  async modAddWord(w) { if (!tWords.includes(w)) tWords.push(w); },
  async modRemoveWord(w) { tWords = tWords.filter((x) => x !== w); },
  async warningsSeen() { tWarningsSeen = true; },
});
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    people[tBad.id] = tBad;
    people["00000000-0000-4000-8000-0000000000c1"] = { id: "00000000-0000-4000-8000-0000000000c1", username: "kidc", display_name: "Kid C", avatar: null };
    askYesNo = async () => true;
    log("INFO login"); await afterLogIn(); log("INFO logged in"); await wait(400);
    check($("safetyPopup") && /stopped someone sending messages/.test($("safetyPopup").textContent), "the admin: a pop-up when they log in");
    check(document.querySelector('#appNav .navMe .safetyDot') && document.querySelector(".safetyDot").textContent === "2", "…and a red 2 on Me (the menu): 1 alert and 1 report to do");
    $("safetySeeButton").click(); await wait(300);
    const d = $("safetyDialog");
    check(d && d.open && /Meanie/.test(d.textContent) && /Blocked until/.test(d.textContent) && /1st time/.test(d.textContent), "Safety: who, blocked until when, 1st time");
    check(/Bullying or being mean/.test(d.textContent) && /keeps saying mean things/.test(d.textContent) && /you are dumb/.test(d.textContent) && /from Kid A/.test(d.textContent), "…why, what they said, and the reported message");
    check(seen && document.querySelector(".safetyDot") && document.querySelector(".safetyDot").textContent === "1", "opening it marks them seen (the red number is just the report to do now)");
    d.querySelector(".safetyUnblock").click(); await wait(300);
    check(unblocked === tBad.id && /Can message again/.test($("safetyDialog").textContent), "Unblock now");
    d.close();
    openAccountDialog(); await wait(50);
    check($("safetySection").style.display !== "none", "Account has a Safety section (for the admin)");
    // ----- The moderator page: every report -----
    check($("modButton") && $("modButton").offsetHeight > 0 && /Reports/.test($("modButton").textContent), "…with Reports (the moderator page)");
    $("modButton").click(); await wait(300);
    const md = $("modDialog");
    check(md && md.open && !$("accountDialog").open && /To do \(1\)/.test(md.textContent), "Reports: a window, To do (1)");
    check(Math.round(md.getBoundingClientRect().width) === 900, "(a large window)");
    let cards = md.querySelectorAll(".modReport");
    check(cards.length === 1 && /Meanie/.test(cards[0].textContent) && /from Kid C/.test(cards[0].textContent) && /Bullying or being mean/.test(cards[0].textContent) && /go away loser/.test(cards[0].textContent) && /in the group chat/.test(cards[0].textContent), "a report: who, from whom, why, and the message");
    cards[0].querySelector(".modDone").click(); await wait(200);
    check(tReports[0].handled && /Nothing to do/.test($("modList").textContent) && !document.querySelector(".safetyDot"), "Dealt with: off the to-do list (and the red number goes)");
    md.querySelector('.modTabs [data-show="done"]').click(); await wait(100);
    check(md.querySelectorAll(".modReport").length === 2 && /about them, not one message/.test($("modList").textContent), "Dealt with: both reports");
    askText = async () => "Please be nice to everyone.";
    md.querySelector(".modReport .modWarn").click(); await wait(200);
    check(tWarned && tWarned.id === tBad.id && tWarned.words === "Please be nice to everyone." && /Warning sent/.test($("modNote").textContent), "Warn: sends them a warning");
    unblocked = null; tBlocked = null; await loadModReports();
    md.querySelector('.modTabs [data-show="all"]').click(); await wait(100);
    check(/Blocked until/.test(md.querySelector(".modReport").textContent) && md.querySelector(".modReport .modUnblock"), "blocked now: says until when, with Unblock");
    md.querySelector(".modReport .modUnblock").click(); await wait(300);
    check(unblocked === tBad.id && md.querySelector(".modReport .modBlock"), "Unblock (then Block… shows)");
    md.querySelector(".modReport .modBlock").click(); await wait(50);
    const week = [...document.querySelectorAll(".popMenu button")].find((b) => /For 7 days/.test(b.textContent));
    check(week && [...document.querySelectorAll(".popMenu button")].some((b) => /Until I unblock them/.test(b.textContent)), "Block…: 1 day, 7 days, or until you unblock them");
    week.click(); await wait(300);
    check(tBlocked && tBlocked.id === tBad.id && tBlocked.days === 7, "Block for 7 days");
    // ----- Blocked words (update 21) -----
    md.querySelector('.modTabs [data-show="words"]').click(); await wait(200);
    check($("modWords") && [...$("modWords").querySelectorAll(".modWord")].map((c) => c.textContent).join(",") === "fudge,poop" && /starred out/.test($("modList").textContent), "Blocked words: the list, and what it does");
    fill("modWordInput", "Meanie"); $("modWordAdd").click(); await wait(200);
    check(tWords.includes("meanie") && $("modWords").querySelectorAll(".modWord").length === 3 && /blocked now/.test($("modNote").textContent), "add a word (small letters)");
    [...$("modWords").querySelectorAll(".modWord")].find((c) => /poop/.test(c.textContent)).querySelector("button").click(); await wait(200);
    check(!tWords.includes("poop") && $("modWords").querySelectorAll(".modWord").length === 2, "✕ takes a word off the list");
    check([...$("modWords").querySelectorAll(".modWord button")].every((b) => b.getBoundingClientRect().width >= 44), "(its buttons are big enough to tap)");
    md.close();
    $("accountDialog").close();
    // Not the admin: nothing
    await logOut(); await wait(100);
    tAdmin = false; seen = false;
    FB.me = addUser("bob", "bob@drawlab.invalid", "password2");
    tBlock = { until: new Date(Date.now() + 5 * 864e5).toISOString(), times: 1 };
    tWarnings = [{ id: 1, words: "Please be kind to everyone on Sunrise.", created_at: new Date().toISOString() }];
    let told = null;
    tellUser = async (title, o) => { told = { title, words: o && o.words }; };
    log("INFO login"); await afterLogIn(); log("INFO logged in"); await wait(400);
    check(told && /A message from the person who runs Sunrise/.test(told.title) && /Please be kind/.test(told.words), "a warning: shown when they open Sunrise");
    check(tWarningsSeen, "…once (it's marked seen)");
    check(!$("safetyPopup") && $("safetySection").style.display === "none", "not the admin: no pop-up, no Safety section");
    check($("blockedNote") && /can't send messages until/.test($("blockedNote").textContent), "blocked: a note in their chats says why and until when");
    tBlock = { until: null, times: 2 };
    await checkSafety();
    check(/can let you again/.test($("blockedNote").textContent), "2nd time: until the person who runs Sunrise lets them");
    tBlock = null; await checkSafety();
    check(!$("blockedNote"), "not blocked: no note");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();

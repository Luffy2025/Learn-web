// Safety: the admin's alerts, and the note for someone who's blocked
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
let tAdmin = true, tBlock = null, seen = false, unblocked = null;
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
});
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    people[tBad.id] = tBad;
    askYesNo = async () => true;
    log("INFO login"); await afterLogIn(); log("INFO logged in"); await wait(400);
    check($("safetyPopup") && /stopped someone sending messages/.test($("safetyPopup").textContent), "the admin: a pop-up when they log in");
    check(document.querySelector('#appNav .navMe .safetyDot') && document.querySelector(".safetyDot").textContent === "1", "…and a red 1 on Me (the menu)");
    $("safetySeeButton").click(); await wait(300);
    const d = $("safetyDialog");
    check(d && d.open && /Meanie/.test(d.textContent) && /Blocked until/.test(d.textContent) && /1st time/.test(d.textContent), "Safety: who, blocked until when, 1st time");
    check(/Bullying or being mean/.test(d.textContent) && /keeps saying mean things/.test(d.textContent) && /you are dumb/.test(d.textContent) && /from Kid A/.test(d.textContent), "…why, what they said, and the reported message");
    check(seen && !document.querySelector(".safetyDot"), "opening it marks them seen (the red number goes)");
    d.querySelector(".safetyUnblock").click(); await wait(300);
    check(unblocked === tBad.id && /Can message again/.test($("safetyDialog").textContent), "Unblock now");
    d.close();
    openAccountDialog(); await wait(50);
    check($("safetySection").style.display !== "none", "Account has a Safety section (for the admin)");
    $("accountDialog").close();
    // Not the admin: nothing
    await logOut(); await wait(100);
    tAdmin = false; seen = false;
    FB.me = addUser("bob", "bob@drawlab.invalid", "password2");
    tBlock = { until: new Date(Date.now() + 5 * 864e5).toISOString(), times: 1 };
    log("INFO login"); await afterLogIn(); log("INFO logged in"); await wait(400);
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

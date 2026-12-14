// Account: tabs, Settings (colours, chat look, feel), Help
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const css = (el, prop) => getComputedStyle(el).getPropertyValue(prop).trim();
const pick = (selector, value) => document.querySelector(selector + '[data-value="' + value + '"]').click();
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    localStorage.removeItem("sunrise-look"); localStorage.setItem("sunrise-theme", "light"); showTheme();
    await afterLogIn(); await wait(300);
    openAccountDialog(); await wait(100);
    const d = $("accountDialog");
    check(d.open && [...d.querySelectorAll(".accountTabs button")].map((b) => b.textContent.trim()).join(",") === "Account,Settings,Help", "Account has 3 tabs: Account, Settings, Help");
    check(!$("accountPaneAccount").hidden && $("accountPaneSettings").hidden && $("accountPaneHelp").hidden && $("accountTabAccount").classList.contains("on"), "it opens on Account (profile picture, notifications, password...)");
    check($("accountPaneAccount").contains($("notifyButton")) && $("accountPaneAccount").contains($("passwordForm")) && !$("accountPaneAccount").contains($("replayTourButton")), "…Help isn't in the Account tab any more");
    // ----- Help tab -----
    $("accountTabHelp").click(); await wait(50);
    check($("accountPaneAccount").hidden && !$("accountPaneHelp").hidden, "Help tab");
    check($("accountPaneHelp").querySelectorAll(".helpLesson").length === 9 && $("accountPaneHelp").querySelectorAll("details").length === 23 && $("accountPaneHelp").contains($("replayTourButton")), "…the tutorial's 9 chapters, 'How do I…?', and Show me around");
    // ----- Settings tab -----
    $("accountTabSettings").click(); await wait(50);
    const pane = $("accountPaneSettings");
    check(!pane.hidden && /Light or dark/.test(pane.textContent) && /Main colour/.test(pane.textContent) && /Your messages/.test(pane.textContent) && /Text size/.test(pane.textContent) && /Background/.test(pane.textContent), "Settings: light/dark, colours, the chat's text size and background");
    check(pane.querySelectorAll(".settingSwitch").length === 4 && $("setting-quiet"), "…and switches: message pop-ups, message sound, animations, quiet hours");
    const wide = d.getBoundingClientRect().width;
    check(wide > 760 && getComputedStyle($("settingsLook")).display === "grid" && getComputedStyle($("settingsProfile")).display === "grid", "on a computer the window is wider, Settings in two columns");
    // Your profile, at the top of Settings
    const prof = $("settingsProfile");
    check(pane.firstElementChild === prof && /Your profile/.test(prof.textContent), "Settings starts with Your profile");
    check(prof.contains($("accountAvatar")) && prof.contains($("avatarInput")) && prof.contains($("nameForm")) && prof.contains($("profileBioForm")) && prof.contains($("settingsArt")), "…your picture, display name, About you and Best art are all there");
    check(!$("accountPaneAccount").contains($("nameForm")) && $("accountPaneAccount").contains($("myProfileButton")), "(the Account tab points to it: Edit my profile)");
    await wait(200);
    check($("settingsArt").querySelectorAll(".profileArtCard.empty").length === 3 && /160/.test($("profileBioCount").textContent), "3 places for best art, and a letter count for your words");
    for (const tab of ["accountTabAccount", "accountTabHelp", "accountTabSettings"]) {
      $(tab).click(); await wait(50);
      check(Math.abs(d.getBoundingClientRect().width - wide) < 1, "…the same width on every tab (" + tab.replace("accountTab", "") + ")");
    }
    check($("accountPaneAccount").hidden && $("accountPaneHelp").hidden && getComputedStyle($("accountPaneAccount")).display === "none", "…and the hidden tabs stay hidden");
    // Dark
    pick("#accountPaneSettings .settingChoices button", "dark");
    check(document.documentElement.dataset.theme === "dark" && localStorage.getItem("sunrise-theme") === "dark", "Dark: straight away");
    pick("#accountPaneSettings .settingChoices button", "device");
    check(localStorage.getItem("sunrise-theme") === null, "Like my device");
    pick("#accountPaneSettings .settingChoices button", "light");
    // Main colour
    const before = css(document.documentElement, "--sr-coral");
    pick("#accountPaneSettings .settingSwatches .swatch", "#2f9e44");
    const green = css(document.documentElement, "--sr-coral");
    check(green !== before && /hsl|rgb/.test(green), "pick green: the main colour changes (" + before + " → " + green + ")");
    check(JSON.parse(localStorage.getItem("sunrise-look")).accent === "#2f9e44", "…kept on this device");
    check($("accountPaneSettings").querySelector('.settingSwatches .swatch.on[data-value="#2f9e44"]'), "…and shows as picked");
    // Chat look: open a chat with a message of mine
    $("accountDialog").close();
    const bob = addUser("bob", "bob@drawlab.invalid", "password2");
    FB.me = userBy((u) => u.username === "sam");
    FB.friendships.push({ requester: FB.me.id, addressee: bob.id, status: "accepted" }); await refreshFriends(); people[bob.id] = { id: bob.id, username: "bob", display_name: "bob", avatar: null };
    await openApp("chat"); await wait(100);
    const chatId = await Server.startDirectChat(bob.id); await refreshChats(); await openChat(chatId); await wait(100);
    fill("messageInput", "hello"); submit("messageForm"); await wait(300);
    const bubble = document.querySelector(".mine .bubble");
    check(bubble && /rgb\(2\d\d, 2\d\d, 2\d\d\)/.test(getComputedStyle(bubble).backgroundColor) && getComputedStyle(bubble).backgroundColor !== "rgb(235, 229, 255)", "your messages follow the main colour (" + getComputedStyle(bubble).backgroundColor + ")");
    changeLook("bubble", "#1c7ed6");
    const blue = getComputedStyle(bubble).backgroundColor;
    check(/rgb\((\d+), (\d+), (\d+)\)/.test(blue) && +blue.match(/\d+/g)[2] > +blue.match(/\d+/g)[0], "…or a colour of their own (blue: " + blue + ")");
    const sizeBefore = parseFloat(getComputedStyle(bubble).fontSize);
    changeLook("chatText", "huge");
    check(parseFloat(getComputedStyle(bubble).fontSize) === 20 && sizeBefore < 20, "text size Extra large: 20px (was " + sizeBefore + "px)");
    changeLook("chatBack", "dots");
    check(/radial-gradient/.test(getComputedStyle($("messageList")).backgroundImage), "background: dots");
    changeLook("chatBack", "night");
    check(/linear-gradient/.test(getComputedStyle($("messageList")).backgroundImage), "background: night sky");
    // Feel
    changeLook("motion", "calm");
    check(document.documentElement.classList.contains("calmMotion") && getComputedStyle($("messageList")).transitionDuration === "0s", "animations off: calm");
    changeLook("popups", false);
    // (Games: a page without the chat on it. Home shows the open chat on
    // wide screens, so no note is needed there)
    await openApp("games"); await wait(100);
    alertNewMessage({ id: 99, chat_id: chatId, sender: bob.id, body: "psst" });
    check(!$("messageToast") || !$("messageToast").classList.contains("show"), "pop-ups off: no note for new messages");
    changeLook("popups", true);
    alertNewMessage({ id: 98, chat_id: chatId, sender: bob.id, body: "psst" });
    check($("messageToast") && $("messageToast").classList.contains("show"), "pop-ups on: the note is back");
    // Reset
    openAccountDialog(); showAccountTab("Settings"); await wait(50);
    $("resetLookButton").click(); await wait(50);
    check(JSON.parse(localStorage.getItem("sunrise-look")).theme === "device", "reset: light or dark goes back to 'Like my device' too");
    changeLook("theme", "light"); // (the test machine's device is dark: check the light colours)
    check(JSON.parse(localStorage.getItem("sunrise-look")).accent === "#7860d8" && !document.documentElement.classList.contains("calmMotion") && css(document.documentElement, "--sr-coral").toLowerCase() === "#7860d8", "Back to how Sunrise started: everything as it was");
    $("accountDialog").close();
    await openApp("chat"); await wait(100);
    const again = document.querySelector(".mine .bubble");
    check(again && getComputedStyle(again).backgroundColor === "rgb(235, 229, 255)" && parseFloat(getComputedStyle(again).fontSize) === sizeBefore, "…your messages' colour and size too");
    // ----- Sounds: one sound player, switched on by the first tap (iPhones need that) -----
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const player = sunriseAudio();
    check(player && player === sunriseAudio(), "one sound player for all of Sunrise's sounds");
    lastDing = 0; messageDing();
    check(sunriseAudio() === player && player.state !== "closed", "the message ding uses it (and doesn't close it)");
    startRingtone(true); stopRingtone();
    check(sunriseAudio() === player && player.state !== "closed", "the ringtone uses it too");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();

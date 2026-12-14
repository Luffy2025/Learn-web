// Every window has one of three sizes (small 440, medium 620, large 900)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    // (make the ones Sunrise only builds when they're first needed)
    openHelp(); $("helpDialog").close();
    openNews(); $("newsDialog").close();
    openShareSite(); $("shareSiteDialog").close();
    const sizes = { small: 440, medium: 620, large: 900 };
    const want = {
      clearDialog: "small", deleteDrawingDialog: "small", moveDialog: "small", groupDialog: "small", sendChatDialog: "small", adjustDialog: "small", shareDialog: "small", shareSiteDialog: "small",
      exportDialog: "medium", sizeDialog: "medium", historyDialog: "medium", newsDialog: "medium", badgeDialog: "medium", shortcutDialog: "medium", paletteDialog: "medium", profileDialog: "medium", artViewDialog: "medium", saveAllDialog: "small", binDialog: "medium", feedPostDialog: "medium", feedPickDialog: "medium", artBookDialog: "medium", chatPhotoDialog: "large",
      accountDialog: "large", helpDialog: "large", timelapseDialog: "large", photoDialog: "large",
    };
    const wrong = [];
    for (const [id, size] of Object.entries(want)) {
      const d = $(id);
      if (!d) { wrong.push(id + " (missing)"); continue; }
      d.showModal();
      const w = Math.round(d.getBoundingClientRect().width);
      if (Math.abs(w - sizes[size]) > 1) wrong.push(id + " " + w + " (want " + sizes[size] + ")");
      d.close();
    }
    check(wrong.length === 0, "every window is small (440), medium (620) or large (900) on a computer" + (wrong.length ? ": " + wrong.join(", ") : ""));
    const all = [...document.querySelectorAll("dialog")];
    const notSized = all.filter((d) => d.id && !(d.id in want) && !["askDialog", "reportDialog", "safetyDialog", "weeklyDialog", "layerSettings"].includes(d.id)).map((d) => d.id);
    check(notSized.length === 0, "no window is left with its own size" + (notSized.length ? ": " + notSized.join(", ") : ""));
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();

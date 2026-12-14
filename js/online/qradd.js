// Add a friend with a QR code (like Snapchat's)
//
// Chat → Friends → My QR code: a code that's a link to Sunrise with your
// username in it (…/hello?add=sam). A friend points their phone camera at
// it: Sunrise opens and asks "Send Sam a friend request?". Where the
// browser can read codes itself (Chrome on Android, for one), "Scan a
// friend's code" uses the camera inside Sunrise.

// A link that adds you
function addMeLink(username) {
  return sunriseHome + "?add=" + encodeURIComponent(username); // (config.js)
}

// Opened from someone's code? Keep their name until you've logged in
(function () {
  const wanted = new URLSearchParams(location.search).get("add");
  if (!wanted) return;
  try {
    sessionStorage.setItem("sunrise-add-friend", wanted.toLowerCase().slice(0, 30));
  } catch (problem) {
    // (fine)
  }
  // (take it out of the address, so reloading doesn't ask again)
  const url = new URL(location.href);
  url.searchParams.delete("add");
  history.replaceState(null, "", url.pathname + url.search + url.hash);
})();
// After logging in (accounts.js): ask
async function handleAddLink() {
  let name = null;
  try {
    name = sessionStorage.getItem("sunrise-add-friend");
    sessionStorage.removeItem("sunrise-add-friend");
  } catch (problem) {
    return;
  }
  if (!name || !/^[a-z0-9_]{1,30}$/.test(name) || !currentUser) return;
  if (name === String(currentUser.username || "").toLowerCase()) return tellUser("That's your own code!", { words: "Show it to a friend: they scan it to add you." });
  await addByCode(name);
}
async function addByCode(name) {
  const sure = await askYesNo("Send @" + name + " a friend request?", { words: "From their Sunrise code.", yes: "Send request" });
  if (!sure) return;
  let result;
  try {
    result = await Server.sendFriendRequest(name);
  } catch (problem) {
    tellUser("Couldn't send it", { words: friendlyError(problem) });
    return;
  }
  tellUser(
    {
      sent: "Request sent!",
      accepted: "You're friends now!",
      already: "You've already asked them, or you're friends.",
      "not-found": "Nobody has that username.",
      "not-allowed": "They aren't taking friend requests right now.",
      yourself: "That's you!",
      blocked: "You blocked them. Unblock them first.",
      "too-many": "You've sent lots of requests. Try again later.",
    }[result] || "Done.",
    { words: result === "sent" ? "@" + name + " will see it in their Friends tab." : "" },
  );
  refreshFriends();
}

// ----- My QR code (Chat → Friends) -----
function openMyCode() {
  let dialog = document.getElementById("myCodeDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "myCodeDialog";
    dialog.setAttribute("aria-labelledby", "myCodeTitle");
    dialog.innerHTML =
      '<h3 id="myCodeTitle"></h3>' +
      '<p class="binWords">A friend points their phone camera at it to add you.</p>' +
      '<img id="myCodeImage" class="myCodeImage" alt="" />' +
      '<p id="myCodeName" class="myCodeName"></p>' +
      '<div class="binButtons"><button type="button" id="myCodeScan"></button><button type="button" id="myCodeClose">Close</button></div>' +
      '<video id="myCodeVideo" class="myCodeVideo" playsinline muted hidden></video>' +
      '<p id="myCodeNote" class="profileMessage" role="status"></p>';
    setIconLabel(dialog.querySelector("#myCodeTitle"), "qr-code", "My Sunrise code");
    setIconLabel(dialog.querySelector("#myCodeScan"), "camera", "Scan a friend's code");
    dialog.querySelector("#myCodeClose").addEventListener("click", () => dialog.close());
    dialog.querySelector("#myCodeScan").addEventListener("click", scanFriendCode);
    dialog.addEventListener("close", stopScanning);
    document.body.appendChild(dialog);
  }
  const username = String(currentUser.username || "").toLowerCase();
  dialog.querySelector("#myCodeImage").src = "data:image/svg+xml," + encodeURIComponent(shareSiteQrSvg(addMeLink(username), 8)); // (sharesite.js)
  dialog.querySelector("#myCodeImage").alt = "A QR code that adds @" + username + " as a friend";
  dialog.querySelector("#myCodeName").textContent = currentUser.displayName + " · @" + username;
  dialog.querySelector("#myCodeScan").hidden = !("BarcodeDetector" in window);
  dialog.querySelector("#myCodeNote").textContent = "";
  if (!dialog.open) dialog.showModal();
}
let scanStream = null;
async function scanFriendCode() {
  const dialog = document.getElementById("myCodeDialog");
  const video = dialog.querySelector("#myCodeVideo");
  const note = dialog.querySelector("#myCodeNote");
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
  } catch (problem) {
    note.textContent = "Sunrise can't use the camera. Use your phone's camera app instead: point it at their code.";
    return;
  }
  video.srcObject = scanStream;
  video.hidden = false;
  await video.play();
  note.textContent = "Point the camera at your friend's code…";
  const detector = new BarcodeDetector({ formats: ["qr_code"] });
  const look = async function () {
    if (!scanStream) return;
    try {
      const found = await detector.detect(video);
      for (const code of found) {
        const name = new URL(code.rawValue).searchParams.get("add");
        if (name) {
          stopScanning();
          dialog.close();
          await addByCode(name.toLowerCase());
          return;
        }
      }
    } catch (problem) {
      // (not a Sunrise code: keep looking)
    }
    setTimeout(look, 300);
  };
  look();
}
function stopScanning() {
  if (scanStream) for (const track of scanStream.getTracks()) track.stop();
  scanStream = null;
  const video = document.getElementById("myCodeVideo");
  if (video) video.hidden = true;
}

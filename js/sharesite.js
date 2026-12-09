// Share Sunrise: a QR code friends can scan with their phone camera to
// open Sunrise, the link to copy, and a poster to print or send.
// (The QR code is a picture in icons/: sunrise-qr.svg, and the poster is
// icons/sunrise-qr-poster.png. If the address ever changes, make new ones.)

const siteAddress = "https://luffy2025.github.io/Learn-web/";

function openShareSite() {
  let dialog = document.getElementById("shareSiteDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "shareSiteDialog";
    dialog.innerHTML =
      '<button type="button" class="shareSiteClose" aria-label="Close"></button>' +
      "<h3></h3>" +
      '<p class="shareSiteWords">Friends can point their phone camera at this code to open Sunrise.</p>' +
      '<img class="shareSiteQr" alt="QR code for Sunrise" width="240" height="240" />' +
      '<div class="shareSiteLink"><span></span><button type="button" class="shareSiteCopy"></button></div>' +
      '<div class="shareSiteButtons">' +
      '<a class="shareSitePoster" download="sunrise-qr-poster.png"></a>' +
      '<button type="button" class="shareSiteSend"></button>' +
      "</div>";
    setIconLabel(dialog.querySelector("h3"), "qr-code", "Share Sunrise");
    setIconLabel(dialog.querySelector(".shareSiteClose"), "x");
    dialog.querySelector(".shareSiteQr").src = "icons/sunrise-qr.svg";
    dialog.querySelector(".shareSiteLink span").textContent = siteAddress.replace("https://", "");
    const copy = dialog.querySelector(".shareSiteCopy");
    setIconLabel(copy, "copy", "Copy link");
    copy.addEventListener("click", async function () {
      try {
        await navigator.clipboard.writeText(siteAddress);
      } catch (problem) {
        // (older browsers: select it and copy the old way)
        const box = document.createElement("textarea");
        box.value = siteAddress;
        document.body.appendChild(box);
        box.select();
        document.execCommand("copy");
        box.remove();
      }
      setIconLabel(copy, "check", "Copied!");
      setTimeout(() => setIconLabel(copy, "copy", "Copy link"), 1800);
    });
    const poster = dialog.querySelector(".shareSitePoster");
    poster.href = "icons/sunrise-qr-poster.png";
    setIconLabel(poster, "download", "Poster to print");
    // Phones: send it with the phone's own Share (WhatsApp, Messages…)
    const send = dialog.querySelector(".shareSiteSend");
    setIconLabel(send, "share-2", "Send the link");
    send.style.display = navigator.share ? "" : "none";
    send.addEventListener("click", function () {
      navigator.share({ title: "Sunrise", text: "Draw, chat and play with me on Sunrise!", url: siteAddress }).catch(function () {
        // (closed without sharing)
      });
    });
    dialog.querySelector(".shareSiteClose").addEventListener("click", () => dialog.close());
    // Clicking the grey part outside closes it
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    document.body.appendChild(dialog);
  }
  if (!dialog.open) dialog.showModal();
}

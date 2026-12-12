// Share Sunrise: a QR code friends can scan with their phone camera to
// open Sunrise, the link to copy, and a poster to print or send.
// The address comes from js/config.js (sunriseHome): change it there, and
// the QR code, the link and the poster all follow (they're made here, from
// the address, with the QR code library in js/vendor/qrcode.js).

const siteAddress = sunriseHome; // (config.js)

// The QR code: which squares are dark (a list of rows), with a quiet edge
// of 4 squares round it, as the QR rules ask
function shareSiteSquares(address) {
  const code = qrcode(0, "M"); // (0: as small as fits. M: still reads if a bit is smudged)
  code.addData(address);
  code.make();
  const n = code.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) {
    const row = [];
    for (let c = 0; c < n; c++) row.push(code.isDark(r, c));
    rows.push(row);
  }
  return rows;
}
// …as a picture (SVG), each square `size` pixels, in Sunrise's dark colour
function shareSiteQrSvg(address, size) {
  const rows = shareSiteSquares(address);
  const edge = 4;
  const side = rows.length + edge * 2;
  let path = "";
  rows.forEach(function (row, r) {
    row.forEach(function (dark, c) {
      if (dark) path += "M" + (c + edge) + " " + (r + edge) + "h1v1h-1z";
    });
  });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + side * size + '" height="' + side * size + '" viewBox="0 0 ' + side + " " + side + '" shape-rendering="crispEdges">' +
    "<title>Scan to open Sunrise</title>" +
    '<rect width="' + side + '" height="' + side + '" fill="#fff"/>' +
    '<path fill="#26273d" d="' + path + '"/></svg>'
  );
}

// The poster (A4, 1240 × 1754): Sunrise's name, the QR code, and the
// address under it. Made on the spot, so it's always the address above
async function makeSharePoster() {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const p = canvas.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, W, H);
  const sky = p.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, "#e8defe");
  sky.addColorStop(1, "#fde6da");
  p.fillStyle = sky;
  p.fillRect(0, 0, W, 420);
  const font = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
  p.textAlign = "center";
  p.fillStyle = "#26273d";
  p.font = "700 118px " + font;
  p.fillText("sunrise.", W / 2, 245);
  p.fillStyle = "#5b3fc4";
  p.font = "400 47px " + font;
  p.fillText("Draw, chat and play with your friends", W / 2, 345);
  // The QR code, square by square (sharp edges)
  const rows = shareSiteSquares(siteAddress);
  const edge = 4;
  const square = Math.floor(740 / (rows.length + edge * 2));
  const size = square * (rows.length + edge * 2);
  const left = Math.round((W - size) / 2);
  const top = 540 + Math.round((740 - size) / 2);
  p.fillStyle = "#26273d";
  rows.forEach(function (row, r) {
    row.forEach(function (dark, c) {
      if (dark) p.fillRect(left + (c + edge) * square, top + (r + edge) * square, square, square);
    });
  });
  p.fillStyle = "#26273d";
  p.font = "700 39px " + font;
  p.fillText("Point your phone camera here", W / 2, 1418);
  p.fillStyle = "#7a7b94";
  p.font = "400 47px " + font;
  p.fillText(siteAddress.replace(/^https:\/\//, ""), W / 2, 1510);
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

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
      '<button type="button" class="shareSitePoster"></button>' +
      '<button type="button" class="shareSiteSend"></button>' +
      "</div>";
    setIconLabel(dialog.querySelector("h3"), "qr-code", "Share Sunrise");
    setIconLabel(dialog.querySelector(".shareSiteClose"), "x");
    dialog.querySelector(".shareSiteQr").src = "data:image/svg+xml," + encodeURIComponent(shareSiteQrSvg(siteAddress, 8));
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
    setIconLabel(poster, "download", "Poster to print");
    poster.title = "A poster with the QR code, to print or send (a picture)";
    poster.addEventListener("click", async function () {
      poster.disabled = true;
      try {
        downloadFile(await makeSharePoster(), "sunrise-qr-poster.png"); // (export.js)
      } finally {
        poster.disabled = false;
      }
    });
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

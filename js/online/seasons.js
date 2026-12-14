// Seasonal themes: around Christmas, Halloween, Valentine's Day and New
// Year, Sunrise has a little extra for that time (on this device's date):
//   * a note on the Home page saying what's on
//   * the daily challenge comes from the season's ideas
//   * its colouring pages, first under Colouring pages
//   * its stickers, first in Insert → Stickers
// Afterwards it all goes away by itself.

const seasons = [
  {
    id: "christmas",
    name: "Christmas",
    from: "12-01",
    to: "12-31",
    icon: "tree-pine",
    words: ["a Christmas tree", "a snowman", "Santa's sleigh", "presents under the tree", "a gingerbread house", "a reindeer", "a snowy village", "an elf at work"],
    stickers: ["🎄", "⛄", "🎅", "🎁", "❄️", "🦌", "🔔", "⭐"],
    pages: [
      {
        id: "xmas-tree",
        title: "Christmas tree",
        draw(o) {
          o.shape([[50, 8], [72, 40], [28, 40]]); // the tree, in three parts
          o.shape([[50, 26], [78, 62], [22, 62]]);
          o.shape([[50, 44], [84, 84], [16, 84]]);
          o.rect(44, 84, 12, 10); // trunk
          o.circle(40, 52, 3.5); // baubles
          o.circle(60, 70, 3.5);
          o.circle(36, 74, 3.5);
          o.circle(58, 36, 3);
          o.shape([[50, 2], [53, 8], [47, 8]]); // star
        },
      },
      {
        id: "snowman",
        title: "Snowman",
        draw(o) {
          o.circle(50, 70, 22); // body
          o.circle(50, 34, 15); // head
          o.rect(38, 10, 24, 10); // hat
          o.line(32, 20, 68, 20);
          o.circle(45, 31, 2); // eyes
          o.circle(55, 31, 2);
          o.shape([[50, 36], [60, 39], [50, 40]]); // carrot nose
          o.circle(50, 62, 2.5); // buttons
          o.circle(50, 72, 2.5);
          o.line(29, 62, 12, 48); // arms
          o.line(71, 62, 88, 48);
        },
      },
    ],
  },
  {
    id: "halloween",
    name: "Halloween",
    from: "10-15",
    to: "10-31",
    icon: "moon",
    words: ["a pumpkin with a funny face", "a friendly ghost", "a haunted house", "a witch's hat", "a black cat", "a bat in the moonlight"],
    stickers: ["🎃", "👻", "🦇", "🕷️", "🍬", "🧙", "🌕", "🕸️"],
    pages: [
      {
        id: "pumpkin",
        title: "Pumpkin",
        draw(o) {
          o.ellipse(50, 58, 36, 28); // the pumpkin
          o.ellipse(50, 58, 14, 28);
          o.path((p, X, Y) => { p.moveTo(X(48), Y(30)); p.lineTo(X(46), Y(16)); p.lineTo(X(54), Y(16)); p.lineTo(X(52), Y(30)); }); // stalk
          o.shape([[34, 50], [42, 44], [42, 54]]); // eyes
          o.shape([[66, 50], [58, 44], [58, 54]]);
          o.path((p, X, Y) => { p.moveTo(X(32), Y(66)); p.lineTo(X(40), Y(72)); p.lineTo(X(46), Y(66)); p.lineTo(X(54), Y(72)); p.lineTo(X(60), Y(66)); p.lineTo(X(68), Y(70)); p.lineTo(X(60), Y(78)); p.lineTo(X(40), Y(78)); p.closePath(); }); // mouth
        },
      },
      {
        id: "ghost",
        title: "Ghost",
        draw(o) {
          o.path((p, X, Y) => {
            p.moveTo(X(26), Y(86));
            p.lineTo(X(26), Y(40));
            p.quadraticCurveTo(X(26), Y(10), X(50), Y(10));
            p.quadraticCurveTo(X(74), Y(10), X(74), Y(40));
            p.lineTo(X(74), Y(86));
            p.lineTo(X(66), Y(78));
            p.lineTo(X(58), Y(86));
            p.lineTo(X(50), Y(78));
            p.lineTo(X(42), Y(86));
            p.lineTo(X(34), Y(78));
            p.closePath();
          });
          o.ellipse(42, 38, 4, 6); // eyes
          o.ellipse(58, 38, 4, 6);
          o.ellipse(50, 54, 6, 4); // "boo!"
        },
      },
    ],
  },
  {
    id: "valentines",
    name: "Valentine's Day",
    from: "02-01",
    to: "02-14",
    icon: "heart",
    words: ["a heart full of flowers", "a card for someone you love", "two birds in a tree", "a teddy bear with a heart", "a box of chocolates"],
    stickers: ["❤️", "💌", "💝", "🌹", "💕", "🧸", "🍫", "💐"],
    pages: [
      {
        id: "hearts",
        title: "Hearts",
        draw(o) {
          const heart = (x, y, s) =>
            o.path((p, X, Y) => {
              p.moveTo(X(x), Y(y + s * 0.9));
              p.bezierCurveTo(X(x - s * 1.2), Y(y + s * 0.2), X(x - s * 0.7), Y(y - s * 0.8), X(x), Y(y - s * 0.2));
              p.bezierCurveTo(X(x + s * 0.7), Y(y - s * 0.8), X(x + s * 1.2), Y(y + s * 0.2), X(x), Y(y + s * 0.9));
            });
          heart(50, 50, 30);
          heart(50, 52, 14);
          heart(18, 20, 9);
          heart(82, 22, 9);
          heart(16, 82, 8);
          heart(84, 80, 8);
        },
      },
    ],
  },
  {
    id: "newyear",
    name: "New Year",
    from: "01-01",
    to: "01-07",
    icon: "party-popper",
    words: ["fireworks over the city", "your wish for this year", "a party hat", "a clock at midnight", "confetti everywhere"],
    stickers: ["🎆", "🎉", "🥳", "✨", "🕛", "🎊", "🎇", "🥂"],
    pages: [
      {
        id: "fireworks",
        title: "Fireworks",
        draw(o) {
          for (const [x, y, r] of [[30, 30, 16], [70, 26, 13], [52, 58, 18]]) {
            o.circle(x, y, 3);
            for (let i = 0; i < 10; i++) {
              const a = (i * Math.PI) / 5;
              o.line(x + Math.cos(a) * (r * 0.35), y + Math.sin(a) * (r * 0.35), x + Math.cos(a) * r, y + Math.sin(a) * r);
            }
          }
          o.line(6, 94, 94, 94); // the ground, and houses
          o.rect(12, 80, 16, 14);
          o.shape([[10, 80], [20, 72], [30, 80]]);
          o.rect(70, 76, 18, 18);
          o.shape([[68, 76], [79, 66], [90, 76]]);
        },
      },
    ],
  },
];

// The season on a day (or null): from and to are "MM-DD", both included
function seasonNow(date) {
  const d = date || new Date();
  const today = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  return seasons.find((s) => today >= s.from && today <= s.to) || null;
}

// The note on the Home page (above today's challenge)
function showSeasonBanner() {
  const season = seasonNow();
  let banner = document.getElementById("seasonBanner");
  if (!season) {
    if (banner) banner.remove();
    return;
  }
  const bar = document.getElementById("funBar");
  if (!bar) return;
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "seasonBanner";
    banner.setAttribute("role", "note");
    bar.parentElement.insertBefore(banner, bar);
  }
  banner.className = "seasonBanner season-" + season.id;
  banner.textContent = "";
  const icon = document.createElement("span");
  icon.className = "seasonIcon";
  icon.appendChild(iconElement(season.icon));
  const words = document.createElement("div");
  const title = document.createElement("b");
  title.textContent = "It's " + season.name + " time!";
  const more = document.createElement("small");
  more.textContent = "The daily challenge is " + season.name + "-themed, and there are " + season.name + " colouring pages and stickers. Only until " + new Date(new Date().getFullYear() + "-" + season.to + "T12:00:00").toLocaleDateString([], { day: "numeric", month: "long" }) + ".";
  words.append(title, more);
  banner.append(icon, words);
}

// Its colouring pages and stickers (when Sunrise opens in the season)
function addSeasonThings() {
  const season = seasonNow();
  if (!season) return;
  // Colouring pages, first in the list (colouring.js)
  const list = document.getElementById("colouringList");
  for (const page of season.pages.slice().reverse()) {
    if (document.getElementById("colouring-" + page.id)) continue;
    const card = document.createElement("button");
    card.type = "button";
    card.id = "colouring-" + page.id;
    card.className = "colouringCard seasonPage";
    card.title = "Colour in a " + page.title.toLowerCase() + " (" + season.name + ")";
    const preview = document.createElement("canvas");
    preview.width = 220;
    preview.height = 150;
    const p = preview.getContext("2d");
    p.fillStyle = "white";
    p.fillRect(0, 0, preview.width, preview.height);
    drawColouringPage(page, p, preview.width, preview.height);
    const name = document.createElement("span");
    name.textContent = page.title;
    const tag = document.createElement("small");
    tag.className = "seasonTag";
    tag.textContent = season.name;
    name.appendChild(tag);
    card.append(preview, name);
    card.addEventListener("click", () => startColouringPage(page));
    list.insertBefore(card, list.firstChild);
  }
  // Stickers, first in Insert → Stickers (photos.js)
  const stickerList = document.getElementById("stickerList");
  for (const emoji of season.stickers.slice().reverse()) {
    const button = document.createElement("button");
    button.textContent = emoji;
    button.title = season.name + " sticker";
    button.className = "seasonSticker";
    button.style.fontSize = "22px"; // (like the other stickers: photos.js)
    button.style.padding = "0 4px";
    button.addEventListener("click", () => startPlacing("sticker:" + emoji));
    stickerList.insertBefore(button, stickerList.firstChild);
  }
}
addSeasonThings();

// Text effects: an outline, a shadow and curved text (and more fonts)

// ===== Text effects =====
// A text box can have:
//   an outline: a coloured edge round every letter (item.dataset.textOutline
//     = how thick, 0 = none; textOutlineColour = its colour). (Not the same
//     as "Text thickness", which makes letters fatter in their own colour)
//   a shadow: a soft drop shadow (item.dataset.textShadow = its colour, or "")
//   a curve: the text bends into an arch (item.dataset.curve: -100 to 100;
//     more than 0 bends up like a rainbow, less than 0 down like a smile)
// While you type in a curved box, it's straight (easier to edit).

function textEffectsOf(item) {
  return {
    outline: Number(item.dataset.textOutline || 0),
    outlineColour: item.dataset.textOutlineColour || "#000000",
    shadow: item.dataset.textShadow || "",
    curve: Number(item.dataset.curve || 0),
  };
}
function hasTextEffects(item) {
  const fx = textEffectsOf(item);
  return fx.outline > 0 || fx.shadow !== "" || fx.curve !== 0;
}

// Every letter, with its own font and colour (different words can have
// different ones), and how wide it is
function textGlyphs(item) {
  const text = item.querySelector(".textInside");
  const size = Number(item.dataset.size);
  const measurer = document.createElement("canvas").getContext("2d");
  const glyphs = [];
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const piece = walker.currentNode;
    const look = getComputedStyle(piece.parentElement);
    const font = look.fontStyle + " " + look.fontWeight + " " + size + "px " + look.fontFamily;
    measurer.font = font;
    for (const ch of piece.textContent) {
      glyphs.push({
        ch,
        font,
        family: look.fontFamily,
        weight: look.fontWeight,
        style: look.fontStyle,
        colour: look.color,
        thickness: parseFloat(look.webkitTextStrokeWidth) || 0,
        width: measurer.measureText(ch).width,
      });
    }
  }
  return glyphs;
}

// Where each letter goes, inside the box (x, y = its baseline, angle in
// radians). Straight text: along a line. Curved: round an arc, centred
// in the box
function glyphPlaces(item, glyphs) {
  const text = item.querySelector(".textInside");
  const size = Number(item.dataset.size);
  const box = getComputedStyle(text);
  const outline = parseFloat(box.borderLeftWidth) || 0;
  const padLeft = parseFloat(box.paddingLeft) || 2;
  const padTop = parseFloat(box.paddingTop) || 2;
  const measurer = document.createElement("canvas").getContext("2d");
  measurer.font = glyphs.length ? glyphs[0].font : size + "px Arial";
  const ascent = measurer.measureText("Hg").fontBoundingBoxAscent || size * 0.8;
  const baseline = outline + padTop + 0.1 * size + ascent;
  const total = glyphs.reduce((s, g) => s + g.width, 0);
  const curve = textEffectsOf(item).curve;
  const places = [];
  if (curve === 0 || total === 0) {
    let x = outline + padLeft;
    for (const g of glyphs) {
      places.push({ x: x + g.width / 2, y: baseline, angle: 0 });
      x += g.width;
    }
    return places;
  }
  // Round an arc: the bigger the curve, the more of a circle it makes
  const sweep = (Math.abs(curve) / 100) * Math.PI * 1.75;
  const radius = total / sweep;
  const middle = outline + padLeft + total / 2;
  const up = curve > 0;
  // (an arch's middle sits on the line; a smile's ends do)
  const centreY = up ? baseline + radius : baseline - radius;
  let along = -total / 2;
  for (const g of glyphs) {
    const a = (along + g.width / 2) / radius; // the angle of this letter's middle
    places.push(
      up
        ? { x: middle + radius * Math.sin(a), y: centreY - radius * Math.cos(a), angle: a }
        : { x: middle + radius * Math.sin(a), y: centreY + radius * Math.cos(a), angle: -a },
    );
    along += g.width;
  }
  return places;
}

// ----- On the screen -----
const svgNS = "http://www.w3.org/2000/svg";
function applyTextEffects(item) {
  const text = item.querySelector(".textInside");
  if (!text) return;
  const fx = textEffectsOf(item);
  const size = Number(item.dataset.size);
  // Outline and shadow: text-shadow (the outline is the letters' shadow
  // in 16 directions)
  const shadows = [];
  if (fx.shadow) shadows.push(Math.max(2, size * 0.06) + "px " + Math.max(2, size * 0.06) + "px " + size * 0.1 + "px " + fx.shadow);
  if (fx.outline > 0)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      shadows.push((Math.cos(a) * fx.outline).toFixed(2) + "px " + (Math.sin(a) * fx.outline).toFixed(2) + "px 0 " + fx.outlineColour);
    }
  // (the outline goes nearest the letters, the shadow behind it)
  text.style.textShadow = shadows.reverse().join(", ");
  // Curved: show the letters round an arc (on a layer over the box), and
  // hide the straight ones, unless you're typing in it
  let layer = item.querySelector(".curvedText");
  const typing = document.activeElement === text;
  if (fx.curve === 0 || typing) {
    if (layer) layer.remove();
    text.style.opacity = "";
    return;
  }
  if (!layer) {
    layer = document.createElementNS(svgNS, "svg");
    layer.setAttribute("class", "curvedText");
    layer.style.cssText = "position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none";
    item.appendChild(layer);
  }
  layer.setAttribute("width", 1);
  layer.setAttribute("height", 1);
  layer.innerHTML = glyphsSvg(item, 0, 0);
  text.style.opacity = "0";
}
// The curved letters as SVG (dx, dy: where the box is)
function glyphsSvg(item, dx, dy) {
  const fx = textEffectsOf(item);
  const size = Number(item.dataset.size);
  const glyphs = textGlyphs(item);
  const places = glyphPlaces(item, glyphs);
  let out = "";
  const shadowFilter = fx.shadow
    ? ' style="filter: drop-shadow(' + Math.max(2, size * 0.06) + "px " + Math.max(2, size * 0.06) + "px " + size * 0.05 + "px " + svgSafe(fx.shadow) + ')"'
    : "";
  out += "<g" + shadowFilter + ">";
  glyphs.forEach(function (g, i) {
    const p = places[i];
    const x = (dx + p.x).toFixed(2);
    const y = (dy + p.y).toFixed(2);
    const common =
      ' x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-family="' + svgSafe(g.family) +
      '" font-weight="' + svgSafe(g.weight) + '" font-style="' + svgSafe(g.style) +
      '" transform="rotate(' + ((p.angle * 180) / Math.PI).toFixed(2) + " " + x + " " + y + ')"';
    const letter = svgSafe(g.ch);
    if (fx.outline > 0)
      out += "<text" + common + ' fill="' + svgSafe(fx.outlineColour) + '" stroke="' + svgSafe(fx.outlineColour) + '" stroke-width="' + (fx.outline * 2 + g.thickness) + '" stroke-linejoin="round">' + letter + "</text>";
    out +=
      "<text" + common + ' fill="' + svgSafe(g.colour) + '"' +
      (g.thickness > 0 ? ' stroke="' + svgSafe(g.colour) + '" stroke-width="' + g.thickness + '" stroke-linejoin="round" paint-order="stroke fill"' : "") +
      ">" + letter + "</text>";
  });
  return out + "</g>";
}
// Typing in a curved box shows it straight; stopping shows the curve again
document.addEventListener("focusin", function (event) {
  const item = event.target.closest && event.target.closest(".canvasItem");
  if (item && event.target.classList.contains("textInside")) applyTextEffects(item);
});
document.addEventListener("focusout", function (event) {
  const item = event.target.closest && event.target.closest(".canvasItem");
  if (item && event.target.classList.contains("textInside")) setTimeout(() => applyTextEffects(item), 0);
});
// After any change (font, colour, size, words…), redraw boxes with effects
function refreshTextEffects() {
  for (const item of document.querySelectorAll(".canvasItem")) if (item.querySelector(".textInside") && hasTextEffects(item)) applyTextEffects(item);
}

// ----- In saved pictures -----
// Paint the letters (with their outline and shadow, straight or curved)
// onto a canvas. boxX, boxY: the box's top left on the canvas
function drawTextEffectsOnto(p, item, boxX, boxY) {
  const fx = textEffectsOf(item);
  const size = Number(item.dataset.size);
  const glyphs = textGlyphs(item);
  const places = glyphPlaces(item, glyphs);
  const each = function (draw) {
    glyphs.forEach(function (g, i) {
      p.save();
      p.translate(boxX + places[i].x, boxY + places[i].y);
      p.rotate(places[i].angle);
      p.font = g.font;
      p.textAlign = "center";
      p.textBaseline = "alphabetic";
      draw(g);
      p.restore();
    });
  };
  // 1. the shadow (letters drawn in the shadow colour, blurred and moved)
  if (fx.shadow) {
    p.save();
    p.shadowColor = fx.shadow;
    p.shadowBlur = size * 0.1;
    p.shadowOffsetX = Math.max(2, size * 0.06);
    p.shadowOffsetY = Math.max(2, size * 0.06);
    each(function (g) {
      p.fillStyle = fx.outline > 0 ? fx.outlineColour : g.colour;
      if (fx.outline > 0) {
        p.strokeStyle = fx.outlineColour;
        p.lineWidth = fx.outline * 2 + g.thickness;
        p.lineJoin = "round";
        p.strokeText(g.ch, 0, 0);
      }
      p.fillText(g.ch, 0, 0);
    });
    p.restore();
  }
  // 2. the outline
  if (fx.outline > 0)
    each(function (g) {
      p.strokeStyle = fx.outlineColour;
      p.lineWidth = fx.outline * 2 + g.thickness;
      p.lineJoin = "round";
      p.strokeText(g.ch, 0, 0);
    });
  // 3. the letters (with their thickness)
  each(function (g) {
    if (g.thickness > 0) {
      p.strokeStyle = g.colour;
      p.lineWidth = g.thickness;
      p.lineJoin = "round";
      p.strokeText(g.ch, 0, 0);
    }
    p.fillStyle = g.colour;
    p.fillText(g.ch, 0, 0);
  });
}

// ----- The Properties panel -----
function showTextEffects() {
  if (!selectedItem || !selectedItem.querySelector(".textInside")) return;
  const fx = textEffectsOf(selectedItem);
  document.getElementById("textOutlineOn").checked = fx.outline > 0;
  document.getElementById("textOutlineWidth").value = fx.outline || 3;
  document.getElementById("textOutlineColour").value = fx.outlineColour;
  document.getElementById("textShadowOn").checked = fx.shadow !== "";
  if (fx.shadow) document.getElementById("textShadowColour").value = fx.shadow;
  document.getElementById("textCurve").value = fx.curve;
  document.getElementById("textCurveShow").textContent = fx.curve;
}
// One of the controls changed. done = let go (one Undo step), not while sliding
function setTextEffects(done) {
  const item = selectedItem;
  if (!item || !item.querySelector(".textInside")) return;
  item.dataset.textOutline = document.getElementById("textOutlineOn").checked ? document.getElementById("textOutlineWidth").value : 0;
  item.dataset.textOutlineColour = document.getElementById("textOutlineColour").value;
  item.dataset.textShadow = document.getElementById("textShadowOn").checked ? document.getElementById("textShadowColour").value : "";
  item.dataset.curve = document.getElementById("textCurve").value;
  document.getElementById("textCurveShow").textContent = item.dataset.curve;
  applyTextEffects(item);
  if (done) saveState();
}

// ===== More fonts =====
// The Google Fonts (webFonts, in properties.js) are loaded when they're
// first used; this makes sure they're ready before a picture is saved
// Only the fonts the text actually uses, and never more than 1.5 seconds
// (with slow or no internet, it carries on with the closest font instead
// of making Save Picture, or saving, wait)
async function fontsReady() {
  if (!document.fonts) return;
  const used = new Set();
  for (const text of document.querySelectorAll(".textInside, .textInside *"))
    for (const family of getComputedStyle(text).fontFamily.split(",")) used.add(family.trim().replace(/["']/g, ""));
  const needed = [...used].filter((f) => webFonts.includes(f));
  if (needed.length === 0) return;
  const loading = Promise.all(needed.map((f) => document.fonts.load('20px "' + f + '"').catch(() => {})));
  await Promise.race([loading, new Promise((done) => setTimeout(done, 1500))]);
}

// Enhance: make a photo look better in one click

// ===== Enhance a photo =====
// Edit photo → Enhance (or Properties → Enhance). It:
//   1. stretches the light: the darkest part becomes black and the brightest
//      white, for each colour (which also fixes a yellow or blue tint)
//   2. lifts a photo that's too dark (or tones down one that's too bright)
//   3. adds a little contrast (a gentle S curve: darks a bit darker,
//      lights a bit lighter), so even a photo that's already fine pops
//   4. adds "clarity": contrast between neighbouring areas (so shapes and
//      textures stand out, even when the photo is shown small)
//   5. makes colours livelier (dull ones the most)
//   6. sharpens edges (the Sharpen slider)
// "Enhance" says how much of 1-5 (0 = none, 100 = all of it).
// The preview works on a small copy (quick); Apply does the full photo.

// Look at a photo: where its darkest and brightest colours are, and how
// bright it is on average (see-through parts don't count)
function analysePhoto(data) {
  const counts = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    counts[0][data[i]]++;
    counts[1][data[i + 1]]++;
    counts[2][data[i + 2]]++;
    total++;
  }
  const lo = [0, 0, 0];
  const hi = [255, 255, 255];
  if (total > 0) {
    // (ignore the very darkest and brightest half a percent: specks)
    const skip = total * 0.005;
    for (let c = 0; c < 3; c++) {
      let sum = 0;
      for (let v = 0; v < 256; v++) if ((sum += counts[c][v]) > skip) { lo[c] = v; break; }
      sum = 0;
      for (let v = 255; v >= 0; v--) if ((sum += counts[c][v]) > skip) { hi[c] = v; break; }
      // Hardly any range (a plain colour)? Don't stretch it
      if (hi[c] - lo[c] < 40) {
        lo[c] = 0;
        hi[c] = 255;
      }
    }
  }
  // How bright it is once stretched (to know if it needs lifting)
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    let l = 0;
    for (let c = 0; c < 3; c++) l += [0.3, 0.59, 0.11][c] * Math.min(1, Math.max(0, (data[i + c] - lo[c]) / (hi[c] - lo[c])));
    light += l;
  }
  const mean = total ? light / total : 0.5;
  // The curve that brings the average brightness to the middle (gently)
  const gamma = Math.min(1.4, Math.max(0.65, Math.log(0.5) / Math.log(Math.min(0.95, Math.max(0.05, mean)))));
  return { lo, hi, gamma };
}

// Enhance the pixels (an ImageData), changing them in place.
// amount and sharp go from 0 to 1. radius: how wide the sharpening looks;
// clarityRadius: how big the "neighbouring areas" are
function enhancePixels(image, stats, amount, sharp, radius, clarityRadius) {
  const data = image.data;
  const { lo, hi, gamma } = stats;
  // A lookup table for each colour: stretch, then the brightness curve
  const table = [0, 1, 2].map(function (c) {
    const t = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      const stretched = Math.min(1, Math.max(0, (v - lo[c]) / (hi[c] - lo[c])));
      const lifted = Math.pow(stretched, gamma);
      // the gentle S curve (smoothstep, mixed in by a third)
      const curved = lifted + (lifted * lifted * (3 - 2 * lifted) - lifted) * 0.18;
      t[v] = 255 * curved;
    }
    return t;
  });
  if (amount > 0)
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const r = table[0][data[i]];
      const g = table[1][data[i + 1]];
      const b = table[2][data[i + 2]];
      // Livelier colours: dull ones get more, bright ones hardly any
      const l = 0.3 * r + 0.59 * g + 0.11 * b;
      const colourful = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      const boost = 1.05 + 0.32 * (1 - colourful);
      const out = [l + (r - l) * boost, l + (g - l) * boost, l + (b - l) * boost];
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c] + (out[c] - data[i + c]) * amount;
    }
  if (amount > 0 && clarityRadius > 0) {
    // Clarity: like sharpening, but against a very blurry copy, so whole
    // shapes stand out from what's round them (gently, so no halos)
    const blurry = new Uint8ClampedArray(data);
    blurDots(blurry, image.width, image.height, clarityRadius);
    const strength = 0.35 * amount;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c] + gentle(data[i + c] - blurry[i + c], 30) * strength;
    }
  }
  if (sharp > 0) {
    // Sharpen ("unsharp mask"): make each dot more different from a
    // blurry copy of what's round it, so edges stand out
    const blurry = new Uint8ClampedArray(data);
    blurDots(blurry, image.width, image.height, radius);
    const strength = sharp * 1.1;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      for (let c = 0; c < 3; c++) data[i + c] = data[i + c] + gentle(data[i + c] - blurry[i + c], 40) * strength;
    }
  }
}

// The sliders moved: show the new preview
function showEnhance() {
  const amount = Number(document.getElementById("enhanceAmount").value);
  const sharp = Number(document.getElementById("enhanceSharp").value);
  document.getElementById("enhanceAmountShow").textContent = amount;
  document.getElementById("enhanceSharpShow").textContent = sharp;
  photoEdit.enhance = { amount: amount / 100, sharp: sharp / 100 };
  drawPhotoEdit();
}
// Hold the button to see the photo without the enhancing
function comparePhoto(showOriginal) {
  if (!photoEdit) return;
  photoEdit.showOriginal = showOriginal;
  drawPhotoEdit();
}
// Small differences are boosted in full, big ones (strong edges, like a
// tree against the sky) much less, so there are no bright halos.
// soft: how big a difference counts as "big"
function gentle(difference, soft) {
  return difference / (1 + Math.abs(difference) / soft);
}
// How big the "neighbouring areas" are for clarity: about a 25th of the photo
function clarityFor(width, height) {
  return Math.max(2, Math.round(Math.min(width, height) / 25));
}
// Is there any enhancing to do?
function enhancing() {
  return photoEdit && photoEdit.enhance && (photoEdit.enhance.amount > 0 || photoEdit.enhance.sharp > 0);
}
// The preview: enhance the small picture that's on the screen
function enhancePreview(view) {
  const p = view.getContext("2d");
  const image = p.getImageData(0, 0, view.width, view.height);
  if (!photoEdit.enhanceStats) photoEdit.enhanceStats = analysePhoto(image.data);
  enhancePixels(image, photoEdit.enhanceStats, photoEdit.enhance.amount, photoEdit.enhance.sharp, 1, clarityFor(view.width, view.height));
  p.putImageData(image, 0, 0);
}
// Apply: enhance the full-size photo (the same way as the preview)
function enhanceFullPhoto() {
  const work = photoEdit.work;
  const p = work.getContext("2d");
  const image = p.getImageData(0, 0, work.width, work.height);
  const stats = photoEdit.enhanceStats || analysePhoto(image.data);
  // The photo is usually shown smaller than it really is (a 1600-pixel photo
  // might be 400 pixels across on the canvas). Sharpening one pixel would
  // vanish when it's shrunk, so sharpen at the size it's shown
  const shownWidth = parseFloat(photoEdit.item.style.width) || work.width;
  const shrunk = Math.min(1, shownWidth / work.width, photoEdit.scale || 1);
  const radius = Math.min(6, Math.max(1, Math.round(1 / shrunk)));
  enhancePixels(image, stats, photoEdit.enhance.amount, photoEdit.enhance.sharp, radius, clarityFor(work.width, work.height));
  p.putImageData(image, 0, 0);
}

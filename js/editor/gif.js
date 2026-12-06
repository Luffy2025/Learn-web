// Making a GIF file (a moving picture) from a list of pictures.
// Browsers can't save GIFs by themselves, so this writes the file byte
// by byte, following the GIF89a rules.
//
// A GIF can only have 256 colours, so first it picks the 256 colours the
// pictures use most (drawings usually have far fewer). Then each picture
// is squashed with "LZW", the squashing every GIF uses.

// pictures: canvases, all the same size. delay: how long each one shows,
// in milliseconds. Gives back a Blob (the file).
function makeGif(pictures, delay) {
  const w = pictures[0].width;
  const h = pictures[0].height;
  const pixels = pictures.map(function (picture) {
    return picture.getContext("2d").getImageData(0, 0, w, h).data;
  });
  const palette = gifPalette(pixels);
  const out = new GifBytes();
  out.text("GIF89a");
  out.word(w);
  out.word(h);
  out.byte(0xf7); // a colour list of 256 colours follows
  out.byte(0); // background: colour 0
  out.byte(0);
  for (let i = 0; i < 256; i++) {
    const c = palette.colours[i] || [0, 0, 0];
    out.byte(c[0]);
    out.byte(c[1]);
    out.byte(c[2]);
  }
  // Play it again and again, forever
  out.bytes([0x21, 0xff, 11]);
  out.text("NETSCAPE2.0");
  out.bytes([3, 1, 0, 0, 0]);
  const hundredths = Math.max(2, Math.round(delay / 10));
  for (const data of pixels) {
    // How long this picture shows (and: replace the last one, don't add to it)
    out.bytes([0x21, 0xf9, 4, 0x04]);
    out.word(hundredths);
    out.bytes([0, 0]);
    // Where the picture goes: the whole space
    out.byte(0x2c);
    out.word(0);
    out.word(0);
    out.word(w);
    out.word(h);
    out.byte(0);
    // Each dot's colour number, then squashed
    const numbers = new Uint8Array(w * h);
    for (let i = 0, p = 0; p < numbers.length; i += 4, p++) numbers[p] = palette.numberOf(data[i], data[i + 1], data[i + 2]);
    out.byte(8);
    gifSquash(numbers, out);
  }
  out.byte(0x3b); // the end
  return new Blob([out.finish()], { type: "image/gif" });
}

// The 256 colours used most. Similar colours (the same to 5 bits) are
// counted together, and each gets their average colour
function gifPalette(pixels) {
  const count = new Uint32Array(32768);
  const sums = new Float64Array(32768 * 3);
  for (const data of pixels) {
    for (let i = 0; i < data.length; i += 4) {
      const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
      count[key]++;
      sums[key * 3] += data[i];
      sums[key * 3 + 1] += data[i + 1];
      sums[key * 3 + 2] += data[i + 2];
    }
  }
  const used = [];
  for (let key = 0; key < 32768; key++) if (count[key]) used.push(key);
  used.sort(function (a, b) {
    return count[b] - count[a];
  });
  const colours = used.slice(0, 256).map(function (key) {
    return [0, 1, 2].map(function (k) {
      return Math.round(sums[key * 3 + k] / count[key]);
    });
  });
  // Which colour number each group of similar colours gets (worked out
  // the first time it's needed: the nearest of the 256)
  const numbers = new Int16Array(32768).fill(-1);
  function nearest(r, g, b) {
    let best = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < colours.length; i++) {
      const c = colours[i];
      const d = (c[0] - r) * (c[0] - r) * 2 + (c[1] - g) * (c[1] - g) * 4 + (c[2] - b) * (c[2] - b) * 3;
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    return best;
  }
  return {
    colours: colours,
    numberOf: function (r, g, b) {
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      if (numbers[key] < 0) numbers[key] = nearest(r, g, b);
      return numbers[key];
    },
  };
}

// LZW squashing: runs of numbers it has seen before become one code
function gifSquash(numbers, out) {
  const clearCode = 256;
  const endCode = 257;
  let codeSize = 9;
  let nextCode = 258;
  const table = new Int32Array(4096 * 256).fill(-1); // (run so far, next number) → code
  // The codes go into bytes, lowest bit first, in blocks of up to 255
  let block = [];
  let bits = 0;
  let bitCount = 0;
  function put(code) {
    bits |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      block.push(bits & 255);
      bits >>>= 8;
      bitCount -= 8;
      if (block.length === 255) {
        out.byte(255);
        out.bytes(block);
        block = [];
      }
    }
  }
  put(clearCode);
  let run = numbers[0];
  for (let i = 1; i < numbers.length; i++) {
    const n = numbers[i];
    const key = run * 256 + n;
    const code = table[key];
    if (code >= 0) {
      run = code;
      continue;
    }
    put(run);
    if (nextCode === 4096) {
      // The table is full: start a fresh one
      put(clearCode);
      table.fill(-1);
      nextCode = 258;
      codeSize = 9;
    } else {
      if (nextCode >= 1 << codeSize) codeSize++;
      table[key] = nextCode++;
    }
    run = n;
  }
  put(run);
  put(endCode);
  if (bitCount > 0) block.push(bits & 255);
  if (block.length) {
    out.byte(block.length);
    out.bytes(block);
  }
  out.byte(0); // (no more blocks)
}

// A growing list of bytes
function GifBytes() {
  let data = new Uint8Array(1 << 16);
  let length = 0;
  function room(n) {
    if (length + n <= data.length) return;
    const bigger = new Uint8Array(Math.max(data.length * 2, length + n));
    bigger.set(data);
    data = bigger;
  }
  this.byte = function (b) {
    room(1);
    data[length++] = b;
  };
  this.bytes = function (list) {
    room(list.length);
    for (const b of list) data[length++] = b;
  };
  this.word = function (n) {
    this.byte(n & 255);
    this.byte((n >> 8) & 255);
  };
  this.text = function (words) {
    for (const ch of words) this.byte(ch.charCodeAt(0));
  };
  this.finish = function () {
    return data.slice(0, length);
  };
}

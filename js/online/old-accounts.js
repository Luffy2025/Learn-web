// Moving drawings from the old "this browser only" accounts

// ===== Moving drawings from the old "this browser only" accounts =====
// Before online accounts, accounts and drawings were kept in this
// browser's own database (IndexedDB), with passwords scrambled by the
// code below. It's only used now to move those drawings online.
let database = null;

// Open the database (and make its two "stores" the first time):
//   users    = one record per account
//   drawings = one record per drawing, with who owns it
function openDatabase() {
  return new Promise(function (resolve, reject) {
    const request = indexedDB.open("drawlab", 1);
    request.onupgradeneeded = function () {
      const db = request.result;
      db.createObjectStore("users", { keyPath: "username" });
      const drawings = db.createObjectStore("drawings", {
        keyPath: "id",
      });
      drawings.createIndex("owner", "owner"); // so we can find someone's drawings fast
    };
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error);
    };
  });
}

// Ask the database for something, and wait for the answer.
// (A "Promise" is an answer that arrives later. "await" waits for it.)
function dbAsk(storeName, mode, ask) {
  return new Promise(function (resolve, reject) {
    const store = database
      .transaction(storeName, mode)
      .objectStore(storeName);
    const request = ask(store);
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error);
    };
  });
}
function dbGet(storeName, key) {
  return dbAsk(storeName, "readonly", function (store) {
    return store.get(key);
  });
}
function dbPut(storeName, record) {
  return dbAsk(storeName, "readwrite", function (store) {
    return store.put(record);
  });
}
function dbDelete(storeName, key) {
  return dbAsk(storeName, "readwrite", function (store) {
    return store.delete(key);
  });
}
function dbDrawingsOf(username) {
  return dbAsk("drawings", "readonly", function (store) {
    return store.index("owner").getAll(username);
  });
}

// SHA-256: scrambles any text into 64 letters and numbers.
// Browsers have one built in, but only on secure (https) pages, and
// the phone test page (http://192.168...) isn't one. So here's our
// own. It follows the official recipe, step by step.
function sha256(text) {
  const rotate = function (x, n) {
    return (x >>> n) | (x << (32 - n));
  };
  // The recipe's starting numbers come from square and cube roots of
  // prime numbers (2, 3, 5, 7, 11...)
  const primes = [];
  for (let n = 2; primes.length < 64; n++) {
    if (
      primes.every(function (p) {
        return n % p !== 0;
      })
    )
      primes.push(n);
  }
  const fraction = function (x) {
    return ((x - Math.floor(x)) * 4294967296) | 0;
  };
  const K = primes.map(function (p) {
    return fraction(Math.cbrt(p));
  });
  let H = primes.slice(0, 8).map(function (p) {
    return fraction(Math.sqrt(p));
  });

  // Turn the text into bytes, then pad it to a multiple of 64 bytes,
  // with its length (in bits) at the end
  const bytes = new TextEncoder().encode(text);
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 4, (bytes.length * 8) >>> 0);
  view.setUint32(padded.length - 8, Math.floor(bytes.length / 536870912));

  // Mix each 64-byte block into H
  const w = new Int32Array(64);
  for (let block = 0; block < padded.length; block += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(block + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 =
        rotate(w[i - 15], 7) ^ rotate(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 =
        rotate(w[i - 2], 17) ^ rotate(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25);
      const choose = (e & f) ^ (~e & g);
      const t1 = (h + S1 + choose + K[i] + w[i]) | 0;
      const S0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + majority) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    H = [
      H[0] + a,
      H[1] + b,
      H[2] + c,
      H[3] + d,
      H[4] + e,
      H[5] + f,
      H[6] + g,
      H[7] + h,
    ].map(function (n) {
      return n | 0;
    });
  }
  return H.map(function (n) {
    return (n >>> 0).toString(16).padStart(8, "0");
  }).join("");
}

// Scramble a password with its salt, a thousand times over
// (so guessing lots of passwords takes a long time)
function hashPassword(password, salt) {
  let hash = "";
  for (let i = 0; i < 1000; i++) hash = sha256(salt + hash + password);
  return hash;
}

// Random letters and numbers, for salts and drawing names
function randomText() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
}

// Show the 📦 button if this browser has any old accounts
async function checkLocalDrawings() {
  let count = 0;
  try {
    if (database === null) database = await openDatabase();
    count = (
      await dbAsk("users", "readonly", function (store) {
        return store.getAllKeys();
      })
    ).length;
  } catch (problem) {
    count = 0; // no database here (like a private window): nothing to move
  }
  document.getElementById("moveLocalButton").style.display =
    count > 0 ? "" : "none";
}

function openMoveDialog() {
  document.getElementById("moveName").value = "";
  document.getElementById("movePassword").value = "";
  document.getElementById("moveMessage").textContent = "";
  document.getElementById("moveDialog").showModal();
}

document
  .getElementById("moveForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const message = document.getElementById("moveMessage");
    const button = document.getElementById("moveSubmit");
    const key = document.getElementById("moveName").value.trim().toLowerCase();
    const password = document.getElementById("movePassword").value;
    message.style.color = "#cc0000";
    const user = database ? await dbGet("users", key) : null;
    // Same message either way, so nobody can find out which usernames exist
    if (!user || user.hash !== hashPassword(password, user.salt)) {
      message.textContent = "Wrong username or password.";
      return;
    }
    button.disabled = true;
    message.style.color = "#555";
    const drawings = await dbDrawingsOf(key);
    let moved = 0;
    try {
      for (const old of drawings) {
        message.textContent =
          "Moving drawing " + (moved + 1) + " of " + drawings.length + "…";
        if (old.state)
          await Server.addDrawing({
            id: newDrawingId(),
            title: String(old.title || "Untitled drawing").slice(0, 60),
            state: old.state,
            pictures: old.pictures || {},
            thumbnail: old.thumb || null,
          });
        // Only removed from this computer once it's safely online
        await dbDelete("drawings", old.id);
        moved++;
      }
      await dbDelete("users", key);
      message.style.color = "#1a7f37";
      message.textContent =
        "Done! Moved " +
        moved +
        (moved === 1 ? " drawing" : " drawings") +
        " to your online account.";
    } catch (problem) {
      message.style.color = "#cc0000";
      message.textContent =
        "Moved " +
        moved +
        ", then: " +
        friendlyError(problem) +
        " Press Move drawings to try the rest again.";
    }
    button.disabled = false;
    document.getElementById("movePassword").value = "";
    await refreshDrawingList();
    checkLocalDrawings();
  });

// Text boxes are saved as HTML (so each bit keeps its own font and
// colour). HTML from a file could hide a program inside it, so only
// keep the text and the <span>s with their styles. Everything else
// is thrown away.
function safeTextHtml(html) {
  const parsed = new DOMParser().parseFromString(
    "<div>" + html + "</div>",
    "text/html",
  );
  function copy(from, to) {
    for (const child of from.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        to.appendChild(document.createTextNode(child.textContent));
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if (
          ["SPAN", "FONT", "B", "I", "U", "DIV"].includes(child.tagName)
        ) {
          const span = document.createElement("span");
          span.setAttribute("style", child.getAttribute("style") || "");
          copy(child, span);
          to.appendChild(span);
        } else {
          copy(child, to); // keep just the text inside anything else
        }
      }
    }
  }
  const result = document.createElement("div");
  copy(parsed.body.firstChild, result);
  return result.innerHTML;
}

// Sunrise World: your look (the avatar screen) and photos.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Your look: who you are, hat, cape, its colour (shown straight away) -----
function worldPickLook() {
  if (!worldWalk || !worldParts) return;
  const parts = worldParts.avatar;
  const before = parts.cleanLook(worldNow.settings.avatar);
  let look = Object.assign({}, before);
  let dialog = document.getElementById("worldLookDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldLookDialog";
  dialog.className = "worldAvatarScreen";
  // (the top: back, and the title in a little banner)
  const h = document.createElement("div");
  h.className = "worldLookHead";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "worldLookBack";
  back.title = "Done";
  back.setAttribute("aria-label", "Done");
  back.appendChild(iconElement("arrow-left"));
  back.addEventListener("click", () => dialog.close());
  const title = document.createElement("h3");
  title.append(iconElement("person-standing"), document.createTextNode(" Avatar Customization"));
  h.append(back, title);
  const p = document.createElement("p");
  p.className = "makerAddAbout worldLookAbout";
  p.textContent = "Who you are on your island. It changes straight away, and it's saved with your island.";
  // (left: you, on a little stage, turning; right: tabs and their choices)
  const layout = document.createElement("div");
  layout.className = "worldLookLayout";
  const stage = document.createElement("div");
  stage.className = "worldLookStage";
  const stageCanvas = document.createElement("canvas");
  stageCanvas.className = "worldLookCanvas";
  stageCanvas.setAttribute("aria-label", "You, as you'll look");
  const turns = document.createElement("div");
  turns.className = "worldLookTurns";
  stage.append(stageCanvas, turns);
  const side = document.createElement("div");
  side.className = "worldLookSide";
  const tabs = document.createElement("div");
  tabs.className = "worldLookTabs";
  tabs.setAttribute("role", "tablist");
  side.appendChild(tabs);
  layout.append(stage, side);
  const tabList = [["who", "Character", "user"], ["hat", "Hat", "crown"], ["cape", "Outfit", "flag"], ["pet", "Pet", "heart"], ["outfits", "Wardrobe", "bookmark"]];
  let tabNow = "who";
  const showTab = function (id) {
    tabNow = id;
    tabs.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === id)));
    side.querySelectorAll(".worldLookPart").forEach((box) => box.classList.toggle("worldTabOff", box.dataset.tab !== id));
    side.querySelectorAll(".worldLookNone").forEach((n) => n.classList.toggle("worldTabOff", n.dataset.tab !== id));
    if (typeof filterCards === "function") filterCards();
  };
  for (const [id, words, icon] of tabList) {
    const t = document.createElement("button");
    t.type = "button";
    t.dataset.tab = id;
    t.setAttribute("role", "tab");
    t.append(iconElement(icon), Object.assign(document.createElement("span"), { textContent: words }));
    t.addEventListener("click", () => showTab(id));
    tabs.appendChild(t);
  }
  const section = function (title, tab) {
    const box = document.createElement("div");
    box.className = "worldLookPart";
    box.dataset.tab = tab;
    const b = document.createElement("b");
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    box.append(b, list);
    side.append(box);
    return { box, list };
  };
  const pick = (list, button) => list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  dialog.append(h, p, layout);
  const who = section("Who", "who");
  const hat = section("Hat", "hat");
  const hatColour = section("Hat colour", "hat");
  // (someone with no hat: say so on the Hat tab)
  const noHat = document.createElement("p");
  noHat.className = "worldLookNone makerAddAbout";
  noHat.dataset.tab = "hat";
  noHat.textContent = "This one doesn't wear a hat. Pick someone else under Who to wear one.";
  side.append(noHat);
  // (people with outfits (Pastel): which one, and their hair colour)
  const clothes = section("Clothes", "cape");
  const hairPart = section("Hair colour", "who");
  const cape = section("Cape", "cape");
  const colour = section("Cape colour", "cape");
  const petPart = section("Pet", "pet");
  const outfits = section("Saved outfits", "outfits");
  // ----- The stage: a little 3D you, on a lavender stand -----
  let preview = null;
  (async function () {
    try {
      const { THREE } = await worldModule("engine3d.js");
      const renderer = new THREE.WebGLRenderer({ canvas: stageCanvas, antialias: worldQuality() !== "low", alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, worldQuality() === "low" ? 1 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xfff4fb, 0xd9c8f5, 2.2));
      const sun = new THREE.DirectionalLight(0xfff0dc, 1.8);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 1.3, 4.6);
      camera.lookAt(0, 0.75, 0);
      const stand = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 40), new THREE.MeshStandardMaterial({ color: 0xe6dafb, roughness: 0.6 }));
      top.position.y = -0.08;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 8, 48), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.35, metalness: 0.5 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.01;
      stand.add(top, rim);
      scene.add(stand);
      const holder = new THREE.Group();
      scene.add(holder);
      let me = null;
      let made = "";
      let turn = 0.5;
      let spin = 0;
      let last = performance.now();
      let frame = 0;
      const size = function () {
        const w = stageCanvas.clientWidth || 260;
        const hgt = stageCanvas.clientHeight || 320;
        renderer.setSize(w, hgt, false);
        camera.aspect = w / hgt;
        camera.updateProjectionMatrix();
      };
      const draw = function (t) {
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        turn += spin * dt * 2.4;
        holder.rotation.y = turn;
        if (me) me.update(dt);
        renderer.render(scene, camera);
      };
      preview = {
        async show(l) {
          if (me && made === l.c) return me.dress(l);
          made = l.c;
          const next = await worldParts.avatar.makeAvatar(worldParts.assetsBase, l);
          if (!preview || made !== l.c) return next.stop();
          if (me) {
            holder.remove(me.root);
            me.stop();
          }
          me = next;
          me.dress(l);
          me.play("Idle");
          holder.add(me.root);
        },
        turnBy: (on) => (spin = on),
        stop() {
          cancelAnimationFrame(frame);
          if (me) me.stop();
          renderer.dispose();
          preview = null;
        },
      };
      // (turn: hold the arrows, or drag the stage)
      for (const [icon, way, words] of [["rotate-ccw", -1, "Turn left"], ["rotate-cw", 1, "Turn right"]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "worldRound";
        b.title = words;
        b.setAttribute("aria-label", words);
        b.append(iconElement(icon));
        b.addEventListener("pointerdown", () => (spin = way));
        for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => (spin = 0));
        b.addEventListener("click", () => (turn += way * 0.6));
        turns.appendChild(b);
      }
      let dragX = null;
      stageCanvas.addEventListener("pointerdown", (e) => ((dragX = e.clientX), stageCanvas.setPointerCapture(e.pointerId)));
      stageCanvas.addEventListener("pointermove", function (e) {
        if (dragX === null) return;
        turn += (e.clientX - dragX) * 0.012;
        dragX = e.clientX;
      });
      stageCanvas.addEventListener("pointerup", () => (dragX = null));
      size();
      new ResizeObserver(size).observe(stageCanvas);
      frame = requestAnimationFrame(draw);
      await preview.show(look);
      // (a little picture of each one, for their cards: drawn here, one by one)
      const lights = new THREE.Scene();
      lights.add(new THREE.HemisphereLight(0xfff4fb, 0xd9c8f5, 2.4));
      const key = new THREE.DirectionalLight(0xfff0dc, 1.8);
      key.position.set(2, 4, 3);
      lights.add(key);
      const shot = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      shot.position.set(0.7, 1.2, 2.5);
      shot.lookAt(0, 0.72, 0);
      for (const b of side.querySelectorAll("[data-look], [data-outfit]")) {
        if (!preview) return;
        try {
          // (a person; or Pastel in one of her outfits)
          const who = b.dataset.look ? { c: b.dataset.look } : { c: parts.looks.find((k) => k.outfits).id, outfit: b.dataset.outfit };
          const one = await worldParts.avatar.makeAvatar(worldParts.assetsBase, Object.assign({}, look, who, { cape: true }));
          if (!preview) return one.stop();
          lights.add(one.root);
          one.update(0);
          const was = renderer.getSize(new THREE.Vector2());
          renderer.setSize(160, 160, false);
          renderer.render(lights, shot);
          const url = renderer.domElement.toDataURL("image/png");
          renderer.setSize(was.x, was.y, false);
          lights.remove(one.root);
          one.stop();
          b.querySelector(".worldCardPic").src = url;
        } catch (problem) {
          // (no picture: the name still shows)
        }
      }
      showWearing();
      if (detailOf) showDetail(detailOf);
    } catch (problem) {
      stage.classList.add("worldLookNoStage"); // (no 3D here: just the choices)
    }
  })();
  let outfitsChanged = false;
  const showParts = function () {
    const kind = parts.looks.find((k) => k.id === look.c);
    // (what their "hat" and "cape" are: a bow and a skirt (or a dress, a hoodie…) for some)
    const outfit = parts.outfitOf(kind, look);
    const capeName = (outfit && outfit.capeName) || kind.capeName || "Cape";
    hat.box.querySelector("b").textContent = kind.hatName || "Hat";
    hatColour.box.querySelector("b").textContent = (kind.hatName || "Hat") + " colour";
    cape.box.querySelector("b").textContent = capeName;
    colour.box.querySelector("b").textContent = capeName + " colour";
    clothes.box.hidden = !kind.outfits;
    hairPart.box.hidden = !kind.hairColours;
    cape.box.hidden = Boolean(kind.capeAlways); // (always worn: no on and off)
    dialog.querySelectorAll("[data-outfit]").forEach((b) => b.setAttribute("aria-pressed", String(Boolean(outfit) && b.dataset.outfit === outfit.id)));
    dialog.querySelectorAll("[data-hair]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hair === String(look.hair || 0))));
    hat.box.hidden = !kind.hat;
    noHat.hidden = Boolean(kind.hat);
    hatColour.box.hidden = !kind.hat || !look.hat;
    colour.box.hidden = !look.cape;
    // (what's picked, after wearing a saved outfit)
    dialog.querySelectorAll("[data-look]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === look.c)));
    dialog.querySelectorAll("[data-hat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hat === String(look.hat))));
    dialog.querySelectorAll("[data-cape]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cape === String(look.cape))));
    dialog.querySelectorAll("[data-colour]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.colour === String(look.colour))));
    dialog.querySelectorAll("[data-hatcolour]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hatcolour === String(look.hatColour || ""))));
    dialog.querySelectorAll("[data-pet]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pet === String(look.pet || ""))));
    if (typeof showWearing === "function" && dialog.querySelector(".worldLookWearing")) showWearing();
  };
  let changing = 0;
  async function change(to) {
    look = parts.cleanLook(Object.assign({}, look, to));
    showParts();
    if (preview) preview.show(look).catch(() => {});
    const me = worldWalk.avatar();
    if (me.look().c === look.c) {
      me.dress(look);
      return worldGame.emit("look:changed", { avatar: look }); // (your pet, if it changed: features/pets)
    }
    // (someone else: their file is loaded, then swapped in where you stand)
    const ticket = ++changing;
    try {
      const next = await parts.makeAvatar(worldParts.assetsBase, look);
      if (ticket !== changing || !worldWalk) return next.stop();
      worldWalk.swap(next);
      next.dress(look);
      worldGame.emit("look:changed", { avatar: look });
    } catch (problem) {
      worldSays("Couldn't change your look: " + friendlyError(problem), false, true);
    }
  }
  for (const k of parts.looks) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.look = k.id;
    b.textContent = k.name;
    b.setAttribute("aria-pressed", String(k.id === look.c));
    b.addEventListener("click", () => (pick(who.list, b), change({ c: k.id })));
    who.list.appendChild(b);
  }
  // Clothes and hair colour (for people who have them: Pastel)
  const dressy = parts.looks.find((k) => k.outfits);
  if (dressy)
    for (const o of dressy.outfits) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.outfit = o.id;
      b.textContent = o.name;
      b.addEventListener("click", () => (pick(clothes.list, b), change({ outfit: o.id })));
      clothes.list.appendChild(b);
    }
  hairPart.list.classList.add("worldSwatches");
  parts.hairColours.forEach(function (h, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.hair = String(i);
    b.className = "worldSwatch";
    b.title = h.name;
    b.setAttribute("aria-label", h.name);
    const dot = document.createElement("span");
    dot.className = "worldSwatchDot";
    dot.style.setProperty("--swatch", h.hex || "#efc2a0");
    b.appendChild(dot);
    b.addEventListener("click", () => (pick(hairPart.list, b), change({ hair: i })));
    hairPart.list.appendChild(b);
  });
  for (const [list, key] of [[hat.list, "hat"], [cape.list, "cape"]])
    for (const [value, words] of [[true, "On"], [false, "Off"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset[key] = String(value);
      b.textContent = words;
      b.setAttribute("aria-pressed", String(look[key] === value));
      b.addEventListener("click", () => (pick(list, b), change({ [key]: value })));
      list.appendChild(b);
    }
  // A colour to pick: free, or from the shop (locked until it's yours: tap to buy it)
  const swatch = function (list, key, value, hex, name) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset[key] = String(value);
    b.className = "worldSwatch";
    const dot = document.createElement("span");
    dot.className = "worldSwatchDot" + (hex === "rainbow" ? " rainbow" : hex ? "" : " plain");
    if (hex && hex !== "rainbow") dot.style.setProperty("--swatch", hex);
    b.appendChild(dot);
    const sale = typeof value === "string" && value ? worldShopItem(value) : null;
    const lock = function () {
      const locked = Boolean(sale) && !worldOwns(value);
      b.classList.toggle("locked", locked);
      b.title = name + (locked ? ": " + sale.price + " coins in the shop" : "");
      b.setAttribute("aria-label", b.title);
      if (locked && !b.querySelector(".worldLock")) {
        const ic = iconElement("lock");
        ic.classList.add("worldLock");
        b.appendChild(ic);
      }
      if (!locked && b.querySelector(".worldLock")) b.querySelector(".worldLock").remove();
    };
    lock();
    b.addEventListener("click", async function () {
      if (sale && !worldOwns(value) && !(await worldBuy(value))) return;
      lock();
      pick(list, b);
      change({ [key === "hatcolour" ? "hatColour" : "colour"]: value || null });
    });
    list.appendChild(b);
  };
  colour.list.classList.add("worldSwatches");
  parts.capeColours.forEach((c, i) => swatch(colour.list, "colour", i, c.hex, c.name));
  for (const [id, hex] of Object.entries(parts.shopCapes)) swatch(colour.list, "colour", id, hex, (worldShopItem(id) || { name: id }).name);
  hatColour.list.classList.add("worldSwatches");
  swatch(hatColour.list, "hatcolour", "", null, "As it comes");
  for (const [id, hex] of Object.entries(parts.shopHats)) swatch(hatColour.list, "hatcolour", id, hex, (worldShopItem(id) || { name: id }).name);
  // A pet that follows you (phase 9)
  for (const [value, words] of [["", "No pet"], ["cat", "Cat"], ["dog", "Dog"], ["bunny", "Bunny"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.pet = value;
    b.textContent = words;
    b.addEventListener("click", () => change({ pet: value || null }));
    petPart.list.appendChild(b);
  }
  // Saved outfits: your looks, to put on again with one tap (up to 10)
  outfits.list.classList.add("worldOutfits");
  const showOutfits = function () {
    outfits.list.textContent = "";
    const saved = Array.isArray(worldNow.settings.outfits) ? worldNow.settings.outfits : [];
    saved.forEach(function (o, n) {
      const row = document.createElement("span");
      row.className = "worldOutfit";
      const wear = document.createElement("button");
      wear.type = "button";
      wear.className = "worldOutfitWear";
      wear.textContent = o.n;
      wear.title = "Wear " + o.n;
      wear.addEventListener("click", () => change(Object.assign({}, o.look)));
      const x = document.createElement("button");
      x.type = "button";
      x.className = "worldOutfitRemove";
      x.title = "Forget " + o.n;
      x.setAttribute("aria-label", x.title);
      x.append(iconElement("x"));
      x.addEventListener("click", function () {
        worldNow.settings = Object.assign({}, worldNow.settings, { outfits: saved.filter((_, k) => k !== n) });
        outfitsChanged = true;
        showOutfits();
      });
      row.append(wear, x);
      outfits.list.appendChild(row);
    });
    if (saved.length < 10) {
      const add = document.createElement("button");
      add.type = "button";
      add.id = "worldOutfitSave";
      add.append(iconElement("plus"), document.createTextNode(" Save this outfit"));
      add.addEventListener("click", async function () {
        const name = await askText("Name this outfit", { placeholder: "My party look", most: 20, yes: "Save it" });
        if (!name) return;
        worldNow.settings = Object.assign({}, worldNow.settings, { outfits: saved.concat([{ n: name.slice(0, 20), look: Object.assign({}, look) }]) });
        outfitsChanged = true;
        showOutfits();
      });
      outfits.list.appendChild(add);
    }
  };
  showOutfits();
  // ----- Like the pictures: cards with a picture, a badge (Default, or a price), a tick on what you wear -----
  const describe = {
    knight: "A brave knight in shining armour, ready for an adventure.",
    mage: "A wizard with a pointy hat, full of magic and stories.",
    rogue: "An explorer who loves maps, forests and secret places.",
    rogue_hooded: "A hooded explorer: quiet, clever, always curious.",
    barbarian: "A strong, cheerful viking who loves the sea.",
  };
  const coinBadge = function (price) {
    const s = document.createElement("em");
    s.className = "worldCardBadge price";
    s.append(iconElement("coins"), document.createTextNode(" " + price.toLocaleString()));
    return s;
  };
  const defaultBadge = () => Object.assign(document.createElement("em"), { className: "worldCardBadge", textContent: "Default" });
  const cardOf = function (b, picture, words) {
    b.classList.add("worldCard");
    if (picture) b.prepend(picture);
    if (words && !b.querySelector(".worldCardName")) {
      const name = document.createElement("span");
      name.className = "worldCardName";
      name.textContent = words;
      b.appendChild(name);
    }
  };
  side.querySelectorAll("[data-look]").forEach(function (b) {
    const img = document.createElement("img");
    img.className = "worldCardPic";
    img.alt = "";
    const words = b.textContent;
    b.textContent = "";
    cardOf(b, img, words);
    b.appendChild(defaultBadge());
    b.dataset.about = describe[b.dataset.look] || "";
  });
  const aboutOutfit = { sailor: "A sailor collar, a pleated skirt, bell sleeves and fluffy leg warmers.", pinafore: "A pink ruffle dress with a white apron, little strawberries and red shoes.", hoodie: "A big cosy hoodie with bunny ears on the hood, striped socks and sneakers.", overalls: "Denim overalls over a sunny striped tee, with sneakers." };
  side.querySelectorAll("[data-outfit]").forEach(function (b) {
    const img = document.createElement("img");
    img.className = "worldCardPic";
    img.alt = "";
    const words = b.textContent;
    b.textContent = "";
    cardOf(b, img, words);
    b.appendChild(defaultBadge());
    b.dataset.about = aboutOutfit[b.dataset.outfit] || "";
  });
  side.querySelectorAll("[data-hat], [data-cape]").forEach(function (b) {
    const on = b.dataset.hat === "true" || b.dataset.cape === "true";
    const kind = b.dataset.hat !== undefined ? "hat" : "cape";
    const words = on ? (kind === "hat" ? "Wear a hat" : "Wear a cape") : kind === "hat" ? "No hat" : "No cape";
    b.textContent = "";
    const pic = document.createElement("span");
    pic.className = "worldCardIcon";
    pic.appendChild(iconElement(on ? (kind === "hat" ? "crown" : "flag") : "ban"));
    cardOf(b, pic, words);
    b.appendChild(defaultBadge());
    b.dataset.about = on ? "Put your " + kind + " on." : "Take your " + kind + " off.";
  });
  side.querySelectorAll(".worldSwatch").forEach(function (b) {
    const value = b.dataset.colour !== undefined ? b.dataset.colour : b.dataset.hatcolour;
    const sale = value && isNaN(Number(value)) ? worldShopItem(value) : null;
    const name = (b.title || "").split(":")[0];
    cardOf(b, null, name);
    b.appendChild(sale ? coinBadge(sale.price) : defaultBadge());
    if (sale) b.classList.add("worldCardShop");
    b.dataset.about = b.dataset.hair !== undefined ? "Your hair in " + name.toLowerCase() + "." : (b.dataset.hatcolour !== undefined ? "A hat in " : "A cape in ") + name.toLowerCase() + (sale ? ". From the shop: try it on here first, then buy it." : ".");
  });
  side.querySelectorAll("[data-pet]").forEach(function (b) {
    const words = b.textContent;
    b.textContent = "";
    const pic = document.createElement("span");
    pic.className = "worldCardIcon";
    pic.appendChild(iconElement(b.dataset.pet ? "heart" : "ban"));
    cardOf(b, pic, words);
    b.appendChild(defaultBadge());
    b.dataset.about = b.dataset.pet ? "A " + words.toLowerCase() + " that follows you everywhere, and sits when you sit." : "Just you.";
  });
  // ----- Filters and sort (Hat and Outfit): all, free, from the shop; by price -----
  const filters = document.createElement("div");
  filters.className = "worldLookFilters";
  let filterNow = "all";
  const filterCards = function () {
    side.querySelectorAll(".worldSwatch").forEach(function (b) {
      const shop = b.classList.contains("worldCardShop");
      b.classList.toggle("worldFiltered", (filterNow === "free" && shop) || (filterNow === "shop" && !shop));
    });
    filters.hidden = !["hat", "cape"].includes(tabNow);
  };
  for (const [id, words] of [["all", "All"], ["free", "Free"], ["shop", "Shop"]]) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.dataset.filter = id;
    chip.textContent = words;
    chip.setAttribute("aria-pressed", String(id === filterNow));
    chip.addEventListener("click", function () {
      filterNow = id;
      filters.querySelectorAll("[data-filter]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === id)));
      filterCards();
    });
    filters.appendChild(chip);
  }
  const sort = document.createElement("select");
  sort.className = "worldLookSort";
  sort.setAttribute("aria-label", "Sort");
  for (const [v, words] of [["recommended", "Sort: Recommended"], ["price", "Sort: Price"]]) sort.appendChild(Object.assign(document.createElement("option"), { value: v, textContent: words }));
  sort.addEventListener("change", function () {
    for (const list of side.querySelectorAll(".worldSwatches")) {
      const cards = [...list.children];
      const price = (b) => (b.classList.contains("worldCardShop") ? Number((b.querySelector(".price") || {}).textContent.replace(/\D/g, "")) || 0 : 0);
      const order = sort.value === "price" ? cards.slice().sort((a, b) => price(a) - price(b)) : cards.slice().sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
      for (const c of order) list.appendChild(c);
    }
  });
  side.querySelectorAll(".worldSwatches").forEach((list) => [...list.children].forEach((c, n) => (c.dataset.order = String(n))));
  filters.appendChild(sort);
  tabs.after(filters);
  // ----- The picked thing, big, on the right: its picture, name, badge, what it is -----
  const detail = document.createElement("aside");
  detail.className = "worldLookDetail";
  const detailPic = document.createElement("div");
  detailPic.className = "worldLookDetailPic";
  const detailName = document.createElement("h4");
  const detailWords = document.createElement("p");
  detail.append(detailPic, detailName, detailWords);
  layout.appendChild(detail);
  let detailOf = null;
  const showDetail = function (b) {
    if (!b) return;
    detailOf = b;
    detailPic.textContent = "";
    const pic = b.querySelector(".worldCardPic, .worldCardIcon, .worldSwatchDot");
    if (pic) detailPic.appendChild(pic.cloneNode(true));
    detailName.textContent = "";
    const name = b.querySelector(".worldCardName");
    detailName.append(document.createTextNode(name ? name.textContent : ""));
    const badge = b.querySelector(".worldCardBadge");
    if (badge) detailName.appendChild(badge.cloneNode(true));
    detailWords.textContent = b.dataset.about || "";
    // Buy: a shop thing that isn't yours yet
    const value = b.dataset.colour !== undefined ? b.dataset.colour : b.dataset.hatcolour;
    const sale = value && isNaN(Number(value)) ? worldShopItem(value) : null;
    buy.hidden = !(sale && !worldOwns(value));
    if (sale) buy.lastChild.textContent = " Buy (" + sale.price.toLocaleString() + ")";
    buy.dataset.item = sale ? value : "";
  };
  side.addEventListener("click", function (e) {
    const b = e.target.closest(".worldCard");
    if (b && side.contains(b)) showDetail(b);
  });
  // ----- Outfit preview (under the stage): what you're wearing now -----
  const wearing = document.createElement("div");
  wearing.className = "worldLookWearing";
  stage.appendChild(wearing);
  const showWearing = function () {
    wearing.textContent = "";
    const t = document.createElement("b");
    t.textContent = "Outfit preview";
    wearing.appendChild(t);
    for (const sel of ['[data-look][aria-pressed="true"]', '[data-outfit][aria-pressed="true"]:not([hidden] *)', '.worldSwatch[data-hair][aria-pressed="true"]:not([hidden] *)', '.worldSwatch[data-colour][aria-pressed="true"]', '.worldSwatch[data-hatcolour][aria-pressed="true"]', '[data-pet][aria-pressed="true"]']) {
      const b = side.querySelector(sel);
      if (!b) continue;
      const pic = b.querySelector(".worldCardPic, .worldCardIcon, .worldSwatchDot");
      const tile = document.createElement("span");
      tile.className = "worldLookWearTile";
      tile.title = (b.querySelector(".worldCardName") || {}).textContent || "";
      if (pic) tile.appendChild(pic.cloneNode(true));
      wearing.appendChild(tile);
    }
  };
  showParts();
  showTab(tabNow);
  showWearing();
  const close = document.createElement("div");
  close.className = "askButtons";
  // (Randomize: someone, a hat or not, a cape in a free colour)
  const shuffle = document.createElement("button");
  shuffle.type = "button";
  shuffle.id = "worldLookShuffle";
  shuffle.className = "worldShuffle";
  shuffle.append(iconElement("shuffle"), document.createTextNode(" Randomize"));
  shuffle.addEventListener("click", function () {
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    const who = any(parts.looks);
    change({ c: who.id, hat: Math.random() < 0.7, cape: Math.random() < 0.8, colour: Math.floor(Math.random() * parts.capeColours.length), hatColour: null, outfit: who.outfits ? any(who.outfits).id : undefined, hair: who.hairColours ? Math.floor(Math.random() * parts.hairColours.length) : undefined });
  });
  close.appendChild(shuffle);
  // (Save Outfit: the same as Wardrobe → Save this outfit)
  const keep = document.createElement("button");
  keep.type = "button";
  keep.id = "worldLookKeep";
  keep.className = "worldShuffle";
  keep.append(iconElement("bookmark"), document.createTextNode(" Save Outfit"));
  keep.addEventListener("click", function () {
    const add = document.getElementById("worldOutfitSave");
    if (add) add.click();
    else tellUser("Your wardrobe is full", { words: "You can keep 10 outfits. Forget one in Wardrobe first." });
  });
  close.appendChild(keep);
  // (Buy: the shop thing you're looking at)
  const buy = document.createElement("button");
  buy.type = "button";
  buy.id = "worldLookBuy";
  buy.className = "worldBuyButton";
  buy.hidden = true;
  buy.append(iconElement("coins"), document.createTextNode(" Buy"));
  buy.addEventListener("click", async function () {
    const id = buy.dataset.item;
    if (!id || !(await worldBuy(id))) return;
    const b = detailOf;
    if (b) b.click(); // (yours now: wear it)
  });
  close.appendChild(buy);
  showDetail(side.querySelector('[data-look][aria-pressed="true"]'));
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", async function () {
    if (preview) preview.stop();
    dialog.remove();
    if ((JSON.stringify(look) === JSON.stringify(before) && !outfitsChanged) || !worldNow) return;
    worldNow.settings = Object.assign({}, worldNow.settings, { avatar: look });
    worldMyLook = look;
    worldJoin(); // (the others see your new look)
    try {
      await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
    } catch (problem) {
      worldSays("Your look isn't saved: " + friendlyError(problem), false, true);
    }
  });
  document.body.appendChild(dialog);
  dialog.showModal();
}

async function worldPickQuality() {
  const now = worldQuality();
  const choices = [["low", "Low: fastest (no real shadows)"], ["medium", "Medium"], ["high", "High: the most detail"]];
  let dialog = document.getElementById("worldQualityDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldQualityDialog";
  const h = document.createElement("h3");
  h.textContent = "Picture quality";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Lower is faster on older phones. It looks the same style either way. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quality = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quality", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value !== now && worldNow) worldShow();
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// How far you see (the big world): nearer is lighter for older phones
function worldPickDistance() {
  const now = localStorage.getItem("sunrise-world-distance") || "normal";
  const choices = [["near", "Near: the lightest"], ["normal", "Normal"], ["far", "Far: see more of the world (slower)"]];
  let dialog = document.getElementById("worldDistanceDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldDistanceDialog";
  const h = document.createElement("h3");
  h.textContent = "How far you see";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "The land near you is drawn properly, and further off more simply, out to the mist. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.distance = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-distance", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (worldShown && worldShown.setDistance) worldShown.setDistance(worldDistance());
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// My Land's colour and light (being tried out: kept on this device; docs/design/MY_LAND_PART2_PRD.md)
const worldPresets = [
  ["classic", "Classic (as it was)"],
  ["a", "A. Soft natural daylight"],
  ["b", "B. Warm storybook sunlight"],
  ["c", "C. Muted painterly afternoon"],
];
const worldPresetName = () => (worldPresets.find(([v]) => v === localStorage.getItem("sunrise-world-preset")) || worldPresets[2])[1]; // (anything else: B)
function worldPickPreset() {
  const raw = localStorage.getItem("sunrise-world-preset");
  const now = worldPresets.some(([v]) => v === raw) ? raw : "b"; // (B: the look chosen for My Land; anything else counts as B too)
  let dialog = document.getElementById("worldPresetDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldPresetDialog";
  const h = document.createElement("h3");
  h.textContent = "Colour and light";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Try the new looks for your land: softer, natural colours and warmer light. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of worldPresets) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.preset = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", async function () {
      try {
        if (value === "b") localStorage.removeItem("sunrise-world-preset");
        else localStorage.setItem("sunrise-world-preset", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value === now || !worldNow || worldMap().big || worldMap().preview || worldMap().indoor) return;
      // (the land is drawn again in its new colours, with your changes)
      worldStopKeepChunks = false;
      try {
        await worldShow();
      } catch (problem) {
        worldSays("Couldn't change the colour and light: " + friendlyError(problem), false, true);
      }
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
async function worldCredits() {
  let packs = [];
  try {
    const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    const response = await fetch(new URL("../../assets/world/registry.json", base).href);
    packs = (await response.json()).packs || [];
  } catch (problem) {
    // (offline: still say the main thing)
  }
  const words = packs.length ? packs.map((p) => p.name + ": " + p.author + " (" + p.licence + ")").join(" · ") : "Models by Kay Lousberg (KayKit, CC0) and made in Sunrise.";
  tellUser("Who made the models", { words: words + ". The 3D is drawn with Three.js (MIT licence)." });
}

// ----- Take a photo: the island as you see it (no buttons in it) -----
function worldTakePhoto() {
  if (!worldShown || !worldWalk) return;
  const v = worldShown.view;
  let picture = "";
  try {
    v.renderer.render(v.scene, v.camera); // (drawn now, so the picture is there to copy)
    picture = v.renderer.domElement.toDataURL("image/jpeg", 0.9);
  } catch (problem) {
    return worldSays("Couldn't take a photo: " + friendlyError(problem), false, true);
  }
  // (a flash)
  const flash = document.createElement("div");
  flash.className = "worldFlash";
  document.getElementById("worldApp").appendChild(flash);
  setTimeout(() => flash.remove(), 450);
  let dialog = document.getElementById("worldPhotoDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldPhotoDialog";
  const h = document.createElement("h3");
  h.append(iconElement("camera"), document.createTextNode(" Your photo"));
  const img = document.createElement("img");
  img.className = "worldPhotoPicture";
  img.alt = "A photo of " + ((worldNow && worldNow.name) || "the island");
  img.src = picture;
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = "Keep it as one of your drawings (and draw on it), or save it to this device.";
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const keep = document.createElement("button");
  keep.type = "button";
  keep.id = "worldPhotoKeep";
  keep.append(iconElement("brush"), document.createTextNode(" Draw on it"));
  keep.addEventListener("click", async function () {
    dialog.close();
    dialog.remove();
    const pic = new Image();
    pic.src = picture;
    try {
      await pic.decode();
    } catch (problem) {
      return;
    }
    const title = ("Photo of " + ((worldNow && worldNow.name) || "my island")).slice(0, 60);
    await closeWorld();
    await startFromTemplate({ title, picture: pic, parts: [] }); // (a new drawing, saved straight away: templates.js)
  });
  const save = document.createElement("a");
  save.className = "worldPhotoSave";
  save.href = picture;
  save.download = "sunrise-world-photo.jpg";
  save.append(iconElement("download"), document.createTextNode(" Download"));
  const close = document.createElement("button");
  close.type = "button";
  close.className = "primary";
  close.textContent = "Not now";
  close.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.append(keep, save, close);
  dialog.append(h, img, note, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
document.addEventListener("keydown", function (e) {
  const app = document.getElementById("worldApp");
  if (!app || app.hidden || !worldShown || worldMode !== "play" || e.code !== "KeyR" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]")) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  worldTakePhoto();
});

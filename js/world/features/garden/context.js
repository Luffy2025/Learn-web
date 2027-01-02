// Sunrise World: the farm window's own part (docs/design/GARDEN_FARM_PRD.md, stage 3c): your farm's state, its pictures,
// every call to the farm's server and the window's context, made from Sunrise's services alone. The same window opens in
// World (index.js: its hooks draw the 3D, wiggle crops, set World's coins, pause and go again) and from Sunrise's
// Dashboard (outside.js: no hooks, nothing of World made). It imports only the window's own modules (the layer check:
// "the farm window").
//   createFarm(services, hooks): { farm, call, act, context, open, loadSprites, stale, words }
//     services(): { Server, iconElement, askYesNo, friendlyError, openReport, assetsBase }
//     hooks (each may be left out): answered(name, args, answer): your farm's state changed by an answer; seen(id,
//     answer): a friend's farm read; helped(id, answer); coins(n): your Sunrise coins after an exchange; closed(): the
//     window closed
import * as G from "./grow.js";
import { openFarm, sayInFarm } from "./farm.js";

// (each picture's address carries this module's version, as every Sunrise file: sw.js keeps a saved copy of a file for
// good, so a new sheet needs a new address)
const VERSION = new URL(import.meta.url).search;
// (an update not on the server yet: its functions or tables aren't there)
export const missing = (problem) => /schema cache|does not exist|PGRST20[0-9]|42P01|42883/i.test(String((problem && (problem.message || problem.code)) || problem));
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));
// (said kindly before its update is on the server: only when the function called isn't there (PostgREST's PGRST202). Any
// other problem, a "does not exist" from inside a function the server has too, is said as it is: the real reason, so a
// fault on the server is never passed off as "not ready")
const notThere = (problem) => /PGRST202|Could not find the function/i.test(String((problem && [problem.code, problem.message].join(" ")) || problem));
const notYetWith = (words) => (problem) => {
  if (notThere(problem)) throw Object.assign(new Error(words), { notReady: true });
  throw problem;
};
const notYet = notYetWith("Friends' farms aren't ready on the server yet. Please try again later."); // (update 39)
const notYet40 = notYetWith("Picking and tricks aren't ready on the server yet. Please try again later."); // (update 40)
const notYet41 = notYetWith("Inviting isn't ready on the server yet. Please try again later."); // (update 41)

export function createFarm(services, hooks = {}) {
  const server = () => services().Server;
  const words = (problem) => (services().friendlyError ? services().friendlyError(problem) : String((problem && problem.message) || problem));
  let sprites = null; // (the farm's pictures: assets/world/sunrise/farm_sprites.json, and where its sheet is)
  let opening = 0; // (each window opening's number: an older one's answer is dropped)
  const w = {
    farm: null, // (your farm's state: { rows, data, offset, ready, problem })
    words,
  };
  // (a call to the farm's server: its answer becomes your farm's state; an older answer never replaces a newer one)
  w.call = async (name, ...args) => {
    const mine = w.farm;
    const answer = await server()[name](...args);
    gifted(answer); // (opened on the server: kept even when this answer is too old to be your farm's state)
    if (w.farm !== mine || !w.farm) return answer;
    if (answer && answer.plots && (!w.farm.data || Date.parse(answer.now) >= Date.parse(w.farm.data.now))) {
      w.farm.offset = G.clockFrom(Date.parse(answer.now), Date.now());
      w.farm.data = answer;
      if (hooks.answered) hooks.answered(name, args, answer);
    }
    thanked(answer);
    return answer;
  };
  // (an invite's reward, settled when you open your farm (update 41): said once, thanking you; never the friend's play)
  function thanked(answer) {
    const names = (answer && answer.invite_rewards) || [];
    if (!names.length) return;
    const who = names.length === 1 ? names[0] : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
    sayInFarm("Thanks for inviting " + who + ": " + G.INVITE_BAGS * names.length + " bags of fertiliser and " + G.INVITE_GEMS * names.length + " gems.");
  }
  // (stage A: gifts from Sunrise, opened with your farm (farm_get, update 59: `sunrise_gifts`, never the day's `gifts`):
  // kept till the window shows their card (World may read the farm with no window open); a Build thing among them: the
  // core told; the levels they reached: the window's level-up card)
  const waiting = { gifts: [], levels: [], mail: [], mailSeeds: [], mailGems: 0, news: false, eventEnd: null };
  function gifted(answer) {
    if (answer && answer.event_end && typeof answer.event_end === "object") waiting.eventEnd = answer.event_end; // (stage 7c1: said once, by the window)
    if (answer && answer.trip_news === true) waiting.news = true; // (stage 6t: the change's card, kept till the window says it)
    // (stage 6a1: postcards come while your pet's away (farm_get's trip_mail, however it was read: the window, or World's
    // field with none open): kept till the window says them, a place's gems with them)
    const m = answer && answer.trip_mail;
    if (m && Array.isArray(m.cards) && m.cards.length) {
      waiting.mail.push(...m.cards);
      waiting.mailGems += Number(m.gems || 0);
    }
    if (m && Array.isArray(m.seeds) && m.seeds.length) waiting.mailSeeds.push(...m.seeds); // (stage 6b2: seed packets by mail too)
    const list = (answer && Array.isArray(answer.sunrise_gifts) && answer.sunrise_gifts) || [];
    if (!list.length) return;
    waiting.gifts.push(...list.map((g) => String((g && g.words) || "a gift")));
    if (Array.isArray(answer.sunrise_levels)) waiting.levels.push(...answer.sunrise_levels);
    if (list.some((g) => g && g.ware) && hooks.earned) hooks.earned();
  }
  w.takeNews = () => {
    const n = waiting.news;
    waiting.news = false;
    return n;
  };
  w.takeEventEnd = () => {
    const e = waiting.eventEnd;
    waiting.eventEnd = null;
    return e;
  };
  w.takeMail = () => {
    if (!waiting.mail.length && !waiting.mailSeeds.length) return null;
    const got = { cards: waiting.mail.splice(0), seeds: waiting.mailSeeds.splice(0), gems: waiting.mailGems };
    waiting.mailGems = 0;
    return got;
  };
  w.takeGifts = () => (waiting.gifts.length ? { gifts: waiting.gifts.splice(0), levels: waiting.levels.splice(0) } : null);
  const seen = (id, a) => {
    if (hooks.seen) hooks.seen(id, a);
    return a;
  };
  // (the pictures: a crop's picture by its stage, from one sheet made from the crops' 3D models (tools/blender/
  // farm_sprites.py); none (no connection…): the coloured rounds stay)
  let spritesComing = null; // (asked twice at once: one fetch)
  w.loadSprites = () => (spritesComing = spritesComing || fetchSprites().finally(() => (spritesComing = null)));
  // (a paddock's pictures (farm_sprites.json's "paddock" or "paddock_big"): their addresses, the rooms' and decorations')
  const padLook = (p) => Object.assign(Object.fromEntries(Object.entries(p.files).map(([k, f]) => [k, sprites.base + f + VERSION])), { rooms: Object.fromEntries(Object.entries(p.rooms || {}).map(([n, f]) => [n, sprites.base + f + VERSION])), decos: Object.fromEntries(Object.entries(p.decos || {}).map(([n, f]) => [n, sprites.base + f + VERSION])), deco_order: p.deco_order || [], deco_boxes: p.deco_boxes || {}, px: p.px || [1, 1] });
  async function fetchSprites() {
    const at = services().assetsBase;
    if (sprites || !at) return;
    try {
      const base = at + "sunrise/";
      const map = await (await fetch(base + "farm_sprites.json" + VERSION)).json();
      sprites = Object.assign({ url: base + (map.file || "farm_sprites.png") + VERSION, base }, map, { rows: Math.ceil(Object.keys(map.cells).length / map.cols) });
      // (stage 6b2: the second sheet (the travel crops): its own picture, fetched only when one of its crops is shown; its
      // crops' sizes, feet and boxes with the first's, looked up by name as every crop's)
      const s2 = map.sheet2;
      if (s2) {
        sprites.sheet2 = { url: base + s2.file + VERSION, cols: s2.cols, rows: Math.ceil(Object.keys(s2.cells).length / s2.cols), cells: s2.cells };
        sprites.metres = Object.assign({}, map.metres, s2.metres);
        sprites.feet = Object.assign({}, map.feet, s2.feet);
        sprites.boxes = Object.assign({}, map.boxes, s2.boxes);
      }
      // (the farm rework, stage 3a1: the growing stages' sheets (each crop's leafy and bloom cells), a list: one sheet a
      // crop batch, fetched when one of its cells is shown; their sizes, feet and boxes with the rest)
      sprites.more = (map.more || []).map((m) => ({ url: base + m.file + VERSION, cols: m.cols, rows: Math.ceil(Object.keys(m.cells).length / m.cols), cells: m.cells }));
      for (const m of map.more || []) {
        sprites.metres = Object.assign({}, sprites.metres, m.metres);
        sprites.feet = Object.assign({}, sprites.feet, m.feet);
        sprites.boxes = Object.assign({}, sprites.boxes, m.boxes);
      }
    } catch (problem) {
      sprites = null;
    }
  }
  // (the window's first pictures, fetched while the server answers, not after)
  function picturesAhead() {
    if (!sprites || typeof Image === "undefined") return;
    // (the stages' sheets not among them (the final review: eight sheets, about 780 KB, for a field that shows one or two):
    // each fetched when a cell of it is painted)
    for (const url of [sprites.url, sprites.field && sprites.base + sprites.field.file + VERSION]) if (url) new Image().src = url;
  }
  function paint(el, crop, stage) {
    const name = stage === "seed" ? "mound" : stage === "sprout" ? "sprout" : crop;
    // (its cell in the first sheet, or the second's (stage 6b2: the travel crops): an older page has only the first, and
    // draws a travel crop as a coloured round)
    const first = sprites ? sprites.cells[name] : undefined;
    const sheet = first !== undefined && first !== null ? sprites : sprites && sprites.sheet2 && sprites.sheet2.cells[name] !== undefined ? sprites.sheet2 : (sprites && (sprites.more || []).find((m) => m.cells[name] !== undefined)) || null;
    const at = sheet ? sheet.cells[name] : undefined;
    if (at === undefined || at === null) return;
    const col = at % sheet.cols;
    const row = Math.floor(at / sheet.cols);
    el.classList.add("sprite");
    el.style.backgroundImage = "url(" + JSON.stringify(sheet.url) + ")";
    el.style.backgroundSize = sheet.cols * 100 + "% " + sheet.rows * 100 + "%";
    el.style.backgroundPosition = (sheet.cols > 1 ? (col / (sheet.cols - 1)) * 100 : 0) + "% " + (sheet.rows > 1 ? (row / (sheet.rows - 1)) * 100 : 0) + "%";
    el.dataset.sprite = name;
  }
  // (stage 5c3: a bubble's picture from the bubble sheet (farm_bubbles.webp, its own slots): the mosquito cloud on an
  // animal's card)
  function paintBubble(el, slot) {
    const b = sprites && sprites.bubbles;
    const at = b && b.slots && b.slots[slot];
    if (at === undefined || at === null || !b.slot) return;
    const n = Math.round(b.px[0] / b.slot);
    el.classList.add("sprite");
    el.style.backgroundImage = "url(" + JSON.stringify(sprites.base + b.file + VERSION) + ")";
    el.style.backgroundSize = n * 100 + "% 100%";
    el.style.backgroundPosition = (n > 1 ? (at / (n - 1)) * 100 : 0) + "% 0%";
    el.dataset.sprite = slot;
  }
  // (stage 6b1: a homecoming that brought souvenirs (a send can land an overdue trip too): the core reads the earned list
  // again, so a decoration's in Build at once (any souvenir: the rows may be from before update 65; it's one small read))
  function broughtThing(answer) {
    if (answer && answer.landed && (answer.landed.souvenirs || []).length && hooks.earned) hooks.earned();
    return answer;
  }
  // (stage H: planting from the hotbar in 3D: the window's own call, its own request id)
  w.act = (plots, what, crop) => w.call("farmAct", plots, what, crop || null, request());
  // The window's context: everything it needs, nothing of World's
  w.context = () => ({
    G,
    state: () => w.farm,
    now: () => Date.now() + (w.farm ? w.farm.offset : 0),
    act: (plots, what, crop) => w.call("farmAct", plots, what, crop || null, request()),
    buy: (crop, n) => w.call("farmBuy", crop, n, request()),
    sell: (items) => w.call("farmSell", items, request()),
    buyPlot: () => w.call("farmBuyPlot", request()),
    buyBigBed: () => w.call("farmBuyBigBed", request()), // (stage 4e)
    // (stage 5a1: the ranch: the paddock, animals, names, swapping, the trough, collecting)
    buyPaddock: () => w.call("farmBuyPaddock", request()),
    buyRoom: () => w.call("farmBuyRoom", request()), // (stage 5a2)
    // (stage 5b1; 5b3a: a ware bought is earned: the core asked to read its list again)
    merchantBuy: (thing) => w.call("farmMerchantBuy", thing, request()).then((a) => (/^ware:/.test(thing) && hooks.earned && hooks.earned(), a)),
    merchantAsk: (ware) => w.call("farmMerchantAsk", ware, request()), // (stage 5b3a: a ware asked for next)
    // (stage M: the farm's testers (asked once a window opening: false before update 53, never an error) and their panel)
    isTester: () => Boolean(w.farm && w.farm.tester),
    // (stage A: Sunrise's admin (asked once a window opening, for a tester only: false before update 59, never an error):
    // the panel's Me / a player / everyone, the name check, big messages, what you've sent)
    isAdmin: () => Boolean(w.farm && w.farm.admin),
    adminWho: (name) => server().adminWho(name),
    adminSent: () => server().adminSent(),
    adminTakeBack: (kind, id) => server().adminTakeBack(kind, id),
    bigMessageSend: (target, words) => server().bigMessageSend(target, words, request()),
    takeGifts: () => w.takeGifts(),
    takeMail: () => w.takeMail(), // (stage 6a1)
    takeNews: () => w.takeNews(), // (stage 6t)
    takeEventEnd: () => w.takeEventEnd(), // (stage 7c1)
    earnedAgain: () => hooks.earned && hooks.earned(), // (stage 6b1: a homecoming welcomed on another device: Build read again)
    tester: (tool, arg) => w.call("farmTester", tool, arg, request()).then((a) => (((tool === "give" && arg && arg.ware) || tool === "start_over") && hooks.earned && hooks.earned(), a)), // (update 82: starting over takes the farm's Build things away)
    guard: (plot, n) => w.call("farmGuard", plot, n, request()), // (stage P: guard berries on a crop)
    // (stage 6a1: your pet's trips: send it with a bag ({ item: count }), bring it home, the album (its own read); Your look
    // from World (none on the Dashboard))
    tripSend: (length, bag) => w.call("farmTripSend", length, bag, request()).then(broughtThing),
    tripGo: (length, friend) => w.call("farmTripGo", length, friend || null, request()).then(broughtThing), // (stage 6t: no bag; stage 6c2: a friend invited, only when update 71's there)
    tripJoin: (inviter) => w.call("farmTripJoin", inviter, request()).then(broughtThing), // (stage 6c2)
    tripDecline: (inviter) => w.call("farmTripDecline", inviter, request()),
    tripFriends: () => w.call("farmTripFriends"),
    together: () => w.call("farmTogether"),
    merchantBerry: () => w.call("farmMerchantBerry", request()), // (stage 6t: the merchant's travel berry seed)
    spareSell: (card, copies) => w.call("farmSpareSell", card, copies, request()), // (stage F1: a spare postcard sold)
    tripHome: () => w.call("farmTripHome", request()).then(broughtThing),
    album: () => server().farmAlbum(),
    shelf: () => server().farmShelf(), // (stage 6b1: the souvenirs found)
    // (stage 6c1: swaps: the reads on their own, the steps as the farm's (their answers the farm's))
    swapFriends: () => server().farmSwapFriends(),
    swapSpares: (friend) => server().farmSwapSpares(friend),
    swaps: () => server().farmSwaps(),
    swapOffer: (friend, give, take) => w.call("farmSwapOffer", friend, give, take, request()),
    swapAnswer: (id, yes) => w.call("farmSwapAnswer", id, yes, request()),
    swapBack: (id) => w.call("farmSwapBack", id, request()),
    swapOff: (friend, off) => w.call("farmSwapOff", friend, off, request()),
    openLook: hooks.openLook ? () => hooks.openLook() : null,
    canOpenLook: () => Boolean(hooks.canOpenLook && hooks.canOpenLook()),
    // (a picture in the assets' sunrise folder, with the page's version (the service worker keeps each address for good))
    picture: (path) => {
      const at = services().assetsBase;
      return at ? at + "sunrise/" + path + VERSION : null;
    },
    buyAnimal: (kind) => w.call("farmBuyAnimal", kind, request()),
    letGo: (id) => w.call("farmLetGo", id, request()), // (stage F2: an animal let go)
    fieldDecoBuy: (deco) => w.call("farmFieldDecoBuy", deco, request()), // (stage 7b1: a field decoration bought)
    fieldDecoShow: (spot, deco) => w.call("farmFieldDecoShow", spot, deco, request()), // (and what a spot shows)
    // (stage 7c1: an event's step claimed (step null: all reached); the stall (the post: Build's list read again); the
    // testers' start, end and reset)
    // (stage 7c2a: a premium thing for Build claimed: the core reads the earned list again, so Build unlocks it)
    eventClaim: (event, step) => w.call("farmEventClaim", event, step === undefined ? null : step, request()).then((a) => (a && (a.claimed || []).some((x) => x.what === "thing" && !x.had) && hooks.earned && hooks.earned(), a)), // (stage 7f: the year's lantern too)
    eventPremiumBuy: (event) => w.call("farmEventPremiumBuy", event, request()), // (stage 7c2a: the premium side)
    animalCoat: (animal, coat) => w.call("farmAnimalCoat", animal, coat || null, request()), // (a coat on, or off)
    eventBuy: (ware) => w.call("farmEventBuy", ware, request()).then((a) => (a && a.bought && (a.bought.ware === "post" || /^zodiac:/.test(a.bought.ware)) && hooks.earned && hooks.earned(), a)),
    testerEvent: (tool, pick) => w.call("farmTesterEvent", tool, request(), pick || null), // (stage 7f: Start it now with a year picked)
    // (stage 7a: an achievement's stars claimed; a trophy given: the core reads the earned list again, so Build unlocks it)
    achClaim: (n) => w.call("farmAchClaim", n, request()).then((a) => ((a && (a.trophies_given || []).length && hooks.earned && hooks.earned()), a)),
    nameAnimal: (id, name, favourite) => w.call("farmNameAnimal", id, name, favourite, request()),
    swapAnimal: (comeIn, goOut) => w.call("farmSwapAnimal", comeIn, goOut, request()),
    trough: (what, n) => w.call("farmTrough", what, n, request()),
    collect: (ids) => w.call("farmCollect", ids || null, request()),
    soil: () => w.call("farmSoil", request()),
    exchange: async (n) => {
      const a = await w.call("farmExchange", n, request());
      if (a && typeof a.coins === "number" && hooks.coins) hooks.coins(a.coins);
      return a;
    },
    claim: (what) => w.call("farmClaim", what, request()),
    reload: () => w.call("farmGet"),
    // (friends (update 39): straight to the server, never through call(): a friend's farm is never taken for yours;
    // helping gives you XP, so your level and XP are taken from its answer)
    friends: () => server().farmFriends().catch(notYet),
    // (stage 4c: the crop book's finds: straight to the server, its own shape)
    finds: () => server().farmFinds(),
    visitFarm: async (id) => seen(id, await server().farmVisit(id)),
    help: async (id, plots) => {
      const a = seen(id, await server().farmHelp(id, plots, request()));
      if (a && a.me && w.farm && w.farm.data && w.farm.data.farm) Object.assign(w.farm.data.farm, { level: a.me.level, xp: a.me.xp });
      if (hooks.helped) hooks.helped(id, a);
      return a;
    },
    // (update 57: brushing a real friend's animal, feeding their trough with your grass: your level, XP and warehouse from
    // the answer (the grass you gave, the share or eggs you got))
    brush: async (id, animal) => {
      const a = seen(id, await server().farmBrush(id, animal, request()));
      if (a && a.me && w.farm && w.farm.data) Object.assign(w.farm.data, { items: a.me.items || w.farm.data.items }), w.farm.data.farm && Object.assign(w.farm.data.farm, { level: a.me.level, xp: a.me.xp });
      return a;
    },
    feedFriend: async (id, n) => {
      const a = seen(id, await server().farmFeedFriend(id, n === undefined ? null : n, request()));
      if (a && a.me && w.farm && w.farm.data) Object.assign(w.farm.data, { items: a.me.items || w.farm.data.items }), w.farm.data.farm && Object.assign(w.farm.data.farm, { level: a.me.level, xp: a.me.xp });
      return a;
    },
    // (update 61: mosquitoes on a real friend's animal (your level, XP, gold and bag from the answer); waving them off a
    // friend's (help: the same) or yours (your farm's answer, through call()))
    mosquito: async (id, animal) => {
      const a = seen(id, await server().farmMosquito(id, animal, request()));
      if (a && a.me && w.farm && w.farm.data) Object.assign(w.farm.data, { items: a.me.items || w.farm.data.items, wallet: Object.assign({}, w.farm.data.wallet, { gold: a.me.gold }) }), w.farm.data.farm && Object.assign(w.farm.data.farm, { level: a.me.level, xp: a.me.xp });
      return a;
    },
    wave: async (id, animal) => {
      if (!id) return w.call("farmWave", null, animal, request());
      const a = seen(id, await server().farmWave(id, animal, request()));
      if (a && a.me && w.farm && w.farm.data) Object.assign(w.farm.data, { wallet: Object.assign({}, w.farm.data.wallet, { gold: a.me.gold }) }), w.farm.data.farm && Object.assign(w.farm.data.farm, { level: a.me.level, xp: a.me.xp });
      return a;
    },
    log: () => server().farmLog().catch(notYet),
    thank: (id) => server().farmThank(id, request()),
    // (inviting a friend without a farm (update 41): a call of its own; before it, said kindly)
    invitable: () => server().farmInvitable().catch(notYet41),
    invite: (id) => server().farmInvite(id, request()).catch(notYet41),
    // (picking (your warehouse and gold from its answer), tricks, your dogs (your farm's answer); update 40)
    pick: async (id, plots) => {
      const a = seen(id, await server().farmPick(id, plots, request()).catch(notYet40));
      if (a && a.me && w.farm && w.farm.data) Object.assign(w.farm.data, { items: a.me.items, wallet: Object.assign({}, w.farm.data.wallet, { gold: a.me.gold }) });
      return a;
    },
    // (update 47: a trick uses one from your bag: your items with its answer, as a pick's)
    trick: async (id, plot, kind) => {
      const a = seen(id, await server().farmTrick(id, plot, kind, request()).catch(notYet40));
      if (a && a.me && a.me.items && w.farm && w.farm.data) w.farm.data.items = a.me.items;
      return a;
    },
    // (update 48: a gift from a friend's special plant: your items with its answer)
    takeGift: async (id, plot) => {
      const a = seen(id, await server().farmTakeGift(id, plot, request()));
      if (a && a.me && a.me.items && w.farm && w.farm.data) w.farm.data.items = a.me.items;
      return a;
    },
    set: (what, value) => w.call("farmSet", what, value, request()).catch(notYet40),
    dog: (what, n) => w.call("farmDog", what, n, request()).catch(notYet40),
    // (Sunrise's own: blocking (asked first) and the Report window)
    block: async (id, name) => {
      const yes = await services().askYesNo("Block " + name + "?", { words: "You stop being friends, and they can't message you, send you friend requests or visit your farm. They won't be told.", yes: "Block", danger: true });
      if (!yes) return false;
      await server().blockUser(id);
      return true;
    },
    report: (id) => (services().openReport ? services().openReport(id, null) : null),
    words,
    icon: (name) => services().iconElement(name),
    paint,
    paintBubble, // (stage 5c3)
    // (the slanted field: its picture, and each picture's metres across and foot point; the camera is grow.js's
    // FIELD_VIEW, so the field still works with none of this (plain soil diamonds))
    // (stage 4e: World's hooks for the big bed (none on the Dashboard's window): See it after a giant's harvest; is there
    // room beside the field for it (null: not known here))
    seeIt: hooks.seeIt ? () => hooks.seeIt() : null,
    bedRoom: () => (hooks.bedRoom ? hooks.bedRoom() : null),
    paddockRoom: () => (hooks.paddockRoom ? hooks.paddockRoom() : null), // (stage 5a1: room beside the field for the paddock?)
    // (the farm rework, stage 2c2: World's hooks for making the paddock the big one (none on the Dashboard's window))
    paddockBigger: () => (hooks.paddockBigger ? hooks.paddockBigger() : null),
    paddockMove: () => (hooks.paddockMove ? hooks.paddockMove() : Promise.resolve(false)),
    paddockKeep: () => (hooks.paddockKeep ? hooks.paddockKeep() : null),
    paddockAsk: () => (hooks.paddockAsk ? hooks.paddockAsk() : Promise.resolve()),
    field: () => ({
      bigbed: sprites && sprites.bigbed ? { picture: sprites.base + sprites.bigbed.file + VERSION, foot: sprites.bigbed.foot, giants: Object.fromEntries(Object.entries(sprites.bigbed.giants).map(([id, f]) => [id, sprites.base + f + VERSION])) } : null,
      picture: sprites && sprites.field ? sprites.base + sprites.field.file + VERSION : null,
      // (stage 5a1: the paddock slantwise, its hay full, half and none)
      paddock: sprites && sprites.paddock ? padLook(sprites.paddock) : null, // (stage 5a2: and the room's pictures, laid over it; 5b2: the decorations')
      paddock_big: sprites && sprites.paddock_big ? padLook(sprites.paddock_big) : null, // (the farm rework, stage 2c2: the big paddock's)
      // (stage 5a2: the bubbles' atlas: its address, its slots (a good's id → its slot) and how many: the sheet's own)
      bubbles: sprites && sprites.bubbles ? { url: sprites.base + sprites.bubbles.file + VERSION, n: Math.round(sprites.bubbles.px[0] / sprites.bubbles.slot), slots: sprites.bubbles.slots } : null,
      metres: (sprites && sprites.metres) || null,
      feet: (sprites && sprites.feet) || null,
      boxes: (sprites && sprites.boxes) || null,
      // (stage 7b1: the field's decorations as pieces: their sheet, its size, and each decoration's pieces (each its cell on
      // the sheet, its place over the field's picture as shares of it, its foot in the field's metres))
      decos: sprites && sprites.field_decos ? { url: sprites.base + sprites.field_decos.file + VERSION, px: sprites.field_decos.px, pieces: sprites.field_decos.pieces } : null,
      sprites: Boolean(sprites),
    }),
    askYesNo: (question, details) => services().askYesNo(question, details),
    closed: () => {
      opening++;
      if (hooks.closed) hooks.closed();
    },
  });
  // Opening the window: your farm read again (made the first time; before update 38, said kindly); `visit`: straight to
  // that friend's farm (the window says it's loading till then, never your farm with its tools first); `place` (stage
  // H: from the hotbar): "shop" or "shop:<tab>" (stage S1: seeds, pets, items, rare), "warehouse", or "seeds" (the seed
  // picker), "trips:album:<place>" (stage 6b1), or a function of your farm once it's read giving one of these (a souvenir
  // decoration's place, known only from the rows). Answers, when your farm is ready and this is still the newest opening,
  // { again }: draws the window again (after World's 3D)
  w.open = async (visit, place) => {
    const me = ++opening;
    const was = w.farm && w.farm.ready ? w.farm : null;
    if (!was) w.farm = { rows: null, data: null, offset: 0, ready: false, problem: null };
    const mine = w.farm;
    const ctx = w.context();
    openFarm(ctx);
    try {
      // (an admin is asked about as soon as they're known to be a tester, not after everything else)
      const testing = Promise.resolve(server().farmIsTester ? server().farmIsTester().catch(() => false) : false);
      const adminning = testing.then((yes) => (yes === true && server().sunriseIsAdmin ? server().sunriseIsAdmin().catch(() => false) : false));
      const [rows, data, tester, admin] = await Promise.all([was ? was.rows : server().farmRows(), server().farmGet(), testing, adminning, w.loadSprites().then(picturesAhead)]);
      gifted(data); // (stage A: opened on the server with this reading: kept even if this opening is dropped)
      if (me !== opening || w.farm !== mine) return null;
      w.farm.rows = rows;
      w.farm.tester = tester === true;
      w.farm.admin = admin === true;
      if (!w.farm.data || Date.parse(data.now) >= Date.parse(w.farm.data.now)) {
        w.farm.data = data;
        w.farm.offset = G.clockFrom(Date.parse(data.now), Date.now());
      }
      thanked(data); // (said from this reading only: never an older one's again)
      w.farm.ready = true;
      w.farm.problem = null;
    } catch (problem) {
      if (me !== opening || w.farm !== mine) return null;
      // (the farm's own function not there (a server catching up after an update, or before it): "not ready"; something
      // missing inside it is a fault: said with the server's own words, so it can be put right, never passed off as "not
      // ready")
      if (!w.farm.ready) {
        const said = String((problem && (problem.message || problem.code)) || problem).slice(0, 160);
        w.farm.problem = notThere(problem) ? "The farm isn't ready on the server yet. Please try again in a minute." : missing(problem) ? "The farm couldn't open: the server said \"" + said + "\". Please tell us." : words(problem);
      }
    }
    if (w.farm.ready && visit) {
      if (me === opening && w.farm === mine && ctx.visit) await ctx.visit(visit);
      return null;
    }
    openFarm(ctx);
    if (!w.farm.ready) return null;
    // (a place can be worked out from the farm once it's read: stage 6b1's souvenir decoration, the album at its place)
    const at = typeof place === "function" ? place(w.farm) : place;
    if (at === "seeds" && ctx.openPicker) ctx.openPicker();
    else if (at && ctx.openPanel) ctx.openPanel(at);
    return { again: () => me === opening && w.farm === mine && openFarm(ctx) };
  };
  // (leaving: an answer still on its way is dropped)
  w.stale = () => opening++; // (gifts not yet shown wait: this whole state goes at sign-out (a new World, a new window))
  return w;
}

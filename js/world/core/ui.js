// Sunrise World's core: the screen's slots (docs/WORLD-ARCHITECTURE.md → The
// screen's slots). Features never write into another part's buttons: they ask
// for a slot, and the core puts it in its place (docs/UI.md).
//   game.ui.sideButton({ id, label, title, ariaLabel, className, icon, order, hidden, when, run })
//   game.ui.playButton({ … the same })      the buttons by the stick
//   game.ui.menuItem({ icon, label, order, when, run })   the ⋮ menu; label can be a function of the game
//   game.ui.keys({ key, when, run })        keyboard keys (taken up as features move)
// order: smaller first (the same order: the order they were added in).
// when(game): shown only when it's true (a menu item: when the menu opens).

const KINDS = ["side", "play", "menu", "keys"];

/**
 * @param {Document} [doc] the page (none: only lists, for checking in Node)
 * @param {(name: string) => Element} [makeIcon] an icon by its name (Sunrise's iconElement)
 */
export function createUI(doc, makeIcon) {
  /** @type {Record<string, any[]>} */
  const slots = { side: [], play: [], menu: [], keys: [] };
  let added = 0;
  const add = (kind) => (entry) => {
    if (!entry || (kind !== "keys" && !entry.label)) throw new Error("World's " + kind + " slot: an entry needs a label");
    slots[kind].push(Object.assign({ order: 100 }, entry, { added: added++ }));
  };
  // The entries of one kind that show now, in order
  const entries = function (kind, game) {
    if (!KINDS.includes(kind)) throw new Error("World's screen has no slot called " + JSON.stringify(kind));
    return slots[kind].filter((e) => !e.when || e.when(game)).sort((a, b) => a.order - b.order || a.added - b.added);
  };
  const button = function (e) {
    const b = doc.createElement("button");
    b.type = "button";
    if (e.id) b.id = e.id;
    if (e.className) b.className = e.className;
    if (e.title) b.title = e.title;
    b.setAttribute("aria-label", e.ariaLabel || e.label);
    if (e.hidden) b.hidden = true;
    const words = doc.createElement("span");
    words.textContent = e.label;
    b.append(words);
    if (e.icon && makeIcon) b.prepend(makeIcon(e.icon));
    if (e.run) b.addEventListener("click", e.run);
    return b;
  };
  return {
    sideButton: add("side"),
    playButton: add("play"),
    menuItem: add("menu"),
    keys: add("keys"),
    entries,
    // Put a kind's buttons into their place on the screen (once, when it's built)
    fill(kind, holder, game) {
      for (const e of entries(kind, game)) holder.append(button(e));
    },
    // The ⋮ menu as it is right now (for Sunrise's showMenu)
    menu(game) {
      return entries("menu", game).map((e) => ({ icon: e.icon, label: typeof e.label === "function" ? e.label(game) : e.label, action: e.run }));
    },
  };
}

// Sunrise World's feature: your pet, following you about (the first feature
// in the feature shape: docs/WORLD-ARCHITECTURE.md → Features). Which pet is
// part of your look (look.pet); its 3D model is shared with Together, which
// shows other people's pets (people/pet-model.js).
import { makePet } from "../../people/pet-model.js";

let pet = null; // (your pet while it's out, else null)

// Your pet out (or a different one): the one in your look, or kind if given
function start(game, kind) {
  stop();
  if (!game.shown || !game.me) return;
  const want = kind === undefined ? game.me.avatar().look().pet : kind;
  if (!want) return;
  pet = makePet(want);
  game.shown.view.scene.add(pet.object);
}
function stop() {
  if (pet) pet.stop();
  pet = null;
}

export default {
  name: "pets",
  // (on every map: it goes where you go)
  open(game) {
    start(game);
    game.on("look:changed", ({ avatar }) => start(game, avatar && avatar.pet)); // (you picked another pet, or none)
  },
  tick(game, dt) {
    if (!pet || !game.me || !game.shown) return;
    const s = game.me.spot();
    pet.tick(dt || 0, { x: s.x, y: s.y, z: s.z, face: s.face, sitting: s.mode !== "move" }, game.shown.groundAt);
  },
  close() {
    stop();
  },
  // (your pet now: the tests read it as worldPet, through core/compat.js)
  get pet() {
    return pet;
  },
};

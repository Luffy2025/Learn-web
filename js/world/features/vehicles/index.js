// Sunrise World's feature: boats and go-karts. Getting in and driving are
// walking's (people/walk.js); when you get out, where you left it is saved
// (on your island, or a friend's if you're a builder there; a visitor's
// goes back next time).
export default {
  name: "vehicles",
  open(game) {
    game.on("vehicle:left", ({ e, from }) => {
      if (!game.shown) return;
      if (game.session !== "own" && !game.canBuild) return game.shown.bumpsChanged(); // (a visitor: it goes back next time)
      game.shown.commit(e, from);
      game.save.soon();
    });
  },
};

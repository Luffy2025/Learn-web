# 0012. Things earned by play: a third kind of island thing, locked in Build until earned, never for coins

Status: Accepted (the product owner, 24 December 2026: "start 5b3"; docs/design/CORE_EARNED_THINGS_PRD.md, with the
Farm's stage 5b3)

## Context
World's core knows free things and things the Sunrise Shop sells for coins (`core/owned.js`, update 31's `shop_items`
and `inventory`). The Farm's travelling merchant is to sell new farm things for Build for acorns, earned only by play.
The product owner: they're locked in Build and say where they come from, and the farm is never a stand-in for Sunrise
coins. The only lock today is a coin price.

## Decision
- An island thing can be **earned by play**: its registry entry names the feature (`"earned": "garden"`) and says where
  in words (`"from"`). The core (`owned.js`) locks it until the server says you have it (loaded on its own: never touching the coins or the Shop; a core table `earned`, read by
  its owner only, written only through the internal `earn_item(who, item, source)` that a feature's server function
  calls after checking its own price).
- Build shows a locked earned thing with its `from` words; a tap asks its feature `whereToEarn(id)`. A feature that gives
  one asks the core to read the list again (`game.owned.refreshEarned()`, then `owned:changed`).
- Earned things are never in the Sunrise Shop, never for Sunrise coins or gems, and never for anything bought with money,
  directly or indirectly (a paid side of a pass included): `earn_item`'s sources are a fixed list of play sources.
  (Stage A, 25 December 2026: the list is `farm_merchant`, `farm_testing` and `farm_gift`: a thing given by Sunrise's
  admin from the Admin panel, opened with the player's farm; never bought. Stage 6b1, update 65: and `farm_trip`: a
  souvenir decoration your pet brings home from a trip, once that place's postcards are all found. Stage 7a, update 73:
  and `farm_achievement`: a trophy for the stars claimed from the farm's achievements (10, 30 and 48). Stage 7c1, update
  76: and `farm_event`: a thing from an event: bought at its stall with red lanterns (which come only from harvesting
  its crops: never from gems), the red lantern post first; and (stage 7f, update 83) from its steps: the year's lantern
  on its last step, or an earlier year's lantern at the stall. Amended by decision 0013 (stage 7c2a, update 78): and
  `farm_event_premium`: an event's premium side, paid with earned gems only (the lion dance lion first).)

## Consequences
- Any later reward that's a thing (events, trips, achievements: the Farm's R31, R32) uses the same path: a registry mark,
  a server function that calls `earn_item`, a `whereToEarn`.
- A placed thing isn't checked on the server (as today for Shop things); only having it is.
- Before the update is on the server, earned things stay locked, never free.

_Stage 7g1 (update 85, 29 December 2026): "red lanterns" here means the event's token: each kind of event has its own (Lunar New Year's red lanterns, Mid-Autumn's moon lanterns), the same rules for each._

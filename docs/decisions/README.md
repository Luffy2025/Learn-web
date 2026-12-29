# Decisions

Short records of the big decisions about how Sunrise is built, so nobody
has to work out later why it is the way it is. How and when to write one:
[PROCESS.md → Decision records](../PROCESS.md#decision-records).

| # | Decision | Status |
|---|---|---|
| [0001](0001-keep-threejs-no-engine.md) | World keeps Three.js; no game engine | Accepted |
| [0002](0002-core-and-features.md) | World is a core with features plugged in (not ECS) | Accepted |
| [0003](0003-maps-are-descriptions.md) | Each map is a description naming its land maker and generation rules | Accepted |
| [0004](0004-migrate-a-piece-at-a-time.md) | The redesign moves a piece at a time, World working after every step | Accepted |
| [0005](0005-the-screen-in-the-core.md) | World's screen logic moves into the core (`core/screen.js`) | Accepted |
| [0006](0006-broadcasts-are-events-requests-are-asks.md) | News is the lifecycle or an event; requests are asks; render keeps its catalogue | Accepted |
| [0007](0007-the-explore-world.md) | The Explore world is the product owner's map, with My Land's generation rules | Accepted |
| [0009](0009-editable-mesh-parts.md) | Model Maker parts can be editable meshes (Edit Mode) | Accepted |
| [0010](0010-gardening.md) | Gardening: plants on the server apart from the island; the hotbar is the garden's | Replaced by 0011 (in part) |
| [0011](0011-the-farm.md) | The Farm: played in a 2D farm screen; one farm per person; farm gold, earned gems, a limited exchange into Sunrise coins | Accepted |
| [0012](0012-things-earned-by-play.md) | Things earned by play: locked in Build until earned, never for coins | Accepted |
| [0013](0013-premium-plants-and-earned-gems.md) | An event's premium side: earned gems only; its plants crop as the free ones | Proposed |

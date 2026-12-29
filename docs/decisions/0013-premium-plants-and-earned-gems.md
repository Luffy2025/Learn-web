# 0013. An event's premium side: earned gems only; its plants crop as the free ones

Status: Accepted (the product owner, 29 December 2026: "Yes, build it"; the premium side's plants "can be sold for farm gold or red
lanterns"; docs/design/GARDEN_FARM_PRD.md, "The contract: stage 7c2")

## Context
R5 says gems never buy farm gold, and stage 7c1 says nothing bought with gems gives red lanterns. Decision 0012 says
an earned thing is never for anything bought with money, a paid side of a pass included. The product owner wants the
premium side (300 gems) to give special limited plants that sell for farm gold and give red lanterns, and Build things.

## Decision
- The premium side is paid with **earned gems only** (once gems can be bought, the ledger keeps them apart and the
  premium side never takes them). **Decision 0012 is amended**: its "never for Sunrise coins or gems (a paid side of a
  pass included)" gives way for an event's premium side, paid with earned gems; its things come by a source of their
  own, `farm_event_premium` (0012's `farm_event` stays red lanterns only).
- Its plants are **unlocked** by a premium step; their seeds are bought with **farm gold**, and each crops exactly as
  the event's free crop of its rhythm (the same sale, seed, fruit and red lanterns a harvest; fast fertiliser refused).
  Gems buy the look of a plant, never more farm gold or red lanterns a plot (a check in the numbers model).
- Gems never buy a step, red lanterns, acorns, goods or golden beans; an animal look from it goes on an animal you
  already have (never a new one that makes more).

## Consequences
- R5's rule reads "gems never buy farm gold, except an event's premium plants, which crop only as its free crops".
- The real-money PRD must keep bought gems off the premium side, or decide 0012 again.

_Stage 7g1 (update 85, 29 December 2026): "red lanterns" here means the event's token: each kind of event has its own (Lunar New Year's red lanterns, Mid-Autumn's moon lanterns), the same rules for each._

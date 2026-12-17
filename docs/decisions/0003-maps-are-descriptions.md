# 0003. Each map is a description naming its land maker and generation rules

Status: Accepted

## Context
Five land makers are chosen by an `if` chain on flags (`shared`, `bench`,
`isleTry`, `exploreTry`, `inside`). The product owner's rule is that My
Land's and the big world's generation rules never mix (CLAUDE.md).

## Decision
Every place is a map description in `js/world/maps/`: its id, its land
maker (from `js/world/land/`, plain JavaScript), the generation rules doc it
follows, its look, whether it's saved, whether you can build, who else can
be there. The core's map manager is the only code that reads them. Visiting
is a session ("own", "visiting", "preview"), not a map.

## Consequences
- Easier: a new place is one file; the rules each map follows are written in
  the code next to its land maker, so they can't get mixed by accident.
- Harder: map-specific behaviour has to be a setting in the description (or a
  feature's `maps` list), not a quick `if`.

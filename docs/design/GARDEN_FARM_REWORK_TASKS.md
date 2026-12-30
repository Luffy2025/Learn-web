# The Farm's rework: tasks

The tasks for [GARDEN_FARM_REWORK_PRD.md](GARDEN_FARM_REWORK_PRD.md). Stage 1 (the screens) in full; stages 2 to 4
written after stage 1's result, each from its own look at the code.

## How the work runs
One task at a time: read what it touches → code → its test → tick it, one line in the log. No review per task. Stops:
the end of the stage (a stage review, fixes, tests again, the Result, the product owner's sign-off, pushed), anything that
changes the PRD, a test failing twice for the same reason.

**Kept for the tests** (they click and read these): `#worldFarm`, `.farmTop`, `.farmTitle`, `.farmStats`, `.farmLevel`,
`.farmXp`, `.farmNav`, `.farmPlace[data-place]` with `aria-pressed`, `.farmBack`, `.farmDot`, `.farmTools` and its
buttons, `.farmSlant`, `.farmField`, `.farmPlot[data-plot]`, `.farmMarks`, `.farmPicker`, `.farmPanel`, `.farmOn`,
`.farmSaid`, the Field / Big bed / Ranch switch's buttons. New pieces get new class names; old ones move, never vanish.

## The board
| Stage | Tasks | Status |
|---|---|---|
| 1: the screens | T1.1 ☑ · T1.2 ☑ · T1.3 ☑ · T1.4 ☑ · T1.5 ☑ · T1.6 ☑ | built and reviewed: waiting for the product owner's sign-off |

## Stage 1: the screens (the task review taken in)

The narrow rules follow **the window's own width**, not the screen's (container queries, as `@container farm` already
does, farm.css:894), so the tests' in-page narrowing (steps84) reaches them; 568 × 320 gets its own browser size in
`tests/run.ps1` (checked that Edge opens it that small).

### T1.1 The frame and the places (the dock, the rail, More)
- **Change**: the window as three rows: the top bar; the body (the rail and the place's content side by side when the
  window is 600 px or wider and taller than 560, or on a phone on its side; the content alone on a narrow window); the
  dock (narrow windows only). `.farmNav` first in the keyboard order (as Sunrise's own `#appNav`), laid out as the rail
  or the dock. On a narrow window the dock shows Field, Shop, Friends, Tasks and More; More opens a sheet (the farm's
  cream look in both themes) with the rest as the same `.farmPlace` buttons (always in the window, each place exactly
  once, so the tests' `.click()` finds them), each with its dot; More's dot adds theirs up; More pressed and focused
  when one of its places is open. The rail: every place, an icon over a word (13 px, a long word on two lines; the
  event's own name, as UI.md says). A friend's farm: only Back to my farm (`.farmNav button` exactly 1). The content
  scrolls inside its own box. The dock above `--safe-bottom`; the sheet's pull-down never starts on it. One helper puts
  an arriving card at the top of the content area (the six places that add one after `.farmTop` use it). The Big bed
  and Ranch views, `.farmNote` and the farm from the Dashboard (outside.js) in the same frame.
- **Tests fixed first**: steps84's and steps85's width checks also check every scrolling box inside the window (the
  tools' row may scroll sideways); steps84 at 320 px; steps85 at 568 × 320.
- **Done when**: no sideways scroll on any place at 320, 360, 390 and 600 px wide, 1280 × 860, 844 × 390 and 568 × 320;
  the dock or rail as above; each place opens; More's dot; the 14 phone-size tests that click places pass unchanged.
- **Test**: steps84, steps85, steps123 (new).

### T1.2 The field first (the riskiest fits)
- **Change**: the Field place: the arriving cards (T1.1's helper), the Field / Big bed / Ranch switch as a row above the
  field, the field picture edge to edge (all its plots in view), the tools against the field's foot, then `.farmOn` /
  `.farmSaid`. The tools (up to 7): an icon over a small word (13 px) in one row that scrolls sideways when it must (at
  320 px), the held one lavender; the seed picker takes the tools' row while it's open (as the sideways layout does);
  dragging a held tool across plots as today. A phone on its side (568 × 320 and 844 × 390): a narrower rail (icons
  with words under them, 64 px), the field on the left at full height, the tools and line beside it; every plot's
  circle at least 24 px (UI.md's plot exception), checked as steps85 does at 667. The Big bed and Ranch views keep their
  own phone and sideways rules inside the content.
- **Tests fixed**: steps84's `small()` skips buttons scrolled out of view inside `.farmTools`.
- **Done when**: at 390 × 844 and 360 × 740 the field (all its plots), the tools and the dock on screen without
  scrolling; at 568 × 320 every plot's circle 24 px or more; a drag across plots plants them all.
- **Test**: steps123, steps84, steps85.

### T1.3 The top bar
- **Change**: `drawStats` and the CSS: one row: a round level badge with the XP as a ring (3:1 against the bar, the
  number inside), farm gold, gems, acorns once you have any, the guarding dog as an icon, Close. Kept for the tests:
  `.farmLevel` still says "Level N" (in the badge, for the screen reader), `.farmXp` stays the progress bar under the
  ring's look, the dog's words stay in `.farmStats` as hidden text, a friend's "Alex · level 1" exactly. The place's
  name shown under the heading in its own element, outside `.farmTitle` (which stays exactly "Your farm" / "Alex's
  farm": five tests compare it, and draw() rewrites its last text). At 320 px nothing wraps (the money shortens).
- **Done when**: one row at 320 px; the badge's spoken words; steps83, 86, 94, 104, 106 unchanged.
- **Test**: steps123; those.

### T1.4 Quieter plots
- **Change**: `drawField`'s marks: every mark element kept (the tests read them); the time inside each in its own span,
  hidden by CSS unless "Show times on plots" is on, the plot is pointed at or focused (staying while the pointer's on it;
  Escape closes it, after the picker and before the held tool), or it's the plot you're on. Kept on show always: a plot
  for sale's price, the padlock, Pick / Picked / Spotted, a gift, a problem's icon, the rare / precious / special signs.
  Ripe: the word "Ripe" kept in the mark's text for the tests and screen readers, shown as a small gold star shape (own
  shape, not colour alone) with a soft glow (still with calm motion). **Kept and tested, not built**: the line under the
  field already says what's next (`G.nextUp`: "ripe in …", "Ripe now: …"); a held tool already shows the plot as the
  finger goes down and acts on lift (`dragStart` / `dragEnd`). The setting "Show times on plots": a switch in More's
  sheet and at the rail's foot, saved on the device (`sunrise-farm-times`, off to start; it's your own setting, set on
  your farm).
- **Done when**: a full field shows no time until a plot is pointed at or focused; the kept marks there; the setting
  shows them all and is kept; steps83, 86, 92, 95 pass unchanged (their marks and times still in the elements).
- **Test**: steps123; those.

### T1.5 The other places in the frame
- **Change**: panels.js, ranch-window.js, trips-window.js, event-window.js, tester-window.js: each in the content area
  (no width of its own past it); the Shop's and the Crop book's grids as many across as fit.
- **Done when**: each place and Shop tab at 320 px with no sideways scroll, inside any scrolling box too.
- **Test**: steps84.

### T1.6 The stage's checks and docs
- **Change**: `tests/pages/steps123.js` (narrow: the dock, More's sheet, its dot, the top bar at 320, the field, tools
  and dock without scrolling, quiet plots, the setting kept; wide: the rail); UI.md's farm section (the dock, rail, More,
  top bar, quiet plots; the event's name on its button kept); TESTING.md; the PRD's Result.
- **Done when**: steps123 and every farm page test pass; `npm run check`; screenshots at 390 × 844 (the window narrowed
  in the page), 1280 × 860 and 844 × 390 (the browser's own size) looked at by me. **Stop**: the stage review, fixes,
  the Result, the product owner's sign-off.

## Task review (30 December 2026)

A fresh reviewer: no Blocker, 8 Major, all taken in: the width checks would stop checking once the content scrolls
inside its own box (they check every scrolling box now); 320 px and 568 × 320 unreachable by the tests (the window's own
width, its own browser size); plots under 24 px at 568 × 320 (a narrower rail, checked); seven tools don't fit one row
(icon over a small word, scrolling sideways at 320); arriving cards land outside the content (one helper); five tests
compare `.farmTitle` exactly (the place's name outside it; the dog's words kept as hidden text); "Next ripe" and "the
time first with a held tool" already built (kept and tested); hiding times would break steps83 (the time hidden by CSS
in its own span, every mark element kept). Also: places in More's sheet stay in the window so no test needs editing; the
event button keeps the event's name; the setting's place made one; `.farmNav` first in the keyboard order; More pressed
and focused for its places; the Big bed, Ranch, notes and the Dashboard's farm in the frame; More's sheet cream in the
dark theme; the grids "as many as fit"; Escape's order. Order: the frame and places first, then the field's fit.

## Log
- 30 Dec 2026 · T1.1–T1.6 · the frame, places (dock, More, rail), the field first, the top bar, quiet plots, the other
  places in the frame · steps123 and steps124 new; steps83, 84 added to; every farm page test passes; `npm run check` ·
  the stage review (3 Major) fixed · the PRD's "Result: stage 1".

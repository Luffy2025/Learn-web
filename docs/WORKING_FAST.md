# Working fast

Set by the product owner (December 2026): "every time I ask you to do something it takes hours: not acceptable." Most of that time went on screenshots, test reruns and work that was thrown away, not on code. Follow this every time.

## The rules

1. **Ask before building when a request could mean two things.** One question costs a minute; building the wrong thing costs an hour. Never build a guess and throw it away.
2. **Read only what you need.** Find the function you're changing (grep), read it, change it. Don't tour the codebase first.
3. **Write the code in one go.** Plan the whole change, then make it, not ten small edits each followed by a check.
4. **Check logic in Node, not the browser.** Anything that's plain JavaScript (terrain, the island maker, layouts, checks) runs in Node in under a second. Copy the module to the scratchpad with a `package.json` of `{"type":"module"}` and run it there.
5. **One test run, at the end.** Run only the test for what you changed (docs/TESTING.md says which), once, when the work is done. A little change never gets the full suite; a change to one part never gets the whole system's tests. Full suite only at the end of a whole PRD, after asking. The rules: docs/TESTING.md, "Testing effectively".
6. **Never run World tests in parallel.** They time out when more than one runs at once on this computer (software 3D). Run them one at a time (`-parallel 1`: since December 2026 it really is one at a time).
7. **Don't rerun for a known flaky check.** Note it and move on. Known flaky checks:
   - steps76: the brush dab (its soft edge is random).
   - steps67: the phone budget (random cows).
   - steps74: blob trees when the models load slowly.
   - steps74: "A path you paint out … stone paving" (its redraw is slow in the test browser: it failed at the old commit too, stage 6's measurement).
   - steps53: "Stop: back to editing" and "Escape: stop playing" when 8 tests run at once (a fixed 100 ms wait; alone it passes).
   - steps97: "a far-off chicken's bubble tapped 15 px off its middle" (the animals stand at random: another's bubble or
     body sometimes in front of the tap; 2 in 6 runs since the farm rework's stage 4a; to fix: the test puts them in place).
   - steps96: "Collect: 2 eggs" when a giant egg turns up by chance (1 in 50).
8. **Screenshots only when the product owner asks, or once for a final check.** Each one takes 2 to 5 minutes (the test browser draws 3D in software, about 1 frame a second).
   - At most one batch, two scenes at a time.
   - Get the scene script right in Node or by reading it first: a wrong camera wastes a whole run.
9. **Don't wait on background work you don't need.** Start it, keep working on something else, and come back when it's done.
10. **Collision: built into each model, checked all at once.** A model's collision is made in its Blender script (`k.collide_parts`, `k.collide_tree`, `k.collide_water`, `k.collide_none`, `k.collide_box`), never guessed from its look. `node tools/collide.mjs --report` checks every model in seconds; `npm run walkmap -- MAP` every map; Build mode shows a selected thing's collision. Fix by model, run it again. No screenshots, no walking round one place. If one problem has taken an hour, stop and ask. When research shows how studios do something, do it that way. The rules: docs/COLLISION.md.
11. **Report in a few lines.** What changed, what's tested, what needs the product owner. Don't restate the plan.

## Quick reference

| Task | Fast way | Slow way (don't) |
|---|---|---|
| Is the generated land right? | Node: numbers and checks, under 1 s | Screenshots |
| Did my change break World? | One `tests\run.ps1 -names stepsNN` | Four World tests at once |
| Does it look right? | One screenshot batch at the end | A batch after every tweak |
| Unclear request | Ask one question | Build both versions |
| Type errors | `npx tsc -p tsconfig.json` (seconds) | Wait for a browser test to fail |
| Quick checks for a small change | `npm run check -- --for FILE FILE` (only what those files can break) | All of `npm run check` after every edit |

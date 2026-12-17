# 0004. The redesign moves a piece at a time, World working after every step

Status: Accepted

## Context
A full rewrite would leave World broken for weeks and test everything at
once at the end. About 20 test files use World's shared names (`worldShown`
about 400 times, `worldWalk` about 300, `worldBuilder` about 200).

## Decision
Use the **strangler fig** pattern: the new core grows round the old code
and takes over one part at a time ([the migration plan](../WORLD-ARCHITECTURE.md#the-migration-plan)).
`core/compat.js` keeps the old names working for the tests. Nothing the
player can see changes in any step. Each step follows PROCESS.md and runs
its own test. Phase 5 (finish) is part of the plan, so it doesn't stay
half-moved.

## Consequences
- Easier: World works after every step; a problem shows up in the step that
  caused it; the work can pause between phases.
- Harder: for a while there are two ways of doing things (old and new), and
  `compat.js` has to be kept until phase 5.

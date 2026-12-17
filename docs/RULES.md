# Rules for working on Sunrise

These are the product owner's rules for how changes are made. A new rule
is only added here when the product owner says yes.

1. **Test what you changed; the full suite only at the end of a big
   feature, and ask first.** Most of the time, run only the tests for the
   parts that changed (TESTING.md has a map of which tests cover what).
   The full test suite is only for the end of a big feature, and the
   product owner is asked before it's started. Update the docs
   (PROJECT.md, SETUP-ONLINE.md, TESTING.md) once, at the end of a batch
   of work. How to test quickly: [TESTING.md](TESTING.md).
2. **Don't add a rule unless the product owner says yes.**
3. **Keep to the performance budgets** ([PERFORMANCE.md](PERFORMANCE.md)):
   16.6 ms a frame on a computer and 33.3 ms on a phone, no hitches while
   walking about, draw calls and triangles within budget. Measure frame time
   on real devices (the worst frames, not the average), find the real cause
   before fixing, never do a big job in one frame, and check every new
   model or effect against the budget.
4. **Work fast** ([WORKING_FAST.md](WORKING_FAST.md)): ask instead of
   guessing, one test run at the end, screenshots only when asked or once
   at the end, never World tests in parallel.
5. **Everything in proportion** ([SIZES.md](SIZES.md)): 1 unit = 1 metre;
   every model checked against the avatar and the size table (a house is
   taller than a person); things placed by code are scaled from their real
   height, not guessed; the automatic size check after any model or layout
   change.
6. **Work in order** ([PROCESS.md](PROCESS.md)): PRD → PRD review → tasks
   → task review → code → test → stage review → result; a final review at
   the end of the whole PRD. Reviews: the PRD gets a design review and an
   industry review; the task list at least one; each task none; each stage
   one code review; the whole PRD the full set; all by fresh reviewers.
   The review standard for all work: [REVIEWS.md](REVIEWS.md). Pick the track
   (small change, feature, core); big work is broken into stages, each
   ending with its result, the product owner's approval and one commit. The
   PRD and its tasks are separate files. A feature never changes World's
   core itself: it makes a core request. World's layout:
   [WORLD-ARCHITECTURE.md](WORLD-ARCHITECTURE.md).

# Sunrise's review standard

How every piece of Sunrise work is reviewed: World and the rest of the app,
big work and small. Set by the product owner. The order of the work is in
[PROCESS.md](PROCESS.md); this file says **which reviews, when, by whom,
and what each one checks**.

## When, and which review

| When | Review | Who |
|---|---|---|
| The PRD (the plan) | At least two: a **design review** and an **industry review** | Fresh reviewers |
| The task list | At least **one review** | A fresh reviewer |
| Each task, while coding | **None**: code, its test, tick it | |
| The end of each stage (milestone) | **One code review** of the whole stage's change (lenses 1 and 2) | A fresh reviewer |
| The end of the whole PRD (the feature) | The **full set**: every lens below | Fresh reviewers, one per lens (or a few lenses each) |
| A small change (no PRD) | **One code review** at the end (lenses 1 and 2) | A fresh reviewer |

## A fresh reviewer

A reviewer that starts with **no context** from the work: a new agent given
the documents (the PRD, the tasks, the design, the checklists here) and the
code or the diff, **never the author's conclusions** or what the author
thinks might be wrong. That way it isn't anchored on how the author sees it.
It only reads and reports; it changes nothing. Its brief says what changed
(the files, the diff) and what to ignore (other unfinished work in the same
files), and which lenses to apply.

## Reviewing a plan

**PRD design review**: does the design fit the architecture
(WORLD-ARCHITECTURE.md for World; the decision records)? Is it the simplest
design that meets the Musts? What will be hard to change later? What does it
cost the budgets? Plus PROCESS.md step 2's checklist.

**PRD industry review**: how do game studios and good software teams solve
this kind of problem? Searched, with the sources written in the PRD. Where
the PRD differs from that, it says why.

**Task review**: PROCESS.md step 4's checklist (every Must has a task, small,
testable, the order, the risky task early, the stops).

## Reviewing code: the lenses

1. **Code** (Google's standard): design (right layer and folder; nothing
   upward; no feature importing another; no new global names); does it
   work in every case (phone, visitor, preview, home, empty island, old
   saved world, slow network, opening twice, leaving half-way); simple (no
   "for later"); names; comments say why; style.
2. **Architecture and what lies between tasks**: does it still match the
   approved design (WORLD-ARCHITECTURE.md, its checklist, the decision
   records)? Drift is fixed or written up as a new decision record for the
   product owner. Leftovers a later task made unneeded, one thing done two
   ways, dead code, docs now untrue, risks the next stage takes on.
3. **Tests (QA)**: every "done when" and every Must is checked by a test
   that would fail if it broke; the tests that ran are the ones that could
   catch a break in what changed, and no more (TESTING.md, "Testing
   effectively"); the edge cases in lens 1 are tested or written as not
   tested.
4. **Data**: old saved data opens and saves the same; nothing the server
   keeps changes shape without a migration; a save that clashes, fails or
   comes late still ends right.
5. **Security** (OWASP), when it touches the server, saving, visitors,
   messages, anything a person types or another person's data: input is
   checked on the server, not only the page; no text from people put into
   the page as HTML; a visitor can't do what only the owner may; no
   secrets in the code; errors don't show private details.
6. **Performance**, when it touches what's drawn, loaded or run each frame:
   against PERFORMANCE.md's budgets (frame time, draw calls, triangles,
   download), the phone budget test, and SIZES.md.
7. **UI and accessibility** (UI.md; WCAG), when anything you can see
   changes: words, sizes to tap, contrast, keyboard, phone layout, nothing
   changed that the PRD didn't ask for.
8. **Readiness (the gate)**: all of these answered; known problems listed
   with what they mean for the player; how to undo it (`git revert` of its
   commit); what comes next takes on.

The full set is 1–4 and 8 always, 5–7 when the work touches what they
cover; the report says which were skipped and why.

## Findings

Each finding gives the **file and line**, **what goes wrong** (a concrete
case), **how sure** (read the path through, or only plausible) and a grade:

| Grade | Means | What happens |
|---|---|---|
| **Blocker** | Wrong for the player, loses data, a security hole | Fixed before the Result |
| **Major** | A real bug in a rarer case, or drift from the design | Fixed, or the product owner agrees to wait |
| **Minor** | Tidy, names, docs, a missing test for a rare case | Fixed now if cheap, else written down |
| **Nit** | Taste | May be ignored |

The reviewer also says, for each lens, what it checked and found fine.

## After the review

The author checks each finding (a reviewer can be wrong), fixes, then runs
the tests for everything that changed **once**. The review's findings, and
what was done about each (fixed, or not and why), are written down: in the
stage's Result, in the PRD's `## Final review`, or for a small change in its
report. The product owner's approval is the sign-off.

## Where this comes from

- Google, ["What to look for in a code review"](https://google.github.io/eng-practices/review/reviewer/looking-for.html) and ["The standard of code review"](https://google.github.io/eng-practices/review/reviewer/standard.html).
- OWASP, [Code Review Guide](https://owasp.org/projects/code-review-guide) and the [Secure Coding Practices checklist](https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/stable-en/02-checklist/05-checklist.html).
- Google SRE, [Reliable product launches](https://sre.google/sre-book/reliable-product-launches/) and the [production readiness review](https://sre.google/sre-book/evolving-sre-engagement-model/).
- Milestone gates in games (exit criteria per stage, QA and performance before sign-off): [Testlio on game QA](https://testlio.com/blog/qa-for-gaming-part-2); Asana, [the stage-gate process](https://asana.com/resources/stage-gate-process).
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

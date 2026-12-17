# How we build something big

Set by the product owner (a rule: [RULES.md](RULES.md) rule 6). It's how work
is done in Sunrise, from a small fix to a change to World's core. It follows
common industry practice (see "Where this comes from" at the end) and fits
the rules we already have ([RULES.md](RULES.md), [WORKING_FAST.md](WORKING_FAST.md)).
For World, where each part lives is in [WORLD-ARCHITECTURE.md](WORLD-ARCHITECTURE.md).

**Every piece of work follows the same order:**

```
PRD → PRD review → Tasks → Task review → Code → Test → Stage review → Result
                                           … the last stage → Final review
```

**Reviews** follow [REVIEWS.md](REVIEWS.md), Sunrise's review standard: the
PRD gets a design review and an industry review, the task list at least
one, each task none, each stage one code review, the whole PRD the full set;
all by fresh reviewers (no context from the work).

## Pick the track

| | **Small change** | **Feature track** | **Core track** |
|---|---|---|---|
| What | A bug fix, a tweak, a new model in the tray, words on a button | A new feature (`js/world/features/`), changes to one feature, a new map (`js/world/maps/`) | World's core (`core/`), the world systems every feature uses (`render/`, `people/`, `land/`'s shared parts), the layer rules, a saved data format, `main.js`'s lists' shape |
| Risk | One thing | One feature or map | **Everything**: every feature depends on it |
| Documents | The task | Feature PRD + tasks file | Core PRD (with its design) + tasks file + decision record |
| Product owner approves | Nothing ahead (only if visible) | The PRD; each stage's result | The PRD; **the design**; each stage's result |
| Tests | Its one test | The feature's own test(s) | Node checks of the core + **every feature's test that uses what changed** + the phone budget; the full suite at the end (asking first) |

**Not sure which?** Choose the bigger one. Asking costs a minute (WORKING_FAST rule 1).

**A feature needs something from the core** (a new slot, event or service,
a new kind of thing `view.js` can draw)? The feature **doesn't change the
core itself.** Its PRD writes a **core request** (what it needs and why),
and that goes through the core track first, usually as a small core PRD.
This keeps the core small and the features apart.

## Where the documents live

| Document | File | Template |
|---|---|---|
| Feature PRD | `docs/design/FEATURE_NAME_PRD.md` | [templates/FEATURE_PRD.md](templates/FEATURE_PRD.md) |
| Core PRD (and its design) | `docs/design/CORE_NAME_PRD.md` | [templates/CORE_PRD.md](templates/CORE_PRD.md) |
| Tasks (both tracks) | `docs/design/…_TASKS.md`, next to its PRD | [templates/TASKS.md](templates/TASKS.md) |
| Decision record | `docs/decisions/NNNN-title.md` | [below](#decision-records) |

The PRD says what and why; the tasks file says how it's done, step by step,
and keeps the board and the log. They're separate so the PRD stays short
and stable while the tasks file changes every day.

---

## The steps

### 1. PRD: what and why

What we're making and why, not how. One or two pages. Problem, goals,
non-goals, requirements (Must, Should, Could), acceptance (how each Must is
checked), constraints, success, open questions. A feature PRD has a **Fit**
section (where it goes in the architecture); a core PRD has **who depends
on it** and its **design**. A new map also needs its **generation rules
doc** (the product owner sets those).

### 2. PRD review

Before any tasks, the PRD gets **at least two reviews** by fresh
reviewers, a **design review** and an **industry review**
([REVIEWS.md](REVIEWS.md#reviewing-a-plan)); what they changed is written
in the PRD as `## PRD review`.

Both check the PRD against this list:

- [ ] **The problem is real and clear**: who has it, what it costs; pictures if visual.
- [ ] **Goals can be checked**; non-goals are written down.
- [ ] **Requirements say what, not how**; each is Must, Should or Could.
- [ ] **Every Must has acceptance** you can check.
- [ ] **Constraints are there**: budgets (PERFORMANCE.md), sizes (SIZES.md), the art and generation rules for its map, phones, safety (children use Sunrise).
- [ ] **It fits the architecture**: feature track: the Fit section; core track: who depends on it.
- [ ] **Core requests** are listed (and started on the core track).
- [ ] **Too big?** Then it's split into **stages** (below).
- [ ] **Open questions** answered by the product owner.

Then the **product owner approves the PRD**. Core track: the design and
the decision record are written now and approved too.

### 3. Tasks

In the tasks file. Each task is **Independent** (finished and kept on its
own), **Small** (about 200 changed lines or fewer, excluding models and
docs; bigger: split it), **Testable** (names its one test) and either
visible or safe (for tidying-up tasks, nothing the player sees changes).

```markdown
### T3. The pet sits when you sit (R2)
- Change: features/pets/index.js tick: sit when game.me is sitting
- Done when: steps67's pet check sees it sitting
- Test: tests\run.ps1 -names steps67
- Size: S (under 50 lines) · M (50–200) · L (split it)
```

A new feature's first task is its **skeleton** (folder, feature shape, one
line in `main.js`, the import map, doing nothing yet). A core change's
first task is its **contract and its Node checks**; its last is removing
the old way.

### 4. Task review

Before any code, the task list gets **at least one review** by a fresh
reviewer, against the PRD; what changed is written in the tasks file as
`## Task review`:

- [ ] Every Must requirement has at least one task. Nothing in the tasks is a non-goal.
- [ ] Each task is small, has its "done when" and its test.
- [ ] The order works: each task only needs tasks before it.
- [ ] The risky task is early (find out early if the plan is wrong).
- [ ] Performance, sizes and safety have a task (they don't happen by themselves).
- [ ] Feature track: it fits WORLD-ARCHITECTURE.md ("Where does it go?").
- [ ] Core track: the contract first; every affected feature has its move task; the "remove the old way" task is there.
- [ ] Stops are marked (the product owner's checks, the end of each stage).
- [ ] Anything unclear is asked now, not guessed later.

### 5. Code

One task at a time. Read only what the task touches; plan the whole task;
write it in one go (WORKING_FAST rules 2, 3). Follow WORLD-ARCHITECTURE.md.
Comments say why, not what. Tidy only the lines the task touches.

### 6. Test

One run at the end of each task, only the tests for what changed
(TESTING.md's map; WORKING_FAST rule 5). World tests one at a time. Known
flaky checks aren't rerun (WORKING_FAST rule 7). Then the task is ticked on
the board, with one line in the log. Tasks aren't reviewed one by one.

### 7. Stage review

When a stage's tasks are all done: **one code review** of the **whole
stage's change** at once (the diff since the stage began), by a fresh
reviewer, against the PRD, the tasks' "done when"s and the design. It
covers lenses 1 and 2 of [REVIEWS.md](REVIEWS.md#reviewing-code-the-lenses):
leftovers a later task made unneeded, one thing done two ways, drift from
the design, docs now untrue, risks the next stage takes on.

Then: fix what it finds, run **the tests for what the stage changed**,
picked by what it could break (TESTING.md, "Testing effectively"), once, and write in the Result what the review found
and what was done about each finding (fixed, or not and why).

Findings are graded and handled as in [REVIEWS.md](REVIEWS.md#findings).

### 8. Result

At the end of each stage, in the PRD as `## Result: stage N`: what was
built and tested, what the stage review found and what was done, pictures if it's visual (one batch), what differs from
the PRD and why, what the product owner decides. Then the docs, once
(PROJECT.md, TESTING.md, WORLD-ARCHITECTURE.md if the layout changed), and
one commit for the stage. The product owner approves before the next stage.

---

## Stages: when it's big

A PRD is **big** when it has more than about 10 tasks, touches more than one
area, or has something the product owner must see before going on. Big work
is split into **stages**:

- Each stage is something **whole**: when it ends, Sunrise works and is
  tested, even if the next stage never happens.
- **The riskiest, smallest slice goes first**, so a wrong plan shows early.
- Each stage has its own tasks (a section in the tasks file), its own
  task review, its own **stage review**, its own **Result**, the product owner's approval and **one commit**.
- Stages are written in the PRD (what each delivers); their tasks only in the tasks file.
- A stage that grows past about 15 tasks is split again.

## Final review: the end of the whole PRD

When the last stage is done, before the PRD is closed: the **full set** of
reviews in [REVIEWS.md](REVIEWS.md#reviewing-code-the-lenses), on the whole
PRD's change. Then fix, run the tests for everything the PRD changed once
more, and write each lens's findings and what was done about each in the
PRD as `## Final review`. The product owner's approval is the sign-off.

## Definition of Done

A task is done when all of these are true:

- [ ] It does what its "done when" says.
- [ ] Its tests pass (one run), and `npm run check` says nothing.
- [ ] Within the performance budgets and sizes.
- [ ] Nothing the player can see changed, unless the task says so.
- [ ] Old saved worlds still open.
- [ ] Ticked on the board, one line in the log.

A stage is done when its tasks are done, its stage review's findings are
fixed (or written with why not), its tests pass again, its Result is written and the
product owner approves it. A PRD is done when its last stage is and its
final review's findings are fixed (or written with why not) and approved.

## Small changes

Task → code → its one test → one code review at the end (REVIEWS.md). No PRD. If it turns out to touch
more than one feature, or the core, stop: it's a feature or core track job.

## Decision records

A big decision about how Sunrise is built (a new layer, a library, an
engine, a saved data format, a change to the core or the architecture's
rules) gets a short record in [decisions/](decisions/). One file each,
numbered, never deleted: if a decision changes, a new record replaces the
old one and says so.

```markdown
# 0007. Title: the decision in a few words

Status: Proposed · Accepted · Replaced by 0012
## Context       What made us decide something now.
## Decision      What we decided.
## Consequences  What becomes easier, what becomes harder.
```

## Where this comes from

- PRDs: Atlassian, ["How to create a product requirements document"](https://www.atlassian.com/agile/product-management/requirements); Jama, ["How to write an effective PRD"](https://www.jamasoftware.com/requirements-management-guide/writing-requirements/how-to-write-an-effective-product-requirements-d) (what, not how; reviewed and approved before work starts).
- Design docs, goals and non-goals, alternatives considered: Malte Ubl, ["Design Docs at Google"](https://www.industrialempathy.com/posts/design-docs-at-google/).
- Games' own version (game design document plus technical design document): ["Technical design document"](https://gamedesignskills.com/game-design/technical-design-document/).
- A core that doesn't know its features, features that plug in: Unreal Engine 5, [Game Features](https://dev.epicgames.com/documentation/unreal-engine/game-features-and-modular-gameplay-in-unreal-engine).
- Small tasks (about 200 lines), INVEST, acceptance criteria and Definition of Done: Google, ["Small CLs"](https://google.github.io/eng-practices/review/developer/small-cls.html); the [Google SWE book on code review](https://abseil.io/resources/swe-book/html/ch09.html); Microsoft's [Definition of Done](https://playbook.microsoft.com/code-with-engineering/agile-development/advanced-topics/team-agreements/definition-of-done/).
- Code review: Google, ["What to look for in a code review"](https://google.github.io/eng-practices/review/reviewer/looking-for.html) and ["The standard of code review"](https://google.github.io/eng-practices/review/reviewer/standard.html).
- Security review: OWASP, [Code Review Guide](https://owasp.org/projects/code-review-guide) and the [Secure Coding Practices checklist](https://owasp.org/www-project-secure-coding-practices-quick-reference-guide/stable-en/02-checklist/05-checklist.html).
- Readiness review before a launch: Google SRE, [Reliable product launches](https://sre.google/sre-book/reliable-product-launches/) and the [production readiness review](https://sre.google/sre-book/evolving-sre-engagement-model/).
- Milestone gates in games (exit criteria per stage, QA and performance before sign-off): [Testlio on game QA](https://testlio.com/blog/qa-for-gaming-part-2); Asana, [the stage-gate process](https://asana.com/resources/stage-gate-process).
- Accessibility: W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- Keeping the old way until everything has moved: the strangler fig pattern ([Microsoft](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig)).
- Decision records: Michael Nygard's ADRs, via [Martin Fowler](https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html).

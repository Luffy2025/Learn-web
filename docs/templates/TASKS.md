# NAME: tasks

<!-- Copy to docs/design/…_TASKS.md, next to its PRD (PROCESS.md steps 3 to 8).
     Delete these notes. -->

The tasks for [NAME_PRD.md](NAME_PRD.md).

## How the work runs
One task at a time: read what it touches → code → its one test → tick it
on the board, one line in the log. No review per task (the task list itself gets one review first). Stops: the end of
each stage (stage review of the whole stage, fixes, tests again, Result, the product owner approves, one commit), the checks marked
**Stop**, anything that changes the PRD or the design, a test failing twice
for the same reason (not a known flaky one).

## The board
| Stage | Tasks | Status |
|---|---|---|
| 1 … | T1.1 ☐ · T1.2 ☐ | ☐ |

## Stage 1: …

### T1.1 …
- **Change**: which files and functions
- **Done when**: what's true afterwards (checkable)
- **Test**: the one test (TESTING.md's map), or the Node check
- **Size**: S (under 50 lines) · M (50–200) · L: split it

## Task review
(PROCESS.md step 4: every Must has a task, the order, the risky task early,
performance, sizes and safety have tasks, the stops are marked.)

## Log
(One line per finished task: date, task, what changed, what the review
found, the test result.)

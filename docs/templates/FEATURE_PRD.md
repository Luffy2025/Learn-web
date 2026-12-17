# FEATURE NAME: feature PRD

<!-- The feature track (docs/PROCESS.md). Copy to docs/design/FEATURE_NAME_PRD.md.
     What and why, not how. One or two pages. Delete these notes. -->

Status: Draft · For approval · Approved · Building · Done
Track: Feature (a feature in js/world/features/, or a map in js/world/maps/)

## 1. Problem
What's missing or wrong today, and for whom. Pictures if it's visual.

## 2. Goals
- 3 to 6 bullets: what will be true when it's done.

## 3. Non-goals
- Good ideas we're deliberately NOT doing this time.

## 4. Requirements
- **R1 (Must)**: …
- **R2 (Should)**: …
- **R3 (Could)**: …

## 5. Acceptance
How each Must is checked, e.g. "Given a visitor, when they open the ⋮
menu, then Your pet isn't there."

## 6. Fit (where it goes: docs/WORLD-ARCHITECTURE.md)
- **Folder**: `js/world/features/NAME/` (or `js/world/maps/NAME.js`)
- **Maps it works on**: myLand · home · bigWorld · previews (and as a visitor?)
- **Slots**: side button · ⋮ menu item · play button · panel · keys
- **Saved settings keys it owns**: … (added to the Saved data table)
- **Events it sends / listens to**: …
- **Its tick (each frame)**: none · what, and why it's cheap
- **Models**: which, checked against SIZES.md
- **Core requests**: none · what it needs from the core and why (→ core track first)
- A new map only: its generation rules doc: …

## 7. Constraints
Budgets (PERFORMANCE.md), sizes (SIZES.md), the art and generation rules
for its maps, phones, safety (children use Sunrise: what others see).

## 8. Success
How we'll know it worked afterwards.

## 9. Open questions
For the product owner. None left when it's approved.

## Stages
(Only if it's big: PROCESS.md → Stages. What each stage delivers, riskiest
first. Each stage is whole: Sunrise works when it ends.)
- **Stage 1**: …
- **Stage 2**: …

## PRD review
(PROCESS.md step 2: the design review and the industry review (with sources), by fresh reviewers: what each checked and changed.)

Tasks: [NAME_TASKS.md](NAME_TASKS.md)

## Result: stage 1
(What was built and tested, pictures, differences from the PRD, what the
product owner decides.)

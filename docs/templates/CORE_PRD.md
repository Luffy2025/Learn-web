# CORE CHANGE NAME: core PRD

<!-- The core track (docs/PROCESS.md). Copy to docs/design/CORE_NAME_PRD.md.
     For World's core, the world systems every feature uses, the layer rules
     or a saved data format. The product owner approves the PRD AND the design.
     Delete these notes. -->

Status: Draft · For approval · Design approved · Building · Done
Track: Core
Decision record: docs/decisions/NNNN-….md
Asked for by: (a feature's core request, or the product owner)

## 1. Problem
What's wrong or missing in the core, and which features or maps it holds back.

## 2. Goals
- …

## 3. Non-goals
- …

## 4. Requirements
- **R1 (Must)**: …
- **Always Must**: nothing the player can see changes unless a requirement says so;
  old saved worlds open; within the budgets; every feature keeps working.

## 5. Who depends on it
Every feature, map and test that uses what changes (search the code: don't guess).

| Who | Uses | Must change? |
|---|---|---|
| features/… | game.… | yes / no |

## 6. Acceptance
How each Must is checked.

## Design

### Context
What exists now (files, functions) and what it touches.

### The contract
What features will call or receive: names, arguments, events, slots.
Written before any code.

### The design
The parts, which layer and folder, what talks to what, the data and how
it's saved.

### Alternatives considered
Other ways, and why not. (The most important section.)

### Moving over
How the old way keeps working until every feature has moved, and the task
that removes it.

### Cross-cutting
Performance (anything in the frame loop: measured on the phone budget) ·
saving and old saved worlds · safety · tests (Node checks of the core).

### Risks
What could go wrong, and what we'll do about it.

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

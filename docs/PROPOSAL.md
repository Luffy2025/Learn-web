# Sunrise: the next stage (proposal for approval)

Status: **proposal only. Nothing in here is built yet.** It answers "Your
first assignment" in the product brief (sections 1 to 16 below match its
list). Written December 2026.

**Update (December 2026):** the product owner chose to build **Maker before Boards**, with drag-and-drop blocks, shared with friends only. Its plan: [MAKER-PLAN.md](MAKER-PLAN.md). Phase 0 (a `kind` on saved drawings) still comes first.

The short version is at the end: [16. What to build first, and why](#16-what-to-build-first-and-why).

---

## 1. Sunrise today

Sunrise is a creative social app: you **draw**, **share** what you draw,
**chat and call** friends, and **play drawing games** with them, with
strong **safety and family** controls.

What's there (in numbers):

| | |
|---|---|
| Code | 90 JavaScript files (about 41,000 lines), 13,500 lines of CSS, one page (`hello.html`) |
| Database | Supabase: about 45 tables, 167 database functions, row-level security on everything, 26 updates |
| Hosting | Cloudflare Pages (free), Supabase free plan (500 MB database, 1 GB files) |
| Tests | 51 single-window tests, 22 two-window tests, 627 database checks |
| Build | None: plain files, loaded in order, sharing one set of names |

The main parts: the drawing editor (brushes, layers, items, animation,
templates, lessons, colouring pages, export, drawing together live,
comments, versions), chat (groups, calls, voice, polls, pins, Send
later), friends (profiles, stories, the feed, close friends), games (10),
the Dashboard (challenges, streaks, badges, contests, comics, requests),
safety (reports, blocks, the word filter, the moderator page, Family
view) and making it yours (themes, seasonal themes, settings that follow
your account).

## 2. Strengths and weaknesses

**Strengths (keep and build on):**

- **The drawing editor is genuinely good**, and it already has most of what other tools need: items you can move (text, shapes, photos), layers, undo, versions, export to PNG/JPG/PDF/SVG.
- **Drawing together live already works** (`live.js`: changes, cursors, comments). That's the hardest part of Boards, Projects and study rooms, and it exists.
- **Sharing, folders, Recently deleted and the space limit already exist for drawings.** New kinds of things can use them instead of each having their own.
- **Safety is built in at the database**, not just in the app: every table checks who's asking.
- **It works on phones, tablets and computers**, light and dark, and installs like an app.
- **Good test coverage** for a project this size.

**Weaknesses (be honest about these):**

- **Too much is about passing time.** Streaks, streak freezes, levels, points, badges, stories and the feed are the "come back every day" mechanics the brief asks to avoid. Most of the last few batches added more of them.
- **Nothing lasts except drawings.** Messages go after 7 days, stories after 24 hours. There's no place for "important information" (a plan, a list, notes, a project). That's the biggest gap for usefulness.
- **The code has no modules.** 90 files share one set of names (we've already had clashes). Each new module makes this riskier. Fine to keep, but new modules need a clear naming rule.
- **The free Supabase plan is small.** 1 GB of files is fine for drawings, but PDFs, notebooks and photo albums use much more.
- **The menu is full.** Home, Chat, Games, Dashboard and Me fill a phone's bottom bar. Boards, Study, Life and Maker can't each get a button.
- **It hasn't been tried with real users yet** (as far as I know). We're guessing what people find useful. See section 15.
- **The law may treat Sunrise as social media** (section 10), and some of the "social" features are what makes that more likely.

## 3. The long-term direction

"Imagine. Create. Learn. Connect." is the right direction, with one
change to the brief: **don't build five new apps. Build one new kind of
thing, and let it do many jobs.**

Almost everything in the brief is one of these:

1. **A page you arrange things on** (Boards, mind maps, planners, vision boards, room design, pros and cons, family whiteboard, screenshot annotation, visual instructions).
2. **A stack of pages** (notebooks, multi-page designs, presentations, PDF worksheets, comics, memory books, the year in review).
3. **A list of things to do** (tasks, assignments, project tasks, habits, the bucket list, the guest list).
4. **Things to practise** (flashcards, quizzes).
5. **Something that runs** (Maker: games, interactive stories, quizzes you play).

Sunrise already has (1) half-built (the drawing editor's items) and (2)
partly (comics, the art book). So the plan is: **make the editor able to
do (1) and (2) properly, add (3) and (4) as small shared parts, and keep
(5) for later.** Every "module" in the brief then becomes a set of
templates and a place in the menu, not a separate app.

## 4. Each proposed module

Rated on: real problem, would people come back, can we reuse, effort,
ongoing cost, risk.

### Boards: **build first (yes)**

- **Problem:** there's nowhere to plan, brainstorm or organise in Sunrise, and plans in chat disappear after 7 days.
- **Reuse:** the editor's items (text boxes, shapes, photos, stickers, arrows), live drawing together, cursors, comments, versions, sharing, folders, export.
- **New:** an expandable canvas, sticky notes, connectors that stay attached when you move things, checklists, links, snapping, frames/sections, templates.
- **Effort:** medium-large. **Cost:** none (same storage as drawings). **Risk:** low.
- **Change to the brief:** tables, version comparison and "assign tasks" come later. A Board is also where a Project lives (see below).

### Projects: **yes, but as part of Boards, not its own app**

- A project is really a board plus a task list plus the people in it. Making it separate means two ways to share, two lists of members, two activity histories.
- **Proposal:** any Board can have a **Tasks** panel (To do, Doing, Done, who's doing it, a due date). A "Project" is a Board made from a project template, with a cover and a goal. The Kanban view is a way of showing the tasks.
- That gives 90% of Projects for maybe 30% of the work.
- **Effort:** medium (the task list is the new part). **Cost:** none.

### Study: **yes, split into small pieces, not one big module**

| Part | Verdict | Why |
|---|---|---|
| Assignment planner | **Yes (as tasks with a due date and a subject)** | The same task list as Boards. |
| Flashcards | **Yes** | Genuinely useful every week, works alone, small to build. Spaced repetition is simple maths, no AI. |
| Quiz maker | **Yes, with flashcards** | A quiz is a deck asked in a different way. One "Practice" part does both. |
| Visual notebooks | **Yes, after multi-page** | A notebook is a stack of pages with lined or squared paper. Needs "pages" in the editor (shared with Create). |
| PDF annotation | **Later** | Very useful (worksheets), but needs a PDF reader library (about 1 MB) and lots of file space. Do it once multi-page exists. |
| Study rooms | **Later / maybe not** | Voice calls for groups don't exist yet (calls are one-to-one), and it overlaps with drawing together. A shared focus timer in a group chat gets most of it. |
| Explain to a friend | **Yes, small** | The time-lapse and speed paint already record a drawing. Adding your voice is a small step. |

### Create (everyday design): **yes, mostly templates**

- The editor already makes birthday cards, posters, certificates. What's missing: **standard sizes** (A4, A5, business card, phone wallpaper, Instagram square), **several pages**, **print margins** and **better alignment tools**.
- **Change to the brief:** don't build a second editor. Add pages and sizes to the one we have, then add lots of templates. Presentations are "pages, shown one at a time, full screen".
- **Effort:** medium (pages are the work; templates are easy). **Cost:** none.
- Logos, menus and flyers for small businesses are fine as templates, but they're not who Sunrise is for. Don't prioritise them.

### Life (private space): **partly, and carefully**

| Part | Verdict | Why |
|---|---|---|
| Ideas notebook / Quick capture | **Yes** | Very useful, tiny to build, feeds Boards and Projects. |
| Journal | **Yes, but later, and private by design** | Journals hold the most sensitive things a child writes. It needs its own rules: never in search for others, never seen by Family view, not sent to AI, easy to export and delete. |
| Goals | **Yes, as a template** | A goal is a project for yourself. |
| Habit tracker | **No (for now)** | Sunrise already has streaks, and the brief says no guilt mechanics. A habit tracker is a streak machine. |
| Bucket list | **Yes, as a list template** | It's a checklist. No new code. |
| Memory scrapbook, Year in review | **Later** | Need multi-page and photo albums first. "Your month" already does a small version. |

### Maker (build your own games): **the most distinctive idea; do it, but last and smaller**

- This could be the reason Sunrise is different from everything else. It's also **the biggest and riskiest** part of the whole brief: a game engine, a block editor, a runner, saving, sharing and safety.
- **Change to the brief:** start with **one kind of game** (a simple 2D game: characters, a background, "when… do…" rules, score, a win screen), not eleven creation types. Interactive stories and quizzes are a second step.
- **Safety:** games are **not code**. They're a list of rules ("when the space key is pressed: jump") saved as data, run by Sunrise's own player inside a locked-down frame (a sandboxed `<iframe>` with no access to accounts, storage or the server). Nothing a player makes can run its own JavaScript. That answers the brief's security requirement properly.
- **Effort:** very large (months). **Cost:** none. **Risk:** medium (it's easy to build something too hard for kids or too limited for teens; needs testing with real users early).

### Sunrise AI: **not yet**

- **Cost:** every question costs money (paid to the AI company per use). A free app with no income can't pay for that without strict limits.
- **Children:** AI companies have their own rules for apps used by children, and some require users to be adults or need extra safeguards. This has to be checked carefully for whichever company we'd use.
- **Privacy:** sending a child's notes or drawings to another company is exactly what the new privacy code is about (section 10).
- **What it would need:** a server-side function holding the key (never in the app), per-person limits, a parent switch in Family view, and never sending journals or chats.
- **Recommendation:** leave AI until after Phase 3. The useful parts of "learning assistance" (spaced repetition, hints, explanations written by the person who made the quiz) don't need AI.

## 5. Extra ideas with real practical value

- **One "+ New" button** that makes anything (drawing, board, project, notebook, deck, design). Simpler than a menu per module.
- **Pin a message to a Board.** Turns a chat decision ("Saturday at 2!") into something that lasts past 7 days.
- **Templates made by you.** Save any board or design as your own template (a weekly planner you reuse).
- **Print well.** Many things kids make are for the real world (cards, posters, charts). Good printing matters more than more templates.
- **Import from a photo.** Take a photo of a worksheet or a whiteboard and put it on a board (the photo tools already exist).

## 6. Combine, simplify or remove

| From the brief | Proposal |
|---|---|
| Projects as a separate module | **Combine** with Boards (a Board with tasks). |
| Flashcards and Quiz maker | **Combine** into "Practice". |
| Notebooks, multi-page designs, presentations, PDF annotation, memory books | **One feature:** pages in the editor. |
| Assignments, project tasks, bucket list, guest list, chores | **One feature:** a task list with optional due dates and people. |
| Shared calendar | **Simplify:** a "Coming up" list of things with dates (tasks, assignments, events), not a full calendar app. |
| Family whiteboard | **Template** (a family Board). |
| Group planner | **Template** plus the existing polls. |
| Screenshot annotation, visual instructions | **Templates** (a Board with a photo and arrows). |
| Character creator, world builder, interactive storybooks, pixel art | **Part of Maker**, later. |
| Habit tracker | **Remove** for now (overlaps streaks; guilt mechanics). |
| Study rooms with voice | **Later** (needs group calls). |
| Skill exchange | **Remove** (a feature built on matching strangers is a safety risk for children). |
| Digital time capsule | **Keep, small** (a message or drawing that opens on a date: Send later already does most of it). |
| Universal search, My Space | **Yes**: essential once there's more than drawings. |
| Offline workspace | **Later**; drawings already save on the device when offline. |
| Also: tone down streaks, streak freezes and points | Keep badges and challenges; consider making streaks optional (a setting), in line with "no artificial reasons to return". |

## 7. Menu and where things live

The phone bar holds 5 buttons. Proposal (no new buttons):

```
Phones (bottom bar)
┌───────┬───────┬───────┬───────┬───────┐
│ Today │ Make  │ Chat  │ Games │  Me   │
└───────┴───────┴───────┴───────┴───────┘
```

- **Today** (was Dashboard): what's coming up and what you were doing. "Continue where you left off", tasks due, your boards, today's challenge, friends' stories. You choose which cards show.
- **Make** (was Home): the **+ New** button and **My Space**, everything you've made, all kinds together, with filters (Drawings, Boards, Notebooks, Practice, Designs), folders, search, Shared with me, Recently deleted. Templates and lessons sit under + New.
- **Chat**, **Games**, **Me**: as now.
- Study, Life and Maker are **not menu buttons**. They're kinds of thing in Make, plus cards on Today.

This is a change to Home and the Dashboard that were just made, so it
needs your OK. It can be done gradually: the names can stay (Home,
Dashboard) until there's enough in them to rename.

## 8. What can be reused

| Need | Already there |
|---|---|
| Things on a page you can move | `items.js`, `select.js`, `properties.js` (text, shapes, photos, stickers, arrows) |
| Freehand drawing on a board | the whole editor (`canvas.js`, brushes, layers) |
| Editing together, cursors | `live.js` |
| Comments on a spot | drawing comments |
| Versions, undo | `history.js`, `undo.js`, `drawing_versions` |
| Saving and loading, files | `files.js`, `screens.js` (drawings and their pictures as files) |
| Sharing with friends | drawing shares (`sharing.js`) |
| Folders, Recently deleted, space limit | `drawing_folders`, the bin (update 19), the 200 MB meter |
| Templates | `templates.js` |
| Export, print | `export.js`, the art book (PDF) |
| Reminders | Send later (`later_messages`, the cron job), notifications |
| Polls, pins | chat extras |
| Family rules, safety | Family view, reports, the word filter, blocks |

## 9. Technical and database changes

**The key decision: everything you make is a "drawing" row with a kind.**

- Add a `kind` column to `drawings`: `drawing` (default, everything now), `board`, `notebook`, `design`, `deck`, later `game`.
- Everything already built for drawings then works for every kind straight away: sharing, folders, live editing, comments, versions, Recently deleted, the space limit, My Space, search.
- The drawing's saved state gets new optional parts (pages, board items like sticky notes and connectors). Old drawings don't have them and work as now.

**New tables (small):**

| Table | For | Notes |
|---|---|---|
| `tasks` | Board/project tasks, assignments, lists | belongs to a drawing (or to you, for personal lists); who, due date, status, order |
| `practice_cards` | flashcards and quiz questions | belongs to a `deck` drawing |
| `practice_results` | how well you know each card | only you see your own (spaced repetition) |
| `ideas` | quick capture | private; can be turned into a board |

**Rules to decide now:**

- **Ownership:** each thing has one owner; shared people can view or edit. Deleting goes to Recently deleted (7 days), like drawings.
- **Deleted with the owner:** when an account is deleted, everything it owns goes; things it was only shared go back to their owner.
- **Two people editing at once:** live editing already handles drawings; tasks are separate rows, so two people ticking different tasks never clash.
- **Kept how long:** chat 7 days (as now); everything you *make* is kept until you delete it.
- **Space:** boards and decks are small. Notebooks and PDFs are big: the 200 MB limit and the free plan's 1 GB of files will run out with more users. That's the first ongoing cost (Supabase Pro is about US$25 a month).
- **Code:** each new module gets its own prefix for names (`board…`, `task…`, `practice…`) and its own files, to avoid clashes in the shared namespace.

## 10. Safety, privacy and the law (Australia)

**This section matters most before any wider release. It's not legal
advice: please get proper advice before opening Sunrise to the public.**

**The social media minimum age (under-16s).** Since 10 December 2025,
"age-restricted social media platforms" must take reasonable steps to stop
under-16s in Australia having accounts, with fines up to $49.5 million for
the platform. Services whose main purpose is **messaging, online gaming,
or education** are excluded, and a 2026 change means a platform must also
have things like a recommender feature or logged-in feature to be covered.

- Sunrise has chat (messaging), games (gaming) **and** a feed, stories, public-ish profiles and "People you might know" (a recommender). Its **main purpose** is what decides it, and right now that's arguable.
- **Moving towards Create, Learn and Build is good for this**: a creative and learning tool with chat is easier to place outside the rules than a social network with drawing.
- Consider making the feed and stories **friends-only and non-recommended** (they mostly are), and turning off "People you might know" for under-16s.

**The Children's Online Privacy Code.** The privacy regulator (OAIC)
registered the Children's Online Privacy Code on 10 December 2026. Its
start date and final details need checking. It will affect how Sunrise
collects and uses children's information: what's collected, consent,
defaults, and data sent to other companies (relevant to AI).

**What Sunrise already does well:** private by default for most things,
server-side checks, report and block, the word filter, Family view,
messages deleted after 7 days.

**What the new modules need:**

- Journals and ideas: private, never shown to Family view, never sent to AI, never in anyone else's search.
- Shared boards: only with friends (like drawings), and reportable (a whole board, and a comment).
- Maker games: run as data in a locked-down frame (section 4), and shared only with friends at first.
- A way to **download all your data** and **delete your account** properly (needed anyway).
- Age at sign-up: Sunrise doesn't ask today. The privacy code and the age rules will likely make this necessary.

## 11. Effort and ongoing costs

| Module | Effort | Ongoing upkeep | Paid services |
|---|---|---|---|
| My Space + "+ New" (kinds) | Medium | Low | None |
| Boards | Medium-large | Medium | None |
| Tasks (Projects, assignments) | Medium | Low | None |
| Practice (flashcards, quizzes) | Small-medium | Low | None |
| Pages (notebooks, designs, presentations) | Large | Medium | None |
| PDF annotation | Medium | Medium | None (open-source library) |
| Ideas / quick capture | Small | Low | None |
| Journal | Medium | Medium (privacy) | None |
| Maker | Very large | High | None |
| AI | Medium to build | High | **Yes: paid per use**, plus limits |
| More users / storage | n/a | n/a | **Supabase Pro (about US$25/month)** once past the free plan |

## 12. Roadmap (revised order)

| Phase | What | Why this order |
|---|---|---|
| **0. Foundations** (small) | `kind` on drawings; My Space (everything you made, with filters and search); "+ New"; naming rules for new code | Everything after this needs it. Small and safe. |
| **1. Boards** | the board editor (sticky notes, text, shapes, connectors, images, freehand, checklists, links), templates, sharing and live editing (reused) | Biggest jump in usefulness; works alone and with friends; mostly reuse. |
| **2. Tasks** | a task list on any board (To do, Doing, Done; who; when), project templates, "Coming up" on Today | Turns boards into projects and planners; adds assignments. |
| **3. Practice** | flashcard decks and quizzes, spaced repetition, share with friends, make cards from a board | Weekly use for students; small; works without friends. |
| **4. Pages** | multi-page in the editor, paper styles, sizes and margins, presentations; then notebooks and PDF worksheets | One feature unlocks Study notebooks, Create and memory books. |
| **5. Personal** | Ideas/quick capture (could be earlier: it's small), journal, goals and bucket-list templates | Needs the privacy rules settled first. |
| **6. Maker** | one game type, rules as blocks, the safe player, tutorials, share with friends | The big distinctive one, once the basics are solid. |
| **7. AI (maybe)** | only if costs, age rules and privacy are sorted | See section 4. |
| **Throughout** | the legal check, data download and delete, testing with real users | Before any public release. |

## 13. The smallest useful version of each (MVP)

**My Space (Phase 0)**
- Everything you own or that's shared with you, newest first, with a filter by kind, search by name, folders, Recently deleted.
- "+ New" with Drawing and Board (more kinds appear as they're built).
- Done when: every drawing shows as before, and a board appears alongside drawings.

**Boards (Phase 1)**
- Make, rename, duplicate, delete a board; it saves by itself.
- A big canvas you can pan and zoom; it grows as you add things.
- Add sticky notes (5 colours), text, shapes, arrows that connect two things and follow them, photos, a drawing, a checklist, a link.
- Move, resize, snap to line up; undo and redo; select several.
- 8 templates: blank, brainstorm, mind map, weekly planner, group project, story plan, pros and cons, event plan.
- Share with friends (view or edit), edit together live, comments on a spot.
- Export as a picture or PDF.
- Works on phone (pinch to zoom, tap to add), tablet and computer; light and dark.
- Done when: a student can plan an assignment on a board on their phone, share it with a friend, both edit at once, and print it.

**Tasks (Phase 2)**
- A task list on a board: add, tick, reorder, To do / Doing / Done, who it's for (people the board is shared with), an optional due date.
- "Coming up" on Today: tasks due soon, across all your boards.
- A reminder on the due date (reuses notifications).

**Practice (Phase 3)**
- A deck: cards with a front and back (words or a picture/drawing).
- Practise: flip, "I knew it / I didn't", cards you didn't know come back sooner.
- Quiz: the same cards as multiple choice or typed answers, with a score; retry the wrong ones.
- Share a deck with friends (they get their own copy of the results).

## 14. First-phase designs (Boards)

**Phone (a board open):**

```
┌───────────────────────────────┐
│ ←  Science project   ⋯  👥2  │  ← back, name, menu, who's here
├───────────────────────────────┤
│        ┌──────────┐           │
│        │ Volcanoes│──┐        │  ← sticky notes and arrows
│        └──────────┘  ▼        │
│   ┌────────────┐ ┌─────────┐  │
│   │ ☐ Research │ │ [photo] │  │  ← a checklist, a photo
│   │ ☑ Diagram  │ └─────────┘  │
│   └────────────┘              │
│                               │
├───────────────────────────────┤
│  ↖   🗒   T   ◻   ↗   ✏   ＋  │  ← select, note, text, shape,
└───────────────────────────────┘    arrow, draw, more
```

**Computer:**

```
┌────────┬──────────────────────────────────────────┬───────────────┐
│ Menu   │ ← Science project      Undo Redo  Share  │ Tasks | Notes │
│        ├──────────────────────────────────────────┤ ☐ Research    │
│ Today  │ ┌─────┐                                  │ ☐ Diagram  Sam│
│ Make   │ │Note │──────▶ ┌──────────┐              │ ☑ Title       │
│ Chat   │ └─────┘        │  Photo   │              │ + Add a task  │
│ Games  │   🗒 T ◻ ↗ ✏   └──────────┘              │               │
│        │                                 − 100% + │               │
└────────┴──────────────────────────────────────────┴───────────────┘
```

**+ New:**

```
┌──────────── Make something ────────────┐
│ ┌────────┐ ┌────────┐ ┌────────┐       │
│ │ ✏️      │ │ 🗒      │ │ 📚      │       │
│ │Drawing │ │ Board  │ │Practice│ (later)│
│ └────────┘ └────────┘ └────────┘       │
│ Templates: Brainstorm · Mind map ·     │
│ Weekly planner · Group project · …     │
└────────────────────────────────────────┘
```

Before building, I'd make clickable versions of these screens (on the
real app, with the real menu) for you to try on a phone.

## 15. Testing with real people

- **Who:** 5 to 8 people to start: a couple of kids (with a parent there), a couple of teens, a couple of adults. Then a class or a club, with permission.
- **How:** give them a real job ("plan your next birthday party", "get ready for a spelling test") and watch, without helping. Where they get stuck is the most useful thing to learn.
- **What to measure (meaningful, not time spent):**
  - Did they **finish** something (a board they used, a deck they practised, a printed card)?
  - Did they **come back to the same thing** later (a sign it's genuinely useful)?
  - Did they **share it**, and did the other person **edit** it?
  - For Practice: did their score go up over a week?
  - Not "minutes in the app".
- **How to count:** simple counts in our own database (made a board, finished a task), no outside trackers, nothing about who said what. Tell users what's counted.
- **A feedback button** in Me → Help ("What's hard? What do you wish it did?").

## 16. What to build first, and why

**Build Phase 0 (My Space and "+ New") and then Boards.**

1. **It's the biggest gain in usefulness**: a place for plans, lists and ideas that last, which Sunrise doesn't have at all.
2. **It works without friends** (planning, notes), and gets better with them (editing together).
3. **It's mostly reuse**: items, live editing, comments, versions, sharing and folders all exist. The new parts are sticky notes, connectors and the big canvas.
4. **Everything else builds on it**: Projects are boards with tasks; Study notebooks and Create need the same page work; Maker games will reuse the board's "things on a canvas".
5. **No running costs and little privacy risk** (it's shared only with friends, like drawings).

**Before or alongside it, outside the code:** get advice on the age rules
and the new privacy code (section 10). It may change what Sunrise should
do with the feed, stories and suggestions, and it's better to know now.

**Questions for you before starting:**

1. Is it OK that Projects become part of Boards (not a separate module), and Flashcards + Quizzes become one "Practice"?
2. The menu: OK to plan for **Today, Make, Chat, Games, Me** (renaming Dashboard and Home later), or keep the current names?
3. Streaks, streak freezes and points: keep as they are, make them optional, or tone them down?
4. Who are the first real users you could test with?
5. Is staying on the free Supabase plan a hard limit for now? (It decides how big notebooks and PDFs can be.)

---

Sources for section 10 (checked December 2026):
[eSafety: social media age restrictions](https://www.esafety.gov.au/parents/social-media-age-restrictions),
[Department of Infrastructure fact sheet (January 2026)](https://www.infrastructure.gov.au/sites/default/files/documents/social-media-minimum-age-fact-sheet-january-2026.pdf),
[DLA Piper on eSafety's guidance](https://privacymatters.dlapiper.com/2026/02/australias-social-media-ban-and-the-esafety-commissioners-social-media-minimum-age-regulatory-guidance/),
[OAIC: Children's Online Privacy Code](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code).

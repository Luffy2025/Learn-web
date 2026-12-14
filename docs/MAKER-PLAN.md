# Sunrise Maker: the plan (for approval)

Status: **M0 built (25 December 2026)**: Games → Make your own, My games, the editor (stage, things, blocks that drag, snap and tap to add), saving (update 27). **M1 built too (25 December 2026)**: the engine (▶ Play), in a sandboxed frame; Falls down / Solid / Stays on the stage. **M2 built too**: starting points, Ready-made behaviours, Change its picture, Learn to build (5 lessons). **M3 built too (26 December 2026)**: scenes, words and buttons, open scene, ask a question, the tall stage, Story/Quiz/Card, lesson 6. **M4 built too (26 December 2026)**: sharing with friends (update 28): the shared version, Friends' games, Recently played, ❤, comments, remix with permission, send to a chat, report. **M5 and M6 built too (27 December 2026)**: messages, every … seconds, copies, random, towards, costumes, your own boxes, more sounds, the Virtual pet and lesson 7; building together (taking turns, careful saving; update 29), games on profiles, and What happened (each block's count after playing). **All the steps in this plan are built.** Still open: games made from a drawing's own animation frames (costumes are added one picture at a time), live editing by two people at the same moment (it's take-turns), notifications for shares and comments, a take-down button on the moderator page, and testing with real kids.

Originally: Written December 2026 from the
Maker brief (it arrived cut off partway through section 8, so publishing,
safety and sharing are my own proposals). It fits with
[PROPOSAL.md](PROPOSAL.md).

**Decided by the product owner (December 2026):**

1. **Not public:** shared with friends only. No public gallery.
2. **One kind of game first** (M0 to M2), then stories, pets and the rest.
3. **Blocks:** rules are drag-and-drop blocks that snap together (not tap-together sentences). See section 8.
4. **Maker comes before Boards.** (The small foundation from PROPOSAL.md Phase 0, a `kind` on saved drawings, still comes first.)
5. **Where it lives:** inside **Games** ("Make your own" at the top of the Games page), not a new menu button. (Proposed; to confirm.)

**Draw it. Bring it to life. Play it. Share it.**

---

## 1. The idea in one paragraph

You draw a character in Sunrise, put it in a scene, and give it rules in
blocks that snap together: **"When the space key is pressed → jump."** "When I touch
a star → add 1 point and remove the star." "When the points reach 10 →
show the winning screen." Press Play and your drawing is a game. The same
pieces (scenes, things in them, "When → Do" rules) make games, stories,
pets, quizzes and cards: **one engine, many starting points.**

## 2. What Maker reuses from Sunrise

| Maker needs | Sunrise already has | Where |
|---|---|---|
| Drawing characters and things | the drawing editor, and a quick drawing window | `js/editor/*`, `padwindow.js` (`drawInWindow`) |
| See-through backgrounds | "See-through" paper | editor background, `export.js` |
| Cutting the empty space off a drawing | sticker making (trims round the drawing, keeps it see-through) | `stickers.js` (`stickerFromPicture`) |
| Animated characters | animation frames | `animate.js` (`animFrames`) |
| A game loop, gravity, jumping, platforms | Stick Brawl (steps of 1/60 s, islands, falling) | `stickman.js` |
| On-screen buttons for phones | Stick Brawl's controls | `stickdraw.js` (`stickKeysBar`) |
| Sound effects | Sunrise's sound player (makes notes, works on iPhones) | `sound.js` |
| Saving, sharing, folders, Recently deleted, space limit, versions | drawings | `drawings`, sharing, `drawing_folders`, the bin, `drawing_versions` |
| Pictures as files | drawing files | `files.js` (update 12) |
| Step-by-step lessons with "Try it" | the tutorial | `tour.js` |
| Rude-word filter | `clean_words()` in the database | update 21 |
| Reports and blocks | reports, safety blocks | `report.js`, `safety.js` |
| Playing with friends live | game channels | `Server.joinGame` (later) |

So the genuinely new parts are: **the engine** (the player), **the Maker
editor**, **the blocks** and **the Maker home page**.

## 3. Decisions, and where I'd change the brief

1. **Like Scratch in how you build, not like Roblox.** Roblox is 3D worlds, public multiplayer servers, an economy and strangers. None of that suits Sunrise (cost, safety, and the age law in PROPOSAL.md section 10). Maker is **2D, made by you, shared with friends**.
2. **Rules are blocks that snap together** (decided). Coloured blocks by kind (When, Move, Looks, Sound, Points, Control), dragged from a shelf into a stack under a **When** block. Each block reads like plain words, with small boxes to pick from (`space key`, `10`). Because phones make dragging fiddly, there's also **tap a block to add it** to the end of the stack you're working on, and **hold to pick one up** and move it. Sunrise's own look: rounded, in Sunrise's colours, not a copy of another app's blocks.
3. **Ready-made behaviours first.** Most beginners don't want to write "when the right arrow is pressed, move right" four times. One tap: **"Player: arrows move, space jumps"**, **"Collect me: +1 point and disappear"**, **"Enemy: walks back and forth, touching it loses a life"**, **"Wall"**, **"Ground"**. Under the hood they're normal rules, so you can open them and see (and change) how they work. That's how the "why" gets learned.
4. **One engine; "types" are templates.** Platform game, maze, story, pet, quiz, card: each is a starting template on the same engine. No separate systems.
5. **Drawings are copied in, not linked.** (The brief asks to define this.) When you use a drawing, the creation gets its own copy of the picture. Editing it later changes it in this creation only. Deleting or changing the original drawing never breaks a game. The creation remembers which drawing it came from (for "made from your drawing X").
6. **No code, ever.** A creation is saved as data (scenes, things, rules), and Sunrise's own player runs it. Nobody can put JavaScript in a game, so a shared game can't reach anyone's account. See section 10.
7. **Friends only.** Shared with friends (like drawings), no public gallery, no "popular" or recommendations. A wider "show my game to everyone" can be considered later, once moderation and the law are sorted.
8. **Start with one thing done well.** The first version makes one kind of game (a simple 2D game) really well, with templates and tutorials, before stories, pets and the rest.

## 4. The engine

### The stage

- Two shapes: **Wide** (960 × 540, for games) and **Tall** (540 × 960, for stories, pets and cards made on phones). The stage is scaled to fit any screen, so a game looks the same everywhere.
- Drawn on a canvas, 60 steps a second (like Stick Brawl), paused when the page is hidden.

### What a creation is made of

```
Creation
 ├─ settings: name, stage shape, start scene, controls shown on phones
 ├─ pictures: the costumes' pictures (files, like a drawing's photos)
 ├─ sounds: the sound effects it uses (Sunrise's own, see 7)
 ├─ variables: points, lives, and your own (like "has key")
 └─ scenes
     └─ scene: background, size, gravity on/off
         └─ things (characters, objects, text, buttons)
             ├─ name, position, size, turn, see-through, shown/hidden
             ├─ costumes (one or more pictures; animation = costumes in turn)
             ├─ physics: solid, falls (gravity), bounces, can't leave the stage
             └─ rules: When … (if …) → Do …, Do …
```

A stack of blocks is saved as data (users never see this). Blocks
inside blocks (If, Repeat) are just lists inside lists:

```json
{ "when": { "key": "space", "pressed": true },
  "do": [
    { "if": { "touching": "ground" },
      "then": [{ "jump": 12 }, { "sound": "boing" }] }
  ] }
```

### Keeping it safe and smooth

- Limits: up to 300 things in a scene, 100 copies made while playing, 500 rules; a "repeat forever" can't freeze the page (the player stops a rule that runs too long in one step and says so in the editor).
- Touching is worked out with boxes (fast and predictable), with an option for "the drawn shape" later.
- The player is the same in the editor's Play and when a friend plays it.

## 5. What you can say in rules

**First version (enough for real games):**

| When | Do |
|---|---|
| the game starts | move (left, right, up, down, by an amount) |
| this is tapped / clicked | jump |
| a key is pressed / let go | go to a spot / glide to a spot |
| this touches another thing (or a kind of thing) | turn |
| a timer finishes | show / hide |
| points (or a variable) reach a number | change costume / play animation |
| a scene opens | say something (a speech bubble) |
| a button is pressed | play a sound |
| | wait |
| | add / take away points or lives; set a variable |
| | remove this / make a copy |
| | open a scene, restart, show "You win!" or "Game over" |

**Checks (If):** touching the ground; touching a thing; points/lives/a variable is more than, less than, equal to a number; a key is held down.

**Later (from the brief):** follow another thing, move towards the pointer, bounce, change colour/size/opacity, ask a question (with typed or tapped answers), enable/disable, start/stop a timer, health bars, "send a message" to other things (and "when a message is received"), the pointer over a thing, entering/leaving an area, **If … Else**, **Repeat** and **Repeat forever**, random numbers, lists.

The wording stays plain: "points", "lives", "a box to remember something" (variable), "do this again" (repeat). A small **"What does this do?"** on every block explains it with a picture.

**The block shapes:**

- **When** blocks (yellow) have a rounded top: everything stacks under them. Nothing runs unless it's under a When.
- **Do** blocks (Move blue, Looks purple, Sound pink, Points green) click under each other.
- **If** and **Repeat** blocks (orange) wrap round other blocks, like a mouth. If/Else has two mouths.
- **Checks** (pointed ends) and **numbers** (rounded ends) fit into the boxes inside blocks: `If` ⟨`touching` `ground`⟩.
- A block that doesn't fit somewhere doesn't snap there, so you can't make something that makes no sense.

## 6. Your drawings in Maker

**Adding a character or object** (the brief's options):

1. **Draw it now:** the quick drawing window (`drawInWindow`), made a bit bigger, with a see-through background. For details, **"Open in the full editor"**, which opens the real editor with a **"Use in my game"** button instead of Home.
2. **From My Drawings:** pick one; its empty space is cut off (like stickers), keeping it see-through.
3. **From the library:** Sunrise's own simple things (a star, a coin, a block, a platform, a door, a key, a heart), drawn for Maker.
4. **Upload a picture:** from the device, through the same checks as chat photos.
5. **Shapes:** a rectangle, a circle, a triangle in a colour (good for platforms and walls).
6. **Copy** a thing that's already there (with its rules).

**Layers as separate things:** when you add a drawing that has several layers, Maker asks "Make each layer its own thing?" (for example, a background layer and a character layer).

**Animation:** a drawing with animation frames comes in as costumes, with "play animation" ready to use.

**Editing later:** "Edit picture" opens that costume in the drawing window or editor. The thing keeps its name, place and rules; only the picture changes.

## 7. Sounds and music

- **Sound effects made by Sunrise** (jump, coin, hit, win, lose, pop, boing, laser, door, step), played by the existing sound player. They're generated, so there's no licensing problem.
- **Simple music:** a few short tunes made the same way, plus "make a tune" (pick notes) later.
- **Not at first:** uploading music (licensing) or recording your voice into a shared game (a child's voice in something shared is a privacy question). Both can be considered later.

## 8. The screens

### The Maker home page

```
┌─────────────────────────────────────────────────────────┐
│  Maker                                        + Create   │
│  Draw it. Bring it to life. Play it. Share it.          │
├─────────────────────────────────────────────────────────┤
│  Continue editing                                       │
│  [▶ Space Cat ✎]  [▶ My Maze ✎]                         │
│                                                         │
│  Start from a template                                  │
│  [Jump game] [Maze] [Collect the stars] [Story] [Pet]…  │
│                                                         │
│  Learn to build                                         │
│  1 Your first moving character   2 A jumping game  …    │
│                                                         │
│  Shared with me · Friends' creations · Favourites       │
└─────────────────────────────────────────────────────────┘
```

Each card: a picture of the first scene, the name, the kind (game,
story…), who made it, when it changed, **Draft** or **Shared**, a big
**Play** button, and **Edit** if you're allowed. First version: Create,
Continue editing (= My Creations), Templates, Learn to build, Shared with
me. Later: Recently played, Friends' creations, Favourites.

### The editor: computer

```
┌──────────────────────────────────────────────────────────────────────┐
│ ← Space Cat     ↶ ↷    ▶ Play    Share              Saved ✓          │
├────────────┬───────────────────────────────────────┬─────────────────┤
│ Scenes     │                                       │ Cat             │
│ ▸ Level 1  │        ⭐          ⭐                  │ [costume] Edit  │
│   Level 2  │   🐱                                   │ Size  ◀ 100% ▶  │
│ + Scene    │  ▀▀▀▀▀▀▀     ▀▀▀▀▀▀▀▀▀                │ ☑ Solid ☑ Falls │
│            │                                       │                 │
│ Things     │                                       │ Blocks          │
│ 🐱 Cat     │                                       │ when [space]    │
│ ⭐ Star ×2 │                                       │ is pressed      │
│ ▀ Ground   │                                       │  jump [12]      │
│ + Add      │                         − 100% +  ⊞   │ + Add blocks    │
└────────────┴───────────────────────────────────────┴─────────────────┘
```

### The blocks (computer: under the stage, or the whole right side)

```
┌ Blocks for: 🐱 Cat ─────────────────────────────────────────────────┐
│ When  Move  Looks  Sound  Points  Control │                          │
│ ┌──────────────────────┐                  │ ╭──────────────────────╮ │
│ │ when [space ▾] key    │                  │ │ when [space ▾] key    │ │
│ │ is pressed            │  ← the shelf:    │ │ is pressed            │ │
│ ├──────────────────────┤    drag one      │ ├┬─────────────────────┤ │
│ │ when this is tapped   │    across, or    │ ││ if ⟨touching ground⟩ │ │
│ ├──────────────────────┤    tap it to     │ ││ ┌─────────────────┐  │ │
│ │ when I touch [star ▾] │    add it to     │ ││ │ jump [12]        │  │ │
│ └──────────────────────┘    the stack     │ ││ │ play sound boing │  │ │
│                                           │ ││ └─────────────────┘  │ │
│                                           │ │╰─────────────────────╯ │
└───────────────────────────────────────────┴──────────────────────────┘
```

### The editor: phone

The stage stays on top; everything else is in tabs underneath (not the
computer layout squashed):

```
┌───────────────────────────┐
│ ← Space Cat   ↶ ↷   ▶     │
├───────────────────────────┤
│      ⭐        ⭐          │
│  🐱                       │  ← the stage (pinch to zoom,
│ ▀▀▀▀▀▀   ▀▀▀▀▀▀▀          │    drag things to move them)
├───────────────────────────┤
│ Things │ Blocks │ Scenes  │
├───────────────────────────┤
│ When Move Looks Sound … ▸ │  ← the shelf: swipe along,
│ [jump 12] [move → 10] …   │    tap a block to add it
├───────────────────────────┤
│ ╭ when [space] pressed ─╮ │  ← 🐱 Cat's blocks: hold one
│ │ if ⟨touching ground⟩  │ │    to move it, drag it off
│ │   jump [12]           │ │    to delete it
│ ╰───────────────────────╯ │
└───────────────────────────┘
```

Tablets: the computer layout with the side panels as slide-in sheets.

### Playing

- Full screen. On phones and tablets, on-screen buttons appear for the keys the game uses (arrows, jump, action), like Stick Brawl's.
- **Pause** and **Restart** always there. **Back to editing** for the maker.

## 9. Types of creation (as templates on one engine)

| Type (from the brief) | How it's made | When |
|---|---|---|
| Platform game, collecting game | "Player" + "Ground" + "Collect me", points, win at N | First |
| Maze | top-down movement, walls, an exit | First |
| Clicker game | "when tapped → add points", upgrades as variables | First |
| Interactive greeting card, animated invitation | Tall stage, tap to reveal, animation | Second |
| Choose-your-own story, interactive comic, picture book, visual novel | scenes + buttons that open scenes, speech, text | Second |
| Quiz game, vocabulary, maths activity | "ask a question" + right/wrong → scenes | Second (needs "ask") |
| Puzzle, memory game | copies, variables, If | Third |
| Virtual pet | variables (hunger, happiness), timers, costumes for moods | Third |
| Racing, adventure | scrolling scenes (a camera that follows) | Third |
| Interactive diagrams, simple science, presentations | tap things to show labels, scenes as slides | Third |
| Musical experiences, interactive art, virtual rooms | sounds/tunes, tap and draw | Later |

## 10. Safety and security

- **No user code.** Creations are data. Only Sunrise's player runs them.
- **The player runs in a locked-down frame** (a sandboxed `<iframe>` with scripts allowed but no access to Sunrise's page, accounts, storage or the server). The creation and its pictures are handed in; nothing comes out except "they scored 12". A bug or trick in someone's game can't touch the person playing it.
- **Words are filtered:** names, speech bubbles, questions and button labels go through the rude-word filter when a creation is shared (`clean_words`, the same as chat).
- **Pictures:** uploads go through the same type and size checks as chat photos.
- **Report a creation** (like reporting a drawing or message), and the moderator page can see it.
- **Friends only**, no public listing, no recommendations; Family view could later have "Maker sharing on/off".
- **Performance limits** (section 4) so a game can't freeze someone's phone.

## 11. Saving, sharing, publishing and remixing

- **Saving:** a creation is a Sunrise item of a new kind (`kind = 'maker'` on the drawings table, as in PROPOSAL.md). It gets autosave, folders, Recently deleted, versions and the 200 MB space limit for free. Pictures are files, like a drawing's photos.
- **Draft and Shared:** "Share" makes a **shared version** (a saved copy). Friends play that version while you keep editing. "Update shared version" when you're ready. A half-finished change never breaks what your friends play.
- **Sharing:** with chosen friends or a chat (a "Play" card in the chat, like game invites).
- **Feedback:** a friend can leave a ❤️ and a comment (reusing comments).
- **Remix:** only if the maker turns on "Friends can remix". A remix is a copy with **"Remixed from Space Cat by Sam"** kept on it for good.
- **Portfolio:** shared creations can be added to your profile's best art (later).

New database parts (small):

| Table / column | For |
|---|---|
| `drawings.kind = 'maker'` | creations (from PROPOSAL.md Phase 0) |
| `maker_shared` | the shared version of each creation (a copy of its data), who it's shared with, remix allowed |
| `maker_plays` | your own recently played list and favourites (only you see it) |
| `drawings.remixed_from` | keeping who made the original |

## 12. Collaboration (later)

Editing a game with a friend at the same moment is much harder than a
drawing (two people changing the same rule). Plan:

1. **First:** share with "can edit", one person at a time ("Sam is editing: you can watch or play").
2. **Later:** live editing per thing (each thing's rules can only be changed by one person at a time), reusing the live channel from drawing together.

## 13. Learning to build

Short, hands-on lessons using the tutorial's "Try it" steps (it waits
until you've done it), each explaining **why**, not just how:

1. Your first moving character (draw it, arrows move it: "the game checks the keys 60 times a second").
2. A jumping game (gravity, the If block "only jump when touching the ground", and why without it you can fly).
3. Collect the stars (touching, points, removing things).
4. Win and lose (checks: "when points reach 10").
5. A maze (walls, solid things, an exit to the next scene).
6. An interactive story (scenes and buttons).
7. A virtual pet (variables and timers).
8. A quiz (questions, right and wrong).

## 14. Build order

| Step | What | Done when |
|---|---|---|
| **M0. Try the design** (small) | the editor's layout and the blocks (drag, snap, tap to add) working on a phone and a computer; try it with 2 or 3 kids | they can build "when space is pressed → jump" without help, on a phone |
| **M1. The engine and the first game** (large) | stage, things, costumes from drawings (with cut-out), the first-version When/Do/If list, points and lives, win/lose screens, Play/Pause/Restart, phone buttons, autosave, the locked-down player | someone draws a cat, makes it jump and collect stars, and wins, on a phone and a computer |
| **M2. Templates and lessons** (medium) | ready-made behaviours, 5 templates (jump game, maze, collect, clicker, blank), lessons 1 to 5, the Maker home page | a beginner finishes lesson 2 alone |
| **M3. Stories and cards** (medium) | several scenes, buttons, speech and text, Tall stage, "ask a question" | a choose-your-own story with 2 endings can be made |
| **M4. Sharing** (medium) | shared versions, friends play it, Play card in chats, ❤️ and comments, remix with permission, report, word filter | a friend plays your game from a chat message |
| **M5. More logic** (medium-large) | If/Else, Repeat, messages between things, random, timers, follow, copies, animation from frames, more sounds, pets, quizzes | the virtual pet and quiz templates work |
| **M6. Together and portfolio** (large) | take-turns editing, then live editing; creations on your profile; a "what went wrong" helper (shows which rule ran) | two friends build one game |

Rough size: M1 is the biggest single piece of work so far in Sunrise
(comparable to the whole drawing editor's core). M0 to M2 together give a
real, useful first version.

## 15. How we'll know it works

- With real people (kids with a parent there, teens), watch them make something from nothing, without help.
- **Signs it's working:** they **finish** a game (it has a way to win), they **change it after playing it** (the build–test–improve loop the brief wants), a **friend plays** it, they **start a second one**.
- **Not** time spent in Maker.

## 16. Still to decide

1. Confirm Maker goes **inside Games** ("Make your own" at the top), with no new menu button.
2. If there's more of the brief after section 8, check this plan against it.

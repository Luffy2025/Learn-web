# TESTING.md: How we test Sunrise

_Last updated: 19 December 2026_

The short version:

1. **While building, test only what you changed.** Pick the tests for that part of Sunrise from [the map](#which-tests-cover-what) and run just those. A few tests take about 20 to 40 seconds.
2. **The full suite is for the end of a big feature** (like the phone redesign), not for every change. **Ask the product owner before starting it.**
3. **Look at it as well as testing it.** For anything you can see, open Sunrise in the browser at phone (375px), tablet (768px) and computer (1280px) sizes. The tests check what the code does; your eyes check that it looks right.

## Testing effectively (set by the product owner)

Most of the time goes on building, not on running tests over and over.
Every test run has to earn its time.

1. **Test what the change can break, not everything.** A little change:
   its one test. A change to one part: that part's tests, not the whole
   system. A test that can't fail because of this change isn't run.
2. **Only tests that bring real value.** Fast checks first: `npm run check`
   (seconds) catches what it can before any browser test. A browser test
   runs only for what Node can't check.
3. **One run, at the end.** Not after every edit. After a fix, only the
   test that failed. Known flaky checks aren't rerun (WORKING_FAST rule 7).
4. **The end of a stage**: the tests for what the stage changed, picked by
   what it could break; the whole World list only when the stage changed
   something every part of World uses (like the core).
5. **The full suite only at the end of a whole PRD or big feature**, after
   asking the product owner.
6. **The tests themselves are reviewed once in a while**: after each PRD,
   or when a run feels slow. Time every test; then speed up the slow ones,
   merge the ones that check the same thing, drop the ones that never catch
   anything, fix or list the flaky ones, and keep [the map](#which-tests-cover-what)
   precise, so a change names few tests. Write what changed in
   [Test reviews](#test-reviews).

---

## When to test what

| When | What to run | Ask first? |
|---|---|---|
| While building (after each change) | The tests for the part you changed ([the map](#which-tests-cover-what)), plus a look in the browser | No |
| Before an ordinary commit | The tests for every part the commit changes | No |
| A test failed and you changed the code | Only the test that failed (and any others for the same part) | No |
| You changed a test (its expectations) | Only that test | No |
| **The end of a whole PRD or big feature** | **The full suite** | **Yes** |
| A failure that looks like it has nothing to do with your change | The same test on the last commit, to see if it failed before ([below](#is-it-my-change)) | No (it's one test) |

A **big feature** is one that changes many parts of Sunrise at once: a redesign, a new app, a change to how saving or the server works. Changing one window or one tool is not a big feature.

## Which tests cover what

Each line is one test. "Two windows" tests drive two Sunrise windows side by side (two people: sam and alex), so they're slower; run them only when you changed something two people share. Use the names in the first column (they're what `tests\run.ps1 -list` shows).

**Logging in and accounts**

| Test | What it checks |
|---|---|
| `steps` | Signing up, logging in, wrong passwords, moving an old browser-only account; chat in the editor (the Chat tab) and the computer editor's layout |
| `steps35` | The Account window: its tabs, Settings (Your profile at the top; colours, chat look, calm animations, pop-ups), Help |
| `two36` (two windows) | Settings follow your account; changing your display name (shown in the menu) |
| `two39` (two windows) | Profiles (tap a name: words, best art, Add friend, Accept, Message; changing yours in Settings → Your profile), "See requests" in Notifications, new friends' private chat, Call back from a call message, full screen games on tablets, leaving a game with friends asks first |
| `steps32` | Safety: the admin's alerts, the red number on Me, the note for someone who's blocked; the moderator page (Reports: Dealt with, Warn, Block, Unblock; Blocked words) and the warning someone sees |
| `steps49` | Learn to draw (the steps, the faint lines, Finished), seasonal themes, the take-a-break reminder, Make a book (the PDF), rewards (locked brushes, Unlocked!, the Gold brush), streak freezes, the tutorial's speaker |

**The drawing editor**

| Test | What it checks |
|---|---|
| `steps4` | Drawing, layers, zoom, dragging the page, the vertical (phone) page |
| `steps5` | Drawing layers, saving and opening again, deleting a layer, Clear, old drawings still open |
| `steps6` | Redo, copy/paste/duplicate, picking several, paint bucket, colour picker, bold/italic/underline |
| `steps7` | The Tools tab, brushes, perfect shapes, pen pressure, smoothing, mirror and Kaleidoscope, snap guides, group, lock, gradients, the photo editor |
| `steps9` | Canvas size, lines catching up, the Curve tool |
| `steps10` | Turning/flipping the view, smudge, blur, gradient fill, recent colours, palettes, guides |
| `steps12` | The Select tool (lift part of a drawing and move it) |
| `steps13` | Adjust colours, fonts, text outline/shadow/curve |
| `steps16` | Animation: frames, onion skin, play, GIF and video |
| `steps22` | Dragging rows in the Layers list |
| `steps24` | Layer opacity, blend, alpha lock, duplicate, merge down, thumbnails; the ruler; the reference picture |
| `steps29` | See-through background, dragging off the page to delete, handles, the newer tools |
| `steps30` | Picking several things on the canvas; Share Sunrise (the new QR code and link, from Me); "Sunrise has a new home" (only on the old GitHub address) |
| `steps21` | Saving drawings' pictures as files (WebP, empty layers, cut edges) |
| `steps26` | Offline saving, Finish the Drawing, the tutorial card (Start, Later, kept with your account), chapters leading into each other, What's new |

**Phones, tablets, the menu and windows**

| Test | What it checks |
|---|---|
| `steps28` | A phone-sized window: the editor's one-row top bar, ⋯ More, the tool dock and colour sheet, the chat sheet, Layers sliding in; the Chat app one thing at a time; the menu (bottom bar), Me; the Account window's ✕ and pulling a window down to close it |
| `steps38` | Every window is small (440), medium (620) or large (900) on a computer |
| `two41` (two windows) | More on profiles: status, colour, background, who can see it and add you, online and last seen, ⋮ Report and Block on a profile, seeing best art big and hearts, games and badges, friends you both have, picture frames and name colours |
| `steps43` | Colouring pages (the cards, the outlines, the paint bucket stops at them; From a photo), quiet hours (the times, past midnight, no ding, the note for the alerts helper), Steady lines (remembered) |
| `two44` (two windows) | The friends' feed (post, see it, heart, comment, delete a comment, take it down, Post on a card, 5 a day, Remix), Friends this week, challenge streaks with friends |
| `two46` (two windows) | Contests with friends (start one, post, vote, the winner and their badge, a drawing for it, delete it), Your month (the numbers, your colour, Save picture, last month) |
| `steps42` | Home page: picking several drawings and deleting them at once (Select, holding one down, Select all, asking first, shared ones can't be picked) |
| `tests/sw-test.mjs` (Node.js: `node tests/sw-test.mjs`) | The offline helper (`sw.js`) on a pretend Cloudflare (`hello.html` → `hello`) and GitHub: clean saved copies, opening offline, the update check |
| `steps40` | Quick info bubbles: pointing at a button, holding it down (it doesn't press it), a quick tap, Stick Brawl's buttons left alone, on top of windows |
| `steps33` | The tutorial's chapters and "Try it" steps, going from page to page, the Help centre, Stick Brawl practice |
| `steps23` | Sunrise's own question box (instead of the browser's) |

**Chat (two windows)**

| Test | What it checks |
|---|---|
| `two` | Friends, profile pictures, chatting, Read/Delivered, unread numbers, mute, typing, editing, photos and videos, groups, limits, sharing a drawing, drawing together, blocking |
| `two11` | Reactions, replies, sending a drawing to a chat, folders, search, dark mode, the shortcuts page, installing |
| `two14` | Searching messages, voice messages |
| `two15` | Notifications (turning them on and off, phones that switch them off, tapping one) and call alerts |
| `two17` | The Chat app's look, voice and video calls |
| `two31` | Picking several messages and deleting them |
| `two45` | Polls (start one, vote, change and take back your vote, live for the others), pinned messages (pin, the bar, unpin, unsend), messages waiting for the internet (kept, sent when back online, Don't send) |
| `two8` | Drawing together: live cursors, comments, time-lapse, version history |

**Games**

| Test | What it checks |
|---|---|
| `steps19` | Speed Sketch, Trace It, Memory Draw; leaving a game stops it |
| `steps37` | Stick Brawl: drawing weapons and blocks, the keys bar |
| `two20` (two windows) | Draw & Guess with friends |
| `two25` (two windows) | Pass the Picture |
| `two34` (two windows) | Draw & Guess rounds, Stick Brawl with 2 players, message notes, shared drawings, calls from a notification (also tapped just as Sunrise opens) |
| `two27` (two windows) | Reporting, and the weekly challenge |
| `two47` (two windows) | Draw Battle (the same word for both, drawing, voting, not your own, the winner, Rematch, Teams and stars, invites, leaving) |
| `two49` (two windows) | Family view (the child's code, linking, the grown-up's view: time and friends, setting breaks and quiet hours, "Set by your family", only the grown-up unlinks), close friends (the menu, a close-friends post), levels (Level up!, the frames they unlock), banners (like Discord's: across the top, the picture over its edge; behind a friend's chat, Friends row and chat top) |
| `steps59` | Sunrise World phase 1: the Dashboard's My World, the starter island made and saved once (4 pieces, a cottage, a dock, trees, each thing in its own piece), the island in 3D with its things, within the phone budget, the hint, renaming, ⋮ Picture quality → Low (no real shadows), Who made the models, back to the Dashboard (where you were looking kept), opening it again (the same island), a device without 3D |
| `steps60` | Sunrise World phase 2: you on your island (the Explorer, on the path), within the phone budget, walking (the cottage stops you, never inside it), the sea stops you, the dock doesn't, jumping (and the Jump button), sitting on the bench (Sit lights up, facing out, Stand up, back where you were), a chair (E, at the right height), the ground, the keys (W, and typing the island's name doesn't walk you), the stick, Your look (5 people, Knight, hat off, yellow cape, cape off hides colours, Done saves it), back and again (the same look, where you left), a new picture quality (still where you were), an avatar that can't load (the island still shows). Time goes on by hand (`worldWalk.tick`) |
| `steps61` | Sunrise World phase 3: Build mode (the panel, you stand still), the tray (5 kinds, friendly names, no city buildings), placing a wall (the hint, the middle of a tile, not on the sea, saved), Turn, Copy, Delete, Undo, Redo, dragging, keys (R, Ctrl+Z, Esc), Free (anywhere, eighth turns), Paint (soil, more land on the sea, Undo a whole stroke, saved), Height (raise, lower, saved), walls stop you, the doorway doesn't, the phone budget, a step too high, Stairs, roofs see-through, the map (Name this place, Go), coming back to it all, another device changed a piece (the newest is shown). On Low quality; answers `prompt` itself (fake.js's `askText` uses it) |
| `steps62` | Sunrise World phase 4: the coin button (0, a quest ready), Quests (15; Get 25; claiming again refused, even straight to the server), a quest the server works out (naming your island), the Shop (24; too few coins: no; the app's number changed to 9999: the server still says no, and the real number comes back; buy the armchair), History, the tray (shop things locked with a price, tapping opens the shop; bought ones place and save), a taxi you haven't bought refused by the server, Your look (a gold hat: buy it, wear it), Saved outfits (save, wear), a rainbow cape you haven't bought refused, coming back. `fake.js` has the same coin rules as update 31 (`FAKE_COINS`) |
| `steps63` | Sunrise World phase 5: Build → Mine (8 things), an easel showing your drawing (picked in a window, saved with which one), Change and Undo, a TV playing an animation's frames, a sign (words, a sticker), a trophy (only badges you've earned), an arcade machine (walk up: Play, your game in Maker's player, stop: back on your island and walking), a deleted drawing shows a blank frame, coming back |
| `steps64` | Sunrise World phase 6: Build → My models → Model Maker, the templates, a chair (6 parts, a seat), colour, Undo, Redo, add and delete a part, Mirror, a slider, Draw a shape (a ring of points), a drawing on a part, Save (name, parts, picture; ready to place), place it, it's a seat, sit on it, Edit model (the island's copy changes), coming back, Delete (from the island too) |
| `steps65` | Sunrise World phase 7: Build → Adventure (the treasure hunt example, chest, door, lamp, portal, 5 people), names and rules saved, the rules editor (its name, its blocks, World's shelf, renaming, Undo), Play: a quest from "when the island opens", the chest locked, talking to the king (his name, Next, two lines), quests ticked, a big Quest done, a note, the chest opens, Build puts things back, a door that opens as you come near (and lets you through), a lamp on and off, a rule that never stops is stopped (it says so), coming back |
| `two66` | Sunrise World phase 8, two windows: Sam's island with a sign; Alex visits from the ⋮ menu (whose island, no Build, Your look or coins; the sign's words filtered); they see each other ("Here: …"), Alex walks and Sam sees where (running), Alex's gesture, a visitor can't change anything (even straight to the server) or Build; Sam makes Alex a builder; Alex builds, Sam's Build waits for the turn, Alex's tree arrives on Sam's island; "Nobody" can visit |
| `steps67` | Sunrise World phase 9, a check for each: Island look (autumn drawn again; night: stars and the lamp lit; rain; snow; the real time; follow the seasons; the months and hours), a pet (a cat, saved, it follows you), a boat (Get in from the dock, it sails, not onto land, Get out at the shore, saved), a go-kart (faster than running, stops at the cottage), the ground built a piece at a time (one piece, or two for an edge tile), a bigger island (64: a ring of sea, everything in place, painted land saved at -1, 0; the map; 96; no bigger; within the budget) |
| `steps68` | Sunrise World: the camera follows you (swings round behind you; off and on in ⋮), your home (walk into the cottage door: your own room, no island; saved at 16, 16; the starter room; Build at home: wallpapers and floors; mint wallpaper and a carpet saved; out over the doormat to the cottage door; back in as you left it; leave World from home and come back home). The older World tests set the camera to stay put (they walk in set directions) |
| `steps69` | Sunrise World: the quest list (coin quests, three at most, ready first; opens and closes, kept; tap: the quests window), the hotbar (9 numbered things with pictures; press 3: Build with a bush, put down; the last thing picked in the tray goes first; tap it: Build with it), lanterns, fences and flower beds (in the trays; put down and saved; walk through the rose arch, not a flower bed; lanterns lit at night) |
| `steps70` | Sunrise World: rooms in your home (My home; add a bedroom: its own piece, doorways both ways; a cactus saved in the bedroom; walk through the doorways; tap a room; add and remove a study; come back in the room you left from) |
| `steps71` | Sunrise World, from the pictures: the avatar screen (3D you on a stage, tabs, Randomize, saved), emotes (6, a bubble, closes), key labels (E Sit on the bench; gone when you walk away), Take a photo (button and R; Draw on it: a new drawing), a fountain (the model made in Blender, with its moving water), a gazebo (walk in onto its floor) and a windmill (its sails turn) |
| `steps72` | Sunrise World: animals (Build → Animals: six real models with pictures; put down and saved; the duck on the water; the sheep the right size, wandering, always on land; the duck always on the water; they don't stop you) |
| `steps74` | Sunrise World, two layers: your own land (256 × 256 tiles: only your island saved, the causeway to the mainland, sea to build out into, a piece added when you change it, nothing past the edge), within the budget; a finger on the stick never turns the camera; Explore: the big world (the product owner's Sunrise World Map, 4 × 3 km, the same for everyone from one seed, the Town Plaza in the middle, look-only, the far-off land, its square-km live channel); the people near you shown (not far off, never blocked; someone walks up and appears); the map's three zooms and fast travel ~1.5 km (the town put away, the next channel); How far you see; the wind, soft room light, the effects forced on and within the budget; Home: your land and lantern there |
| `two75` | Sunrise World, two layers, two windows: Sam and Alex (not friends) go Explore and meet in the town: each sees the other with a name, "Near you: Alex", Alex moves and Sam sees it; Alex travels 1.5 km: they don't see each other any more |
| `steps76` | Sunrise World: the Nature preview (a place of its own, laid out by hand; My Land's look B; the speed readout); the benchmark garden (fountain, rose arch, pergola, table and chairs, benches, roses, pots, terrace walls, flower beds, paving); warm windows at night; the water's depth and wading; the brush; nothing saved; the garden on your land (⋮ → Add the example garden, one Undo); Colour and light A, B, C, Classic |
| `steps77` | Sunrise World: My Land's island maker (docs/SUNRISE_MY_LAND_GENERATION_RULES.md): its numbers in one place with a version; six seeds, six islands passing every check (land, room to build, clearings, home plot, start, woods, steep land, hills, getting about, paths, water, edges, plants, nothing from the shop, the same seed the same island); the New island preview (⋮; nothing saved; Build works); the Island report (15 checks, the map's 7 layers, big enough buttons); Another island; your own island still made the old way |
| `steps78` | Sunrise World: the Explore world, stages 1 to 5 (docs/design/EXPLORE_WORLD_PRD.md): 4096 × 3072 m; the Town Plaza in the middle, the 13 regions of the product owner's Sunrise World Map, every building's spot kept at its size, the village, the garden, the farm's fields, the docks, rivers with bridges, the Snowy Peaks, Luminous Isle, the volcano islet; no stacked small waterfalls; the 9 checks; the same every time; ⋮ → New Explore world preview (4 × 3 km, look only), its report; Explore goes there now |
| `steps79` | Sunrise World: the development link (docs/design/CORE_DEV_TOOLS_PRD.md R1): Lantern Cove opened by a link straight after logging in, standing on the cliff top (and 1.5 m from its edge), the address keeping the link, leaving World drops it, a bad link reaches the dashboard with a message |
| `steps80` | Sunrise World: the game walks the same as Node (R8, R9): the Lily Falls grid (404 walks) and 2,709 points of ground, water and rock in the game equal `tests/node/fixtures/lily-falls-baseline.json`; `-record` saves them again |
| `steps81` | Model Maker's Edit Mode, stage 1 (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): every shape into Edit Mode and back looking the same (pixel-compared), picking (tap, box, points, all, invert, grow, shrink, a loop), moving by typed numbers, undo, redo, two fingers never edit, mirror and names on a mesh part, saved, My models without parts (kind and tags), placed, opened again, a visitor's page builds it, "Reload to save", draw calls and triangles while editing a big mesh; stage 2: each shape tool by its key on a cube, the adjust card's distance, one undo after adjusting (the shape before the tool), redo, the card ended by a drag, too thick refused, the whole shape never deleted; stage 3a: loop cut by Ctrl+R and its cuts, Ctrl+R in the card's box never reloading, subdivide, the moves' 5 cm steps with snapping on (7 cm off), the Smooth angle slider (saved, hidden for other parts); stage 3b: Ctrl+B bevels an edge (width and steps on its card, too wide refused), Shift+Ctrl+B a point's corner |
| `steps82` | Edit Mode on a phone (390 × 844): every tool's button on the screen, 44 px, with words, 13 px text; each one works; Done. Stage 2: the five shape tools in their sideways row (each reachable, 44 px), each pressed (extrude, inset, delete, fill, merge), the adjust card on the screen, the view left uncovered between the top bar and the bottom panels (at least a third); stage 3 and the final review: Loop cut, Subdivide and Bevel pressed by their buttons, two fingers moving never change the shape |
| `steps122` | Edit Mode, stage 2, on a phone on its side (844 × 390): every button reachable and 44 px, Extrude and its card on the screen, the view left uncovered at least a third; stage 3a: the loop cut card (cuts and slide in one row). (steps81, 82 and 122 wait for World's card and press it again if World hasn't started in 30 s: a busy test machine once lost the first press) |
| `steps123` | The farm's rework, stage 1, on a phone (the window narrowed to 390 and 320 px): the dock (Field, Shop, Friends, Tasks, More) at the window's foot, 44 px with words; More's sheet with the rest and the times switch, a place in it pressed through More, Escape closing the sheet first; the top bar in one row ("Level N" in its badge, the place under the heading); the field (all 24 plots), its tools and the dock without scrolling; quiet plots (a growing plot's time only on the plot you're on, or every plot by the switch, kept on the device; ripe a sparkle, its word kept); nothing wider than the window at 320 px |
| `steps124` | The farm on a small phone on its side (568 × 320): the rail of places (each reachable, 44 px), the field whole on the screen at the window's height (each plot's circle about 21 px: this browser leaves 227 px of height; stage 2's field crop raises it), its tools beside it, nothing wider than the window |
| `steps83` | The farm at home (docs/design/GARDEN_FARM_PRD.md, stages 2a, 2b and 2c), on a computer: the Garden button on your home island opens the farm (its ✕; World's 3D paused while it's open); before update 38 it says so kindly; your first farm (6 plots, 6,000 farm gold, the starter seeds); the field (a grid of 24 plots, labelled, plots for sale, one Tab stop, arrow keys) and its pictures (the sprite sheet); tapping (the seed picker, tending, harvesting, how it's doing), quick taps sent together, what happened said; the tools (tap then tap, or drag), Tend all, Harvest all (the server's skips said), digging (asked when sprouted), fertiliser, T and H, World not walking; the warehouse (selling), the Shop (seeds, land), Sunrise coins (the room); tasks (the main task, daily tasks waiting a week), the day's gift, a level up's card; stage 2b's crops in the Shop. The slanted field (stage 2c): its picture; every plot's soil middle pressing that plot (an empty field; a tall tomato on every plot, at two widths); each plant's foot on its plot; front over back; the layers' order; a back plot's focus outline; the marks (a short time, Ripe, a need, a price tag, a padlock); the label; the picture failing (plain soil diamonds); a held tool's first plot outlined and named, acted on at the lift, nothing when lifted off; a drag taking a plot only near its middle; digging asking first; the line under the field (focus, the mouse, what's next; not live). The field in 3D (stage 2b): put down for you beside the cottage (level, its nature and trees' leaves moved off it, saved), plants on the right plots by stage (worked out by hand, turned and moved with it), straw on unbought plots, ripe in time; no room: the farm says what to do; put back when you're back to playing, and on the next visit; Build moves and turns it (Undo too), never copies or deletes it; its worst case (24 plots, every kind and stage) within its allowance on Low (35 draws, 80,000 triangles) and the view within the phone's budget; stage 1's raised bed kept as an ordinary bed; the farm away on the server: no field, nothing said; stage 6b2: a sea kale drawn in 3D by its own model, its picture from the second sheet, the mouse on it over another plot's soil naming its own plot; stage 6t: travel berries drawn in 3D by their own model |
| `steps84` | The farm on a phone held upright (390 × 844; the test browser opens it about 480 wide, so the farm window is narrowed to 390 and 360 px for the field's checks): the farm as a sheet; dragging a tool across plots plants them without scrolling or closing the sheet; every button but the field's plots 44 px or more and on the screen, nothing wider than the screen, in the field and every panel; the slanted field edge to edge, every plot's soil pressing it, each plot holding a 24 px circle (WCAG 2.5.8: the plots are UI.md's one exception to 44 px); the dark theme's plots see-through; the Friends place (every More open, your dog and its food) and a friend's farm's tools (Help all, Pick all, the tricks) fitting too; stage 3c: the welcome back card, the Invite row and the window from the Dashboard fitting too; stage 5a1: the Ranch view (cards, the meadow, a card's names open) fitting too |
| `steps86` | The farm's friends (stage 3a; one page, the pretend server playing both friends): the Friends place (your friends with a farm, their level and a "Needs a hand" sign, not when they last played; a friend whose island is set to Nobody can visit isn't there); visiting a friend's farm in the window (their name and level, none of their money; Back to my farm; Help all; tapping a crop that needs a hand helps it: your XP, their log); your farm's log (Thank you for help, not for a visit; once); on a friend's home island in World their field shows their plants (no visit logged for walking there), the Garden button opens their farm (that's the visit), and your farm never shows on their field, within the phone's draw budget; stage 3b: before update 40 nothing of it; picking (the Pick mark, tap, Pick all, too early said, once per crop), a guard dog said before you pick and catching you (its roll forced), tricks only once allowed (held Weeds and Bugs tricks), your settings (just your dogs: no switches), your dog and its food, the log's More: Report, Block; stage 3c: before update 41 nothing; friends without a farm and Invite (no count, no progress); who invited you; the thanks once; the welcome back claimed once |
| `steps90` | Planting from the hotbar (stage H), on a computer: by your field the hotbar is your seeds (1.5 m in after half a second, 3 m out, walking past keeps your things; the order, counts, pictures, the rare mark, a locked one, the line), the door's spot measured; `pointAt`, `hitAt`, `cropUnder`; holding and putting down every way, the outlines; which plot a tap means (lit on press, the same plot on lift, a tall crop or a tree in front: nothing, a drag or two fingers: the camera's, its events never blocked); planting (quick taps in one call, seeds counted with those on their way, the words, a refusal reads the farm again, the window waits for plantings, leaving still sends them); More seeds, Buy seeds, an emptied slot; Build |
| `steps91` | Planting from the hotbar on a phone (390 × 844, as narrow as the test browser goes): the bar and its line fit, the bar scrolls and keeps the slot you hold in view, a finger's tap plants |
| (stage S1) | The Shop's tabs and cards are checked in the farm's pages: steps83 (the cards, a buy card, the next 4 locked, arrows, focus), steps84 and steps85 (every tab at a phone's size, upright and on its side; the tabs in view), steps86 (the guard dogs in Pets), steps88 (Items, corn's card), steps89 (the Crop book's arrows), steps90 (the hotbar's Buy seeds opens Seeds, focus kept), steps92 (Rare), steps93 and steps94 (Items) |
| `steps94` | No daily limits (stage L): before update 47 the old words (3 fast bags a day, no Tricks part, trick tools without counts); the Shop's Tricks part (its honest words; level's price; Buy 5, Buy 1; never "buy" counted; not in the warehouse); the trick tools' counts (× 5 → × 4), a trick from the bag, a radish refused (half an hour), the last bug lets the tool go, "You have no bugs"; the log keeps each trick's kind and groups a friend's day of tricks on one line with Block; fast fertiliser 4 times in a day, its words without "today"; the Tricks part shut with no real friend |
| `steps95` | Special plants and the plant of the day (stages S2 and S3: all five; marigolds' XP gain, the clover's luck (a roll lucky only beside it), the lantern tree's seeds in the warehouse, their level-up cards, the Crop book's five tiles, each drawn in 3D (a young one its young look, the farm rework's stage 3e1), the clover's sparkles, the lantern tree's glow at night): before update 48 nothing new (grapes an ordinary crop); the Rare tab's Special plants (locked by level, then by their challenge with its progress, at full contrast; open: power, harvests, price; a buy card, bought, focus kept); the plant of the day (its line, the card's half price, bought at it); the seed picker (special seeds last, marked); one at a time; the honey bush's outline on the plots it helps (3:1); a crop beside it boosted and its "+2 from the honey bush"; grapes' 4 crops then the plot empty, their keepsake; no fast fertiliser on them; the dig question naming the crops lost; level 10's and 20's cards; the Crop book's Special plants row; a friend's visit (the gift sign, taken once, the log's line; picks and tricks refused); the hotbar (special seeds last, marked; an emptied one opens Rare); 3D (the honey bush ripe and between crops, its bees: none at Low, one layer, still with calm motion; the field's budget with them) |
| `steps96` | The ranch (stage 5a1): before update 49 nothing new (no Ranch tab, no grass, no Ranch view); the Shop's Ranch tab (the paddock and chicken locked below level 15; Buy it once room's found beside the field, asked first; grass seeds and a bale once it's yours); the paddock put down beside the field, saved (`ref: "r"`), Build's, nobody walks into it from any side; gone: put back, you moved out of its place, a tray animal's home moved clear (never removed); animals bought (the first the favourite, a name from the list, the fifth to the meadow, said), a resent request buys one; Field / Ranch; the Ranch view (the paddock's picture by its hay, the trough's words, a card each, the favourite's star and screen-reader name, Collect and its keepsake words, Collect all, Pet, Name (four names, More names, chosen), Favourite, Swap; every button 44 px; never "hungry"); the trough run out (its words, the day it ran out, no hay), Feed, the fill moment's hearts in 3D, a bale; a grass harvest's Put it in the trough; the warehouse (eggs with a picture, grass never sold, Sell all), the Crop book's Ranch row and first egg, level 15's and 17's cards; a friend's ranch (Pet only); the hotbar (grass seeds, never goods); focus kept on its button when the window's timer draws the Ranch view again; 3D (the herd, each with its egg shown, wandering, still with calm motion; a tap collects, a second pets (hearts still with calm motion), a tap after it wandered still finds it; the ranch's draw calls: 14 at most) |
| `steps97` | The ranch's four more kinds and room (stage 5a2): before update 50 nothing new (chickens and ducks only, no Room, a sheep refused); the kinds by level (the next locked); room in order (a bigger shelter: asked first, its price, "6 places", the meadow's duck moved in and said; the hay barn locked by level; all three: 10 places, the meadow's moved in; a fourth refused); the Ranch view (the room laid over the picture, 10 of 10, Swap in's chooser with focus on its first, swapped; never "hungry" or "sheeps"); the words ("1 milk bottle", "collected from your sheep", level 20's and 26's cards, "Buy an alpaca"); 3D (six kinds, one bubble layer, the room's model, each kind's height, calm motion still, a far-off bubble tapped 15 px off its middle collects; the ranch's draw calls with all six kinds and full room: 14 at most, logged) The farm rework's stage 4b: walking, their legs swing (each one's swing above 0, its shadow's material too), calm motion none, and once drawn the animals' materials built with the swing. |
| `steps104` | Weeds and bugs that reward both (stage 5c2): before update 58 the old words (no reward); a bug on a real friend's crop (your XP and gold, how long they have); a friend's weed on yours (its words in the plot's spoken name), tapped: pulled in time, your reward said; a bug left past its quarter (slowing the crop, ready later than one pulled in time), pulled late (still the reward); helping pull a third friend's weed (yours: a tenth; your own bug left); the Shop's words |
| `steps105` | The Admin panel and big messages (stage A), from the Dashboard's farm window: before update 59 the panel as before (its word Admin); the admin (named owner): Me | Username | Everyone, Me first and outlined, typing a name choosing Username, only what adds for a player, asked first, the choice kept after an action, what you've sent; a big message to yourself held while the farm window is open, then shown (its heading, words, the password line, focus on Close), Escape counted as read, never again; one waiting for a player at sign-in; the player's gift card; sign-out closing it; test1 without the row |
| `steps106` | Picking every plant and guard berries (stage P), from the Dashboard's farm window: before update 60 a rare crop its owner's; after it a friend's Pick all takes a rare potato (its rare fruit) and a giant (its own fruit: giant pumpkins); the Guard tool (with berries), its "how many hours?" card (− and +), still held after; the owner's guard words; a friend sees only "Guarded" and can't pick it; a giant's harvest in its own fruit's words; the warehouse's guard berry line and the giant fruit's ring; the guard berry seed's card |
| `steps107` | Mosquitoes that reward both (stage 5c3), on a phone's size: before update 61 no Put mosquitoes and no Wave them off; a real friend's Put mosquitoes (3) on each grown animal (none on a young one), the sender's thanks ("Alex has till … to wave them off"), never two at once, every button 44 px inside the window; the owner's card ("Mosquitoes from Sam: waving them off by …"), waved off in time (the reward), two hours on "slowing Bess to half pace" with the cloud's picture, waved off late (still the reward); the log's line with Block and Report; one between collects; the Shop's Tricks part (mosquitoes); the cloud over a clouded chicken in 3D, a tap waving it off |
| `steps103` | Friends on the ranch: brushing and feeding (stage 5c1), on a phone's size: before update 57 a friend's Ranch is Pet only; on a real friend's Ranch view Brush on each grown paddock animal (none on a young one; one waiting said; said with its share; once today, its spoken name), the 20th chicken brush an egg of your own; Feed 5 and Feed all (asked first with your own trough's time; a thank-you egg; no grass said); every button 44 px inside the window; your own cards ("Brushed by Alex…", then the egg made after it); your log (a friend's brushes on one line, their grass) with Thank you; How luck works' brushed odds; a giant from a good made after a brush |
| `steps102` | The rare looks (stage 5b3b), on a phone's size: the Merchant tab's speckled hen (its own picture, 100 acorns and the chicken's farm gold), the turn with the looks after the things (each where it is: "Here now", "Its next visit brings it"); bought, asked first: a young chicken with its look, where it went said, its price taken (no goods); bought again: its own words; its Ranch card's picture and words; the 30 counting ordinary animals only; a tester gives a blue duck (twice: one); 36 cards on a phone (inside the window, 44 px buttons); 3D: each kind's layer with its looks, a black sheep darker than a sheep, the ranch's draw calls with a look of each kind (14) |
| `steps101` | Things earned by play and the merchant's wares (decision 0012; stage 5b3a, its looks off): before update 55 the six farm things locked in Build's Outdoors (a padlock and "To get", their spoken name), last in the tray; tapped: your farm's window with the merchant's words before the paddock, focus back on the tile after; a locked one can't be picked; with the paddock: the Merchant tab's straw beehive for 100 acorns and 15 eggs, the whole turn, asked for the stone well next (once a visit); bought, asked first: unlocked in Build without reloading, picked to put down; Hide things to get; a tester gives the wind pump; stage 6b1: the eight souvenir decorations locked too (14 in all), the little lighthouse's words ("from your pet's trips to Pebble Bay"), tapped before update 65 ("It comes with pet trips") and after it (the album at Pebble Bay's shelf), brought home by a trip: earned (`farm_trip`) and unlocked in Build without reloading |
| `steps100` | The testers' panel (stage M): before update 53 no Testing place; for test1 right after the Crop book (its picture and word); set your level (its XP); give yourself farm gold, potato seeds (from the list) and, with the paddock, the bench; send the merchant away and bring it back; move time on until every crop is ripe; grow every plant now (a new potato ripe, the merchant's time left as it was; again: "Every plant is ready already."); the Sunrise coins place saying a tester's farm can't exchange; a player not a tester, the server refusing |
| `steps99` | The paddock's decorations (stage 5b2): before update 52 nothing new; the Merchant tab's decoration (its picture, 60 acorns and 12 eggs, Buy waiting for acorns, then for eggs: "You have 5 eggs."), the next visit's, the turn's words; the server refusing it without its eggs (nothing taken, giant eggs never); bought, asked first; the Ranch view's picture and "Decorations: …"; 3D: merged with the room into one shape, the bench kept out of; all six with the full room, six kinds and ten bubbles within the ranch's 14 draw calls; all had said; a friend's scarecrow |
| `steps98` | Long grass, giant goods, acorns and the travelling merchant (stage 5b1): before update 51 nothing new (no long grass, no Merchant tab, no acorns); long grass's seeds bought, planted, fast fertiliser refused on it, cut (84 in the warehouse, the trough card counting it), both grasses on the warehouse's line, never in Sell all, fed together; a giant (the roll fixed): the collect's words with its acorns and the odds, the top bar's acorns, giant eggs in the warehouse (a gold ring, 2 × the price) and sold, the Crop book's first giant egg, "How luck works"; each kind's sure giant in the Ranch view; the Merchant tab away (what it brings next) and here (its rare seed for 90 acorns, Buy waiting for acorns, asked first, one held at a time), the Ranch view's line; 3D: a tap's giant and its gold burst (still with calm motion); stage 6t: the merchant's travel berry seed (one waiting, bought asked first, then "You've had this visit's seed") |
| `steps93` | The big bed and giant crops (stage 4e): before update 46 nothing new; the Big bed offer (locked below 30, room beside the field, asked first), bought: beside the field in 3D, saved, the farm's (Build), nobody stands on it; Field / Big bed; giant seeds (one held), only on the big bed's picker (never the field's or the hotbar); planted, growing in 3D, its words; Harvest all: its base fruit, the card, the pile in 3D, See it; the Crop book's Giants row and keepsake; level 30's card; a tap on a ripe giant in 3D harvests it |
| `steps92` | Precious crops (stage 4d): before update 45 nothing new; the Shop's Precious part (locked below its level, its price in golden beans, asked first honestly), bought; the warehouse's words; the seed picker (after the ordinary seeds), planted, its mark and words; digging it asks first naming the bean; level 40's card; a friend's pick and trick refused, their help welcome; the keepsake, the Precious row, collection 9; drawn in 3D; the hotbar (last, the star) |
| `steps89` | Rare seeds, golden crops, the crop book (stage 4c): before update 44 no Crop book; the rare seed gift with its odds, opened; rare seeds after the others in the picker; a rare crop's shimmer and words; golden rolled when planted, shown once ripe (window and 3D); its harvest's gold card, the beans and what they're for; a completed collection said; digging a rare crop asks first; the Crop book's tiles, a crop's page (only its luck), "How luck works" with the promise, a collection claimed once; stage 6b2: the Travel crops row (eight, "From trips") and the twelfth collection, Travellers' garden; before update 66 neither |
| (stage 5d) | Grade 4's crops: `steps83`'s field of the 24 costliest kinds (all 8 of grade 4: within its 35 more draw calls), `steps88` (level 40: rice among the next 4 locked; level 41: the level up names rice, the Shop sells it), `steps89` (the Crop book's count from the rows; Warm fields and Market stall; before update 62 neither, nor grade 4's crops) |
| `steps108` | Pet trips and the album (stage 6a1), on a phone's size, from the Dashboard's farm window: before update 63 no Trips; no pet: said, where Your look is; the three lengths as boxes; the bag filled for you (plain crops and goods only), − and +, Go waiting when it's short; Go asked first, saying what's used up; sent, its words with their day; a postcard come while it's away (its card); home: the card; the album (found ones their picture with your pet and words, the rest "Not found yet"; a place above your level one line, "opens at level …"); every button 44 px inside the window. `steps67` too: your pet away, none follows you, Together sends none, Your look keeps it, home at its back time; stage 6b1: the shelf (each open place's four souvenirs, none found yet, said kindly), every postcard found: the trip goes to Pebble Bay and rolls its first souvenir (hidden), home: "It brought a jar of sea glass and a postcard." with its picture, the shelf's found tile (picture, name, line, read out), a phone's width, before update 65 no shelf; stage 6b2: nothing new due, the trip's finds seed packets (the place you've had fewest of first), the card "It brought a packet of cloudberry seeds and a packet of sea kale seeds.", held as seeds; before update 66 spares instead; stage 6t (update 68): no bag, each length its travel berries, the berries held and the rare seed's chance, short (Go waits, said kindly, where berries come from), Go asked ("It takes 10 travel berries"), nothing by mail, home: its gold and a rare seed with its picture; the parts above run as a server before 68 (`FB.farmTripFoodOff`) |
| `steps109` | Your farm drawn on your home island even when the island's first read of it fails (the product owner: "my farm and garden all empty" till the Garden button): the read tried again by itself within the same visit; the field and its plots drawn with no window opened |
| `steps110` | Swapping spare postcards (stage 6c1), on a phone's size: before update 67 no Swaps tab; a real friend with her spares ("new for you"), yours marked ("Mia has this one already", "new for Mia"); one of each chosen (pressed, focus kept), Offer asked first; your offer waiting (Take back); her yes read ("Mia swapped"), the album's peek at a place above your level, "from Mia" with her pet's picture; an offer to you: the Trips place's dot, opening at Swaps, View (both cards), Swap; a No; "kept their cards"; Take back; offers from her turned off (asked first: Turn on on her row) and on again; every button 44 px |
| `steps111` | Trips together (stage 6c2), on a phone's size: before update 71 nothing new; a friend's pet invites yours (Join asked first, "Not this time" hides it); away together, home with both pets' finds |
| `steps112` | Achievements (stage 7a), on a phone's size: before update 73 the Tasks place as it was; after it, Today and Achievements with their counts; stars, trophies, a Claim named for its row; every button 44 px |
| `steps113` | Decorating your field (stage 7b1/7b2), on a phone's size: before update 74 no Field tab; a card a spot, Try it (never bought), Buy (asked first), the spot's styles; a friend sees it |
| `steps114` | Events, Lunar New Year's free side (stage 7c1), on a phone's size: before update 76 no Event place; coming, under level 5, on (its seeds, red lanterns, steps, the stall), the end's change into farm gold; the testers' start, end and reset (on a fixed date) |
| `steps115` | Lunar New Year's premium side (stage 7c2a), on a phone's size: before update 78 nothing of it; not ready till every row's there; bought with earned gems (asked first); each step's premium reward claimed on its own; the coat on a sheep |
| `steps116` | The premium side's paddock lanterns (stage 7c2b), on a phone's size: with update 79 players can buy it; step 8 waits for the paddock ("Ready once you have the paddock": no Claim, no dot); claimed into the paddock; never the merchant's |
| `steps117` | The Admin panel's Start over (update 82), on a phone's size: asked first ("Keep my farm" keeps everything); then a new farm at level 1 with only a new farm's gold and seeds, the farm-earned things gone; another player untouched; not for players who aren't testers |
| `steps118` | The year's animal (stage 7f, update 83), on a phone's size: before 83 the first banner, no line; coming, "The year of the monkey starts on 26 January."; on, the monkey's banner and line; step 10 with the monkey lantern; 2027's goat lantern bought at the stall (asked first); step 10 claimed with the border had; a banner that won't load: the first one; a tester picks 2030 (the dog) |
| `steps119` | Events of more than one kind (stage 7g1, update 85), on a phone's size, with a pretend second kind on now (moon lanterns, 100 gems): its own token's words and price; Lunar New Year's step still to claim as its own line (Claim, the dot); a harvest's moon lanterns in the ledger; two kinds ended at once, each said |
| `steps120` | Mid-Autumn's free side (stage 7g2, update 86), on a phone's size: before 86 nothing; on, its jade banner and line, moon lanterns, pomelos and osmanthus, step 10's border and rabbit lantern; a pomelo harvest; the moon lantern post (asked first); step 10 claimed (the border in the Field tab); 2028: 2027's jade rabbit lantern at the stall, never 2028's |
| `steps121` | Mid-Autumn's premium side (stage 7g3, update 87), on a phone's size: before 87 none; its line and each step's reward in words; bought (asked first); Claim all, the paper moons waiting for the paddock; the moonlit pomelo's seeds |
| `steps88` | The farm's soil, luck and fast fertiliser (stage 4a): before update 42 nothing new; the Shop's Better soil (before level 20 it says when; at level 20 the next plot, why that one, how far along, what it gives; asked first; then the plot's soil on the field, in its name, and in 3D; the order); a lucky harvest (the dice fixed): one card with its odds, the live region, the picture rising; the Plump fruit in the warehouse (stars, ×2 price), sold; an unknown item skipped; fast fertiliser (Buy 1, Buy 5 asked; its own tool, asked first with the new ripe time and the bags left; a drag never uses it; 3 a day); calm motion still shows the rising picture |
| `steps87` | The Dashboard's Farm card (stage 3c): after My World's card, no number or badge; it opens the farm window without World (no game started, no Three.js or 3D loaded); before update 38 said kindly; a double tap opens one window; planting, a panel, the exchange, a friend's farm, Report there; closing it puts focus back on the card |
| `steps85` | The farm on a phone held sideways (844 × 390): before update 38 it says so kindly; then it fits (buttons 44 px, nothing wider than the screen, every panel); the slanted field on the left at the screen's height, the rest beside it, the field and its line on the screen without scrolling (the seed picker open too), every plot's soil pressing it; every Shop tab (stage 5a1: Ranch too) and the Ranch view fitting; with Sunrise's coins failing, the exchange says so and takes nothing |
| `steps73` | Sunrise World: the big Model Maker (the layout; primitives and smart parts with pictures; material, texture, roughness, colour; a part's name; drag the move handles and Undo; turn; lock and hide in the layers; model info; the café chair template; Publish to My World and place it), then placing it like the pictures (arrows slide it one way only, the ring turns it, Undo; the catalogue on the left and tools along the top on a computer) |
| `world-art.html` (by hand) | Sunrise World phase 0: the art direction test scene (official KayKit models, nature made in code, the Sunrise look). Not in `run.ps1`: open it through a local web server (`python -m http.server`) at `/tests/pages/world-art.html` (`?q=low` for Low); the box at the top shows draw calls, triangles and frames per second. Use it to check speed on a real phone |
| `steps57` | Maker M5: the new blocks on the shelf, move towards's things, the boxes (points, lives, food), 16 sounds, Make a box (and not “points”), playing: send message → when I receive, every … seconds → copies that go to random places, chasing, next costume, a random number; What happened (×1, never and grey, ×N, Hide); the Virtual pet (boxes, costumes, getting hungry, Feed → a message → “Yum!”); lesson 7's first step |
| `two58` (two windows) | Maker M6: Build it together (the invite, the 🧩 chat message), the game invite in Alex's notifications, Accept opens Maker, taking turns (Alex watches and can't change it; Sam's change arrives; Alex's copy doesn't save), Sam closes it → Alex's turn, a clash → Keep mine, With Sam and Leave this game, games on Sam's profile (tap to play) |
| `two56` (two windows) | Maker M4: Share (remix on, rude words starred out), a non-friend can't see it, a friend sees it in Friends' games and plays it (by Sam, Recently played), ❤, comments (filtered), Remix (Alex's own copy, “Remixed from … by Sam”), Sam's Shared · ❤ 1 · 1 comment, Update the shared version, Send it to a chat (the Play button opens it), untick remixing (no Remix in ⋮), Stop sharing |
| `steps55` | Maker M3: the Story (3 scenes, the buttons, both endings, its own background, Start again, Play from this scene), + Scene, Words (big, green) and a button, ⋮ → Change the button (a new picture and name, the same blocks), open scene's choices, copying a scene (new things), deleting one and Undo, saving and reopening scenes and words; the Quiz (the questions, right answers, “  Blue ” = blue, a wrong one, 2 out of 3 = no win); the Card (a tall stage, words that hide then show), making it wide and Undo; lesson 6's first steps |
| `steps54` | Maker M2: Learn to build on the Maker page, Create a game's 5 starting points, the Jump game (its things and behaviours; playing: landing, one jump, no jump in the air), Ready-made (the menu, Goal's blocks, Undo), Change its picture (keeps its blocks), lesson 1 from start to Finished! (each step ticking itself), the tick on its card, lesson 2's first step and ✕; the Maze (walls stop Sunny), the Clicker (taps → points) and Collect the stars (the ghost moves) |
| `steps53` | Maker's engine: the thing switches (Solid, Falls down, Undo), ▶ Play over the editor, the player locked away (sandbox, Sunrise can't reach into it), falling onto solid ground, “when the game starts → say”, a key press moving once, jump only when touching the ground, holding a key to walk into a star (points, the star removed, You win!), Start again, Pause and carry on, Stop, repeat forever not freezing anything, Escape |
| `steps52` | Maker: the card in Games, Create a game (saved as a game), adding things (Sunrise's things, a shape), moving one on the stage and Undo, blocks (tap to add, If with a check, Jump inside; typing in a box and its limits; dragging to snap under, into If, a new stack, moving a block with the ones under it, dragging to the shelf to delete, Undo; nothing under an end block), saving, renaming, opening again, games not in your drawings, deleting a thing and a game |
| `two51` (two windows) | The Dashboard, seasonal themes (each one's colours, logo, falling things and frame; the old frame back when it's off; Match the time of year's dates), stories (post, see, react, who saw it, delete), My QR code and opening a friend's link, pinning and archiving chats, @mentions (picking, highlighting, a muted group), Forward, Send later, your status (Do not disturb), voice effects, Watch me draw (watching, a reaction, stopping), the Share speed paint button |
| `two50` (two windows) | Doodle messages, stickers (make one from a drawing, send it, save one from a chat, put it in a drawing, delete it), Read aloud on a message, Spot the Difference (the artist, the changes found, tapping them, the winner, the next artist) |
| `two48` (two windows) | People you might know, drawing requests (ask, draw it, send, keep it), comics with friends (start, take turns, the panel before yours, finished, delete) |

**Shared files: which tests?** Some files are used by every screen. If you change one of these, run the tests listed, not everything:

| You changed | Run |
|---|---|
| `css/responsive.css`, `css/nav.css`, `css/screens.css` | `steps28`, plus the tests for the screen you changed |
| `css/editor.css`, `js/editor/canvas.js` | `steps28`, `steps`, `steps4`, `steps7`, `steps26`, `steps33`, `two` |
| `css/dialogs.css`, `js/ask.js` | `steps38`, `steps23`, `steps35`, `steps28` |
| `js/tips.js` | `steps40`, plus a test for any screen with things you hold down (`steps37` Stick Brawl, `two` chat messages) |
| `css/base.css`, `css/studio-theme.css`, `css/dark.css` | `steps28`, `steps35`, and a look in the browser in light and dark mode |
| `hello.html` (a screen's buttons) | The tests for that screen |
| `js/online/server.js`, `js/online/files.js` | `steps5`, `steps21`, `two` |
| `js/online/screens.js`, `js/online/accounts.js` | `steps`, `steps26`, `steps28`, `steps42` |
| `js/online/feed.js`, `js/online/fun.js` | `two44`, `steps18`, `two46` |
| `js/online/chatextras.js` | `two45`, `two`, `two31` |
| `js/tour.js` (the tutorial) | `steps26`, `steps33`, `steps35` |
| `js/online/comics.js`, `js/online/requests.js`, `js/online/padwindow.js`, `js/online/suggest.js` | `two48` |
| `js/online/family.js`, `js/online/profilemore.js` | `two49`, `two41`, `steps35` |
| `js/online/stickers.js`, `js/online/spotdiff.js`, `js/readaloud.js` | `two50`, `steps49` |
| World: anything in `js/world/` | First `npm run check` (seconds: types, layers, the core, the screen's buttons and menu, the land's numbers). Then only the World part's tests below. All the World tests only when a change reaches every part of World (the core's lifecycle, `compat.js`, `world.js`'s opening and closing), at the end of a stage |
| World's core (`core/`, `main.js`), opening and closing (`world.js` openWorld, worldShow, worldStop) | `steps59` (opening), `steps60` (you, coming back), `steps61` (saving), `two66` (visiting) |
| World's screen: buttons and ⋮ (`core/ui.js`, worldScreenSlots) | `npm run check` (world-screen), then `steps59` |
| Saving (`core/save.js`; the screen's part in `world.js`) | `steps61`, `steps74` (only your pieces saved) |
| The land (`land/terrain.js`, `land/ground.js`, `util/random.js`) | `npm run check` (world-land); then the map you changed: `steps74` (My Land, the big world), `steps76` (Nature preview) |
| The island maker and the previews (`land/island.js`, `features/previews/`) | `npm run check` (world-land), `steps77` |
| The Explore world (`land/explore.js`) | `npm run check` (world-land), `steps78` |
| Drawing (`view.js`, `engine3d.js`, `paint.js`, `kits.js`, `nature.js`, `cottage.js`, `waterfx.js`, `actors.js`, `assets.js`, `render/`) | `steps59`, `steps67` (the phone budget), and `steps76` for the nature look |
| You (`avatar.js`, `vrm.js`, `walk.js`, `features/look/`) | `steps60`, `steps71`; shop things: `steps62` |
| Walking and collision (`physics/`, `walk.js`, any model's shape, `assets/world/collide.json`; docs/COLLISION.md) | `npm run check` (the rules, Lily Falls, the collision file, every map round its start), `npm run walk:all` (every map whole), then `steps60`, `steps79`, `steps80` |
| The core's own ⋮ items (`core/choices.js`: camera, quality, how far you see, speed, credits) | `npm run check` (world-screen), `steps59`, `steps74` (how far you see) |
| Build (`features/build/`: Build, the tray, the garden, the hotbar) | `steps61`; `steps76` for the example garden |
| Coins and the shop (`features/coins/`) | `steps62`; the quest list and the hotbar: `steps69` |
| Your things, rules and adventures (`features/things/`, `features/adventures/`, `linked.js`; Model Maker: `features/model-maker/`) | `steps63`; rules and adventures: `steps65` (and the Maker tests: the arcade, and World's blocks in Maker's editor) |
| The farm (`features/garden/`; update 38) | `npm run check` (`tools/farm-economy.mjs --check`: the numbers; `tests/node/garden.mjs`: the sums, the model's rows in update 38 and the pretend server, each animal's model (one mesh, its material, at most 1,200 triangles, its legs marked: the farm rework's stage 4a), the bubbles' sheet within 40 KB (stage 4c), setup.sql, the sprite sheet), `tests/sql/garden.mjs` after changing updates 38 to 89 (it runs them in Postgres, as `authenticated`: `npm i --no-save @electric-sql/pglite@0.2` first; one connection, so two people "at once" run one after the other), and again with `FARM_SQL_ALL_FIRST=1` (39 and 40 straight after 38: every check against 40's versions of the functions), `steps83`, `steps84`, `steps85`, `steps86` (friends), `steps87` (the Dashboard's Farm card), `steps88` (soil, luck, fast fertiliser; a plant that crops again; level 11's corn), `steps89` (rare seeds, golden crops, the Crop book, collections), `steps90` and `steps91` (planting from the hotbar), `steps92` (precious crops), `steps93` (the big bed and giant crops), `steps94` (no daily limits: tricks bought and used from the bag), `steps95` (special plants and the plant of the day), `steps96` (the ranch; stage F2: Buy asked first and only with room, Let go), `steps97` (the ranch's four more kinds and room), `steps98` (long grass, giant goods, acorns, the merchant), `steps99` (the paddock's decorations), `steps100` (the testers' panel), `steps101` (things earned by play: Build's locks and the merchant's wares; with steps61, 62 and 69, the core's `owned`), `steps102` (the rare looks), `steps103` (friends on the ranch: brushing and feeding), `steps104` (weeds and bugs that reward both; stage F2: a bug eats, whoever pulls it first), `steps105` (the Admin panel and big messages: with `steps`, `steps26`, `steps49` and `two17`, what it can touch), `steps106` (picking every plant, guard berries), `steps107` (mosquitoes that reward both), `steps108` (pet trips and the album; with `steps67`, the pet away in World), `steps109` (the farm drawn on arriving, a failed read tried again), `steps110` (swapping spare postcards), `steps111` (trips together: invites, Not this time, Join, the together postcard), `steps112` (achievements: the Tasks place's Today and Achievements tabs, a claim, the bronze trophy), `steps113` (the field's decorations: the Shop's Field tab, Try it, Buy, the spot's choice, the pieces over the field), `steps114` to `steps117` (events: Lunar New Year, its premium side, the paddock's lanterns, Start over), `steps118` (the year's animal), `steps119` (a second kind of event), `steps120` and `steps121` (Mid-Autumn and its premium side); the coins window: `steps62`; Build: `steps61`; the props hotbar: `steps69` |
| Model Maker (`features/model-maker/`, its `modelmaker.js`; Edit Mode: `mesh.js`, `shapes-to-mesh.js`, `edit-mode.js`) | `npm run check` (its `tests/node/model-mesh.mjs`: the mesh, every shape as a mesh, the saved form, `cleanModel`), `steps64`, `steps73`, `steps81`, `steps82`, `steps122` |
| Home and rooms (`home.js`, `features/home/`) | `steps68`, `steps70` |
| Island look, pets, vehicles, photo (`features/island-look/`, `features/pets/`, `people/pet-model.js`, `features/vehicles/`; photo: `features/photo/`, `steps71`) | `steps67` |
| The maps and going somewhere (`core/maps.js`, `maps/`, `land/starter.js`) | `npm run check` (the map checks), then the map you changed: `steps74` (My Land, the big world), `steps68` (home), `steps76`, `steps77`, `steps78` (the previews), `two66` (visiting) |
| Photo, gestures, the avatar screen | `steps71`; gestures others see: `two66` |
| Animals (`animals.js`) | `steps72` |
| Together (`features/together/`) | `two66` (visits, builders), `two75` (the big world) |
| The Map (`features/map/`) | `steps74`; the mini-map: `steps61`, `steps67` |
| `assets/world/` (and `tools/blender/` after a rebuild) | `steps59`, and the test for the part that shows the model |
| `js/maker/blocks.js`, `js/maker/maker.js`, `js/maker/engine.js`, `js/maker/starters.js`, `js/online/padwindow.js` (raw) | `steps52`, `steps53`, `steps54`, `steps55`, `steps57`, `two56`, `two58`, `two48` |
| `js/online/stories.js`, `js/online/qradd.js`, `js/online/voicefx.js`, `js/online/chatplaces.js`, `js/online/presence.js`, `js/online/watch.js`, `js/online/speedpaint.js` | `two51`, `two`, `two45` |
| `js/editor/learn.js`, `js/online/seasons.js`, `js/online/breaks.js`, `js/online/artbook.js`, `js/online/unlocks.js` | `steps49`, `steps43`, `steps18` |
| `js/online/contests.js`, `js/online/recap.js` | `two46`, `steps18` |
| `js/online/moderator.js`, `js/online/safety.js` | `steps32` |
| `js/online/battle.js`, `js/online/invites.js` | `two47`, `two34` |
| `js/editor/colouring.js`, `js/editor/templates.js` | `steps43`, `steps7` |
| `js/settings.js`, `sw.js` (quiet hours) | `steps43`, `steps35`, `two11` |
| `js/tour.js` | `steps26`, `steps33` |
| `sw.js`, `js/theme.js` (offline, updates, dark mode, installing) | `node tests/sw-test.mjs`, `two11`, `steps26`, and in the browser: the offline helper's saved files |
| `js/online/chat.js`, `js/online/msgalert.js` | `two`, `steps28`, `two34`, `two39`, `two41` |
| `js/online/profile.js`, `js/online/notices.js` | `two39`, `two41`, `two34`, `two` |
| `js/online/games.js` (every game's screen) | `steps19`, `steps37`, `two20`, `two25`, `two39`, `two41` |

## Checking the code (type checking, World's layers, core, screen and land)

`npm run check` does these quick checks, with no browser (about a minute in all; the walking ones about 45 s, side by
side with the rest). It
should say nothing wrong. Run it after changing anything in `js/world/`.

1. **Type checking**: TypeScript reads all of World (`js/world/**/*.js`,
   the old screen files too) and says where
   something can't be right, e.g. a number used as words, a name spelt
   wrong, or a Three.js part used the wrong way. It changes nothing and
   builds nothing: Sunrise stays plain JavaScript. The settings are in
   `tsconfig.json`; what the app's own scripts give World (like
   `iconElement`) is described in `js/types/globals.d.ts`; the `*.d.ts`
   files next to `js/vendor/three/` point at Three.js's own descriptions.
2. **World's layers** (`tools/check-world-layers.mjs`): every import in
   `js/world/` goes downward (docs/WORLD-ARCHITECTURE.md → The layers): no
   feature imports another, the core imports no feature or map, `land/`
   draws nothing; the old screen files (world.js, world-*.js) load only
   modules that are there (their `worldModule("…")`). It checks itself first
   (imports that must fail do).
3. **World's core** (`tests/node/world-core.mjs`): Node checks of the core's
   plain logic: events, this device's choices, coins and what you own, the
   screen's slots, the lifecycle (the order features open and close, their
   listeners taken away), saving (saved, a clash, not reachable, refused, the
   preview).
4. **World's screen** (`tests/node/world-screen.mjs`): the side and play
   buttons and the ⋮ menu in 12 situations (your island, visiting, home,
   the big world, the previews…) are the same as kept in
   `tests/node/world-screen.json`. A change on purpose: run it with
   `--update` and say so in the work's log.
5. **World's land** (`tests/node/world-land.mjs`): every land maker (20
   islands, My Land, the big world, the previews) and the seeded random
   give exactly the same numbers as before. A change here changes
   everyone's island: only with the product owner's yes.
6. **World's import map** (`tests/node/world-importmap.mjs`): every World
   module has its line in hello.html's import map, with its version, and
   every line points at a file that's there.
7. **World's screen** (`tests/node/world-screen-logic.mjs`): core/screen.js
   with a stand-in page: where you were, taking the newest after a save
   clash (and its fallbacks, and a visitor's word filter), stopping with
   features left out, a device without 3D.
8. **The development link** (`tests/node/world-link.mjs`): the address's reader (below).
9. **Walking's rules** (`tests/node/world-rules.mjs`, under a second): the game's mover
   (`js/world/physics/move.js`) on a made-up map, one rule each: a step just under and just over the
   limit, slopes either side of the limit, a ramp and a face of rock, shallow and deep water, a dock, a
   thin wall, gaps narrower and wider than you, dropped inside rock or a shape, off a ledge, the same at
   any frame rate.
10. **Models' collision** (`node tools/collide.mjs --check`): `assets/world/collide.json` (each registry
    model's size, slices, foot grid (where it's solid at your height) and walked-on surface) and
    `js/world/physics/trunks.js` (each tree's real trunk, each rock's foot) match the models and the code
    that makes them. After adding or changing a model: `node tools/collide.mjs` writes both again.
11. **Walking round Lily Falls** (`tests/node/world-walk.mjs`): Lantern Cove built in Node without
    graphics (`tests/node/lib/world.mjs`, the game's own `physics/` code), its 404 walks round the falls
    and cliff ending exactly where the browser's did (`tests/node/fixtures/lily-falls-baseline.json`),
    the ground, water and rock the same at 2,709 points, the same at 20, 30, 60 and 144 frames a second,
    and never inside something, on air, in water too deep or stuck. Walking changed on purpose: record
    the browser's again (below) and say so in the commit.
12. **Every map round its start** (`node tools/walkall.mjs --quick`, the `walkmaps` check): a 30 m square round each of
    the 16 maps' starts walked (no traps, no wrong edges), each square's ground walked and collision shapes within 5 %
    of `tests/node/fixtures/walkmaps-quick.json` (collision vanishing would let you walk everywhere and find no trap);
    about 25 s. A change meant to move them: `node tools/walkall.mjs --quick --record`, and say so in the commit.

**Checking every model's collision** (docs/COLLISION.md, 5 seconds): `node tools/collide.mjs --report` lists every
model whose collision misses part of its body or stands where it isn't, worst first, and whether it's built into the
model. Run it after making or changing any model. In the game: Build mode, select a thing: its collision is drawn
(pink: stops you; blue: the camera's).

**Checking a whole map's collision** (docs/COLLISION.md; seconds, no browser, no screenshots, never spot by spot):
`npm run walkmap -- MAP` makes the map's walk map in Node (every 25 cm square you can stand on, where you can walk
from each, on all the computer's cores), then lists **traps** (you can get there but never walk back), **islands**
(you can't get there from the start) and **edges** where walking goes wrong (the mover walks only from the edge of the
ground, at what stops you, and back), each with its place and the models there, grouped. Lantern Cove: about 30 s.
The Explore world (4 × 3 km) a region at a time: `npm run walkmap -- explore:town` (about a minute each; the region
names are listed if you leave it out), as big worlds are checked in tiles.
Fix by model (its shape) or by rule (`physics/`), then run it again. Run it after changing a model's shape, the mover
or a map's layout.

**Every map at once** (Dev tools stage 3): `npm run walk:all` walks every map whole, one after another: Lantern Cove, a
new island, the Nature preview and each of the Explore world's 13 regions (about 3½ minutes; one line each, and the whole
list for any that isn't clean). **Run it after any change to a model's shape or collision, `physics/`, `walk.js` or a
map's layout**, and before pushing such a change. `npm run check` runs its quick form on every change (`node
tools/walkall.mjs --quick`: a 30 m square round each map's start or region's middle, about 30 s, each square with real
ground to walk), so a map broken near where people start shows at once; the full run goes everywhere else.

**Walking a box of a map in Node** (a closer look at one place the walk map found): `npm run walk -- MAP x0,z0,x1,z1 [step]`
walks from every start `step` metres apart (2.5 if left out) in the box (the scene's metres, as the link's
`at=`), in 8 directions for 3 s, and lists every walk that ends inside something, on air, in water too deep
or stuck, with where it started and ended. Maps: `lantern`, `island:SEED`, `nature`, `explore`. Example:
`npm run walk -- lantern 27,-54,58,-33`. Run it after changing collision, a walked-on model or the mover,
on the part of the map you changed. Things Node can't build the shape of yet (Model Maker's models) are listed at
the end: walking there isn't checked. (A link with a seed, `?world=islandPreview&seed=…`, keeps that seed as this
device's island to try, as the menu does.)

**The game walks the same** (`steps80`): the game itself walks the same grid round Lily Falls and must end
every walk, and give the ground, water and rock at every point, as the saved file. Walking changed on purpose:
`tests\run.ps1 -names steps80 -parallel 1 -record` saves the game's walks to
`tests/node/fixtures/lily-falls-baseline.json`; then `npm run check` (Node must give the same) and say so in the commit.

The first time on a computer: `npm install` (it gets TypeScript and the
Three.js descriptions into `node_modules/`, which isn't saved in git). None
of these go on the website (`tools/build-site.sh` leaves them out).

**World's test names.** The World tests read World by its old names, kept
for them (and only them): World's state (`worldNow`, `worldShown`, `worldWalk`,
`worldMode`, `worldBuilder`, `worldCoins`) and a feature's (`worldPet`,
`worldApplyLook`, `worldLookTimer`, `worldAdventure`, `worldTogether`,
`worldPeopleNow`) through `js/world/core/compat.js`; and functions (`worldShow`,
`worldSaveNow`, `worldSaveSoon`, `worldQuality`, `worldPickDistance`,
`worldShowTray`, `worldEnterBuild`, `worldLoadCoins`, `worldClaim`,
`worldGoInside`, `worldAddRoom`, `worldComfort`, `worldSendWhereIAm`,
`worldEveryoneHere`, `worldEveryoneMoved`, `worldPickNear`, `worldGesture`,
`worldMap`…) as one-line stand-ins in `js/world/world-names.js`. **A new test
uses the game instead**: `worldGame.map`, `worldGame.session`,
`worldGame.feature("pets").pet`, `worldGame.screen`, `worldGame.save`…; no
new old name is added.

## Opening a World map straight away (development link)

On your own computer only (localhost; the live site and other computers ignore it), after logging in:
`hello.html?world=MAP&at=X,Z` opens World on that map, standing at X,Z (the scene's metres, as `worldWalk.spot()` gives;
on top of a cliff, not under it; inside something: the nearest free spot). Also `&face=` (radians, -7 to 7) and, for the
island preview only, `&template=lantern` or `meadow` and `&seed=N`. Maps: `myLand`, `islandPreview`, `explorePreview`,
`naturePreview`, `bigWorld`. Example: `http://localhost:8080/hello.html?world=islandPreview&template=lantern&at=42,-47`.
A refresh opens it again while you're there; leaving the map or World drops it. Checked by `tests/node/world-link.mjs`
(in `npm run check`) and `steps79`.

## How to run them

The tests run Sunrise in a hidden Microsoft Edge window, against a pretend server (`tests/pages/fake.js` and `fake2.js`), so they never touch the real Supabase server or anyone's account. Everything is in the project's `tests` folder:

- `tests/run.ps1`: runs the tests.
- `tests/server.py`: its small web server (it needs Python, like the local preview server).
- `tests/pages/`: the tests themselves (`steps….js` for one window; `two….html` plus their `steps….js` for two windows).
- `tests/screenshots.ps1`: not a test. It makes the two install screenshots in `icons` (`screenshot-wide.png`, `screenshot-narrow.png`) with the pretend user; run it after a big change to how Sunrise looks.

Run them from the project folder:

```powershell
tests\run.ps1 -names steps28,steps38
```

```powershell
tests\run.ps1 -list
```

- Each test stops as soon as it's finished.
- Up to 8 tests run at the same time (`-parallel 4` for fewer, if the computer is busy).
- Leave out `-names` for the full suite (ask first).
- It prints one line per test (how many checks passed and failed, and how long it took), every failed check, what a test measured (its `info` lines), and how many tests passed.
- Each run copies Sunrise's `css`, `js` and `icons` into `tests/pages` first, so it always tests the project as it is now. Those copies (and the `q_….html` pages it makes) aren't saved in git (`.gitignore`).

**Reading the results:**

- `ok=43 fail=0 finished=True` is a pass.
- `FAIL …` lines say which check failed, in words.
- `ERROR …` means the test itself crashed (often a button it looks for isn't there any more).
- `finished=False` means the test ran out of time before it said it was done.
- `info …` lines say what a test measured (stage 5a2: the ranch's draw calls, for example): not a failure.

## Testing efficiently

- **Run tests in the background** and keep working, but look at them at least every 10 minutes (CLAUDE.md: a test far
  past its usual time is stuck: stop it and find out why).
- **Name several tests in one go** (`-names steps28,steps35,steps38`): they run at the same time, so three take about as long as one.
- **After fixing a failure, re-run only that test**, not the group it came from.
- **Each run copies Sunrise's files when it starts.** Don't change the project's files while a run is going, or start a second run at the same time; wait for it to finish.
- **Don't run the full suite to find out what to test.** Use the map; the full suite is the final check at the end of a big feature.
- **Check in the browser first, test second.** A quick look at phone, tablet and computer sizes finds layout problems faster than a test run.
- **Keep test log lines short.** A test's log is on the page it's testing; very long lines make the page wider and can fail "nothing sticks out sideways" checks.
- **Name tests the way `-list` shows them.** The two-window tests are run by their page (`two`, `two8`…), not their script (`steps2`, `steps8`…).

**What makes the runner fast** (so nobody undoes it by accident):

- **Each test ends as soon as it's finished.** `server.py` holds the page open only until the test says it's done (the old runner always waited 45 to 100 seconds); those times are now just limits.
- **Edge starts quickly.** A brand-new Edge profile spends about 7 seconds setting itself up. The runner sets one up once per run and gives each test a copy (still clean: it has never opened Sunrise), and turns off Edge's background jobs. A test's browser starts in about 2 seconds.
- **No downloads.** Sunrise's server library (`supabase.js`) is downloaded once into `tests/.cache`, and the test pages leave out the Google fonts (the tests only check font names).
- **Light threads.** On PowerShell 7 each test runs as a thread, not a whole new PowerShell.
- **Up to 8 at once.** More than that and the tests slow each other down (and timing checks can fail).

**Waiting inside a test:** a fixed `await wait(500)` before a check that something *happens* can become `await waitFor(() => …, 2000)` (it stops as soon as the thing is true), as `steps11`, `steps15` and `steps26` do. But:

- **Keep fixed waits before checks that something does *not* happen** ("no note", "stays closed"): with `waitFor` they'd pass straight away without testing anything.
- **Keep the fixed waits in the live two-window tests** (`two`, `two8`: chat and drawing together). Their waits also give the other window time to catch up for the next steps; shortening them made 6 checks fail and saved almost nothing.
- Measure first: a test's own waiting is usually only a few seconds; the runner's start-up was most of the time.

## Test reviews

(Rule 6 above: one line each: the date, what was found, what changed, how
much faster.)

- 17 December 2026 (after the World redesign's stage 1, the product
  owner's request). Found: (1) **`-parallel 1` wasn't one at a time**: the
  runner only counted tests already running, so the next one started while
  the last was still starting; World tests overlapped, slowed each other
  (frames of 7 to 9 s) and failed on timing. Fixed in `run.ps1`: World tests
  now take about half the time (steps68 53 → 28 s, steps72 41 → 30 s,
  two75 95 → 34 s) and stopped failing on timing. (2) **The World map named
  all 20 World tests for any change**: now one line per World part, usually
  1 to 3 tests, with `npm run check` first. (3) Copying the files takes
  1.4 s a run: not worth changing. (5) The runner ran at most 5 tests at once whatever `-parallel` said (Start-ThreadJob's own limit): it now follows `-parallel`. (4) two75 and steps68 had been failing
  since the maps got smaller: fixed (they find today's places).

## Is it my change?

When a test fails and it doesn't look related to what you changed, check whether it failed before your change:

```powershell
git archive HEAD | tar -x -C <an empty folder>
```

Then copy `tests` into that folder and run `tests\run.ps1 -names …` there. If it fails there too, it isn't your change: write it down in [Known failures](#known-failures) and carry on.

## When the design changes on purpose

A test that checks the old design fails when the design changes on purpose (for example, tests that opened the Apps page after the menu replaced it). That's expected: **update the test to check the new design**, re-run just that test, and say in your summary which tests you changed and why. Never delete a check just to make a test pass.

## Writing a new test

Copy a small test like `tests/pages/steps23.js` and change it. Each test:

- logs in a pretend user (`FB.me = addUser(...)`, then `await afterLogIn()`),
- uses `check(condition, "what should be true, in words")` for each thing,
- ends with `log("DONE")` (and `log("ERROR", …)` in its `catch`),
- is added to the `$singles` list (or `$twos` for two windows) in `tests/run.ps1`.

Add it to [the map](#which-tests-cover-what) too, so the next person knows when to run it.

## Known failures

These failed before the phone redesign too. They're not caused by recent changes:

- `steps`: "setup message when no keys" (it expects the message Sunrise shows when the server isn't set up).

World tests wait up to 90 seconds for World to open (a big world with real leafy trees on a software renderer, two tests at once), and each single test page may run up to 240 seconds (two-window pages: 120); a test that finishes ends the wait straight away.

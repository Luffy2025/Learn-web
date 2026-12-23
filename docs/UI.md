# UI.md: How Sunrise looks and works on every screen

_Last updated: 19 December 2026_

Read this before you add or change anything you can see: a screen, a
button, a window, a note. Sunrise grew one screen at a time, and each
screen ended up with its own top bar, its own screen sizes and its own
fixes. These rules keep it one app. The designs are on the "Sunrise UI
Redesign" canvas (a Claude artifact): https://claude.ai/artifact/RKmkd5BeDYSppvPJjweEkE

The short version:

1. **Three sizes, and only three:** phones (under 600px), tablets (600 to 1023px), computers (1024px and up).
2. **Use the building blocks below** (the menu, windows, notes, the tool dock). Don't make a new kind of top bar, pop-up or menu.
3. **On phones: buttons at least 44×44px, text you type at least 16px, nothing wider than the screen, clear of the notch and the home bar.**
4. **Colours come from the `--sr-…` colours**, so the main colour (Settings) and dark mode work.
5. **Icons from `js/icons.js`, never emoji.**
6. **Before you finish:** look at it at phone, tablet and computer sizes, in light and dark mode ([checklist](#before-you-finish)).

---

## The three sizes

| | Width | The menu | The drawing editor | Windows |
|---|---|---|---|---|
| **Phones** | under 600px | a bar at the bottom: Home, Chat, Games, Dashboard, Me | one-row top bar (⋯ More), tool dock at the bottom, the options in a sheet, Layers slide in from the left, chat as a sheet | sheets from the bottom (pull down to close) |
| **Tablets** | 600 to 1023px | a strip of icons on the left | one-row top bar (Insert, Tools, ⋯ More), the options bar, tools down the left, Layers slide in from the right, chat as a sheet | in the middle, never bigger than the screen |
| **Computers** | 1024px and up | a side menu with words | the top bar with every button, the options bar, tools down the left, a panel on the right with Layers and Chat tabs | in the middle: 440, 620 or 900px wide |

- In CSS: `@media (max-width: 599px)`, `(min-width: 600px) and (max-width: 1023px)`, `(min-width: 1024px)`, and `(max-width: 1023px)` for "phones and tablets". **Don't add other widths.** (There used to be 13 different ones.) The only extra one: the Home page's chat panel shows from 1280px (it needs the room).
- In JavaScript: `window.matchMedia("(max-width: 599px)").matches`, with the same numbers.
- **Phones on their side** are wide and short (about 740 to 930 wide, 360 to 430 tall), so they get the tablet layout. The one extra rule for them is a height: `(max-height: 560px)` (with the tablet widths, or `(orientation: landscape)`). Use it only to make things fit a short screen: the menu strip gets smaller and scrolls (`nav.css`), the editor's options bar is one row that slides sideways (`editor.css`), and full screen games put their tools beside the board, not under it (`games.css`). The app turns either way (`"orientation": "any"` in the manifest).
- `(pointer: coarse)` means a touch screen (any size). Use it for touch things (like the 16px text boxes), not for layout.
- Some older code still uses 700px for phones. Leave it, but don't copy it.

## Where the CSS goes

The files load in this order; a later one wins over an earlier one. Put a rule in the file it belongs to:

| File | What's in it |
|---|---|
| `base.css`, `studio-theme.css` | The colours, fonts, buttons and boxes for everything |
| `chat.css`, `chat-app.css`, `games.css`, `home.css`, `pass.css`, `stick.css`, `login.css` | One part of Sunrise each (computer size first) |
| `dark.css` | Dark mode's colours |
| `nav.css` | The menu (bottom bar, icon strip, side menu) |
| `editor.css` | The drawing editor's layout at every size |
| `screens.css` | Chat, Games and log in on phones; text boxes on touch screens |
| `responsive.css` | The safe areas (the notch and the home bar), and a few small phone rules |
| `dialogs.css` | Every window (loaded last) |

- **No new `!important`.** If something doesn't change, find the rule that wins (the browser's inspector shows it) and change that one, or use a more specific selector in the right file. `!important` piled on `!important` is how the windows ended up fighting each other.
- **No new inline styles** (`style="…"` in `hello.html`). Give the thing an `id` or a class and put the style in the right CSS file. (There are still about 300 old ones; move them when you're working on that part anyway.)
- A new CSS file goes in the list in `hello.html` in the right place, and in the file list in `PROJECT.md`.

## The building blocks

### The menu (`css/nav.css`, `showNavFor` in `accounts.js`)

- Home, Chat and Games share it. **A new page that you reach from the menu** gets it the same way: `showScreen` calls `showNavFor`, which adds `navOn` to `<body>` for those pages. Its full-screen box needs room for the menu, like `#homePage`, `#chatApp` and `#gamesApp` in `nav.css`.
- The drawing editor and the log-in page have no menu (they get the whole screen).
- Account, Log out, Share Sunrise and Install are under **Me** (the Account window), not on each page.

### Top bars

- **One row on phones.** Only what's needed there; the rest goes in a **⋯ More** menu (like the editor's `#editorMore`), or into the menu, or a sheet.
- On tablets and computers, the menu has light/dark, Notifications and Help, so a page's top bar doesn't repeat them.

### Windows (`<dialog>`, `css/dialogs.css`)

- Open with `showModal()`. Give it an `id` and **no inline width, padding or border**: `dialogs.css` does those.
- **Small (440px) is the size unless you add it to a list in `dialogs.css`:** medium (620px) for lists and options, large (900px) for windows with lots in them.
- On phones it's a sheet from the bottom, and pulling it down closes it (`js/ask.js`) like Escape. Things you drag inside a window (a slider, a canvas) don't pull it: add the class `noSheetPull` to anything else that shouldn't.
- **A long window gets a ✕ at the top:** add its `id` to the list in `js/ask.js`.
- **Closing:** the ✕, pulling down, Escape and tapping outside all send the window's `cancel` event first. Put "on close" work in a `close` (or `cancel`) listener, not only in your Close button.
- For a question, a yes/no or a message, use `askText`, `askYesNo` or `tellUser` (`js/ask.js`), never the browser's `prompt`, `confirm` or `alert`.

### Quick info (`js/tips.js`)

- Point at a button (computers) or hold it down (phones and tablets) and a small bubble says what it does. Holding doesn't press it; a quick tap works as always.
- The words come from the button's `title` (or, for a button with only an icon, its `aria-label`). **So every button that's only an icon needs a `title` that says what it does**, and a button whose words don't say it all should have one too.
- Something you hold down on purpose (a game control, a drawing) shouldn't get a bubble: add `data-no-tip` (or put it in `tipSkip` in `tips.js`).

### Notes at the top (pop-ups)

- Invites, "A new version of Sunrise is ready", safety alerts and so on are a white card at the top middle. Add a new one's `id` to the list of top cards in `base.css` (with `#updateNote`), to the dark mode list next to it, and to the safe-area list in `responsive.css`.
- **Things you can drag** (like the call window) set their own position in JavaScript. Never pin them with `!important` in CSS (it stops the dragging).

### People's names and pictures

- Anywhere a person's name or picture shows, tapping it can open their profile: wrap it with `profileLink(element, id)` (`js/online/profile.js`). Don't make a separate "view profile" button.
- Words a child might need help reading (steps, instructions) can have a speaker: `readAloudButton(() => words)` (`js/readaloud.js`).
- Pictures come from `avatarElement(id, size)` (`chat.js`), which adds their picture frame. A name that stands for a person gets their name colour with `styleName(element, id)` (`js/online/looks.js`).
- The Home page, top to bottom: the hero, Start something new, **Learn to draw**, **Colouring pages**, My drawings (with Select and Recently deleted).
- The **Dashboard** (the menu's Dashboard; part of the Home page, `#dashboardPage`, so only one of `#homeContent` and `#dashboardPage` shows), top to bottom: its hero ("Hi, name!"), the stories row, a note at Christmas, Halloween…, today's challenge (with streaks with friends) and the cards beside it (your streak, badges, the weekly challenge, contests with friends, comics with friends, drawing requests, Your month), **From your friends** (the feed, a row that scrolls sideways).
- Sunrise World (`#worldApp`, `css/world.css`): its own screen with no menu, in a cosy lavender-and-cream look (`--sr-lavender`, `--sr-lavender-soft`, `--sr-cream`, `--sr-plum`; the same in the dark theme). Build, Explore (Home in the big world), Map, Avatar and Shop are labelled rounded buttons down the right under ⋮ (`.worldSide`; a row of round icon buttons at the top on a phone on its side), and a little round map sits top left under the coins (`.worldMini`, 132px, 104px on phones, 96px sideways, with + and − beside it; tap for the big map; the quest list goes under it: a cream card with a 44px title button that opens and closes it, starting closed on phones). Avatar opens the avatar screen (`.worldAvatarScreen`, up to 920px: a 3D stage on the left, tabs of 56px with icons on the right; on phones the stage on top); someone with outfits and hair colours (Pastel) also gets Clothes (cards with a picture of each outfit, on the Outfit tab) and Hair colour (swatches, on the Character tab), and her main piece of clothing is always worn (no on and off). The smile button opens the emotes panel (`.worldEmotes`, bottom right, 3 × 2 buttons of 64px). With a keyboard, key labels float beside you (`.worldPrompts`). Photo (side column) shows a white flash (none with calm motion) and a photo window. Inside your home, "My home" (`.worldRooms`, a cream card, 168px wide, under the side buttons) lists the rooms as 44px buttons (yours lavender) and Add a room (dashed); it scrolls if there are many and stays clear of the bottom buttons. The hotbar (`.worldHotbar`) is a cream bar of nine 58px slots (52px on phones) with numbers 1 to 9: bottom middle from 1024px up, above the stick and buttons below that (scrolling sideways), hidden on a phone on its side, in Build mode and while talking. On your home island, within 1.5 m of your farm's field (half a second there; past 3 m it's your things again), it's your seeds instead ("Seeds to plant"): each slot the ripe crop's own 3D model with the seeds' count in a plum chip at its corner, in an order kept while you're there (the seeds you chose last first, rare ones last with the sparkles icon, ones above your level dimmed with a padlock, an emptied one at 0 opening the Shop; More seeds and Buy seeds slots); a slim dark line just above the bar says what to do and what happened (it lets taps through). Holding seeds the slot has a thick plum border with a gold ring, and each empty plot of yours on the 3D field has a cream outline (gold under your finger or the mouse, a coral flash where you can't plant); a tap plants. The island (a canvas) fills it; floating controls in the corners (back, the name, the person button for Your look, ⋮; at the bottom, the stick on touch screens on the left and Jump and Sit on the right) and a hint under the top bar, so the world stays the main thing. Sit turns coral (gently pulsing, but not with calm motion) when a seat is close. Next to an arcade machine a yellow Play button appears beside Sit. In Play, next to a thing with rules, the yellow button says Talk / Open / Use / Read / Push; talking is a box at the bottom (the name in orange, the words, Next or two answers; the stick and buttons hide meanwhile); quests are a small card top left under the coins; "Quest done" is a big gradient banner in the middle. The Rules window is large (Maker's block editor inside: the shelf on the left on computers, above on phones and tablets). Model Maker covers the island (lavender and cream, the same in both themes): a top bar (back, the logo and Beta, the name, Undo, Redo, Save, Publish to My World, ⋯); from 1024px a rail (84px), the library (Primitives / Parts / Templates, 3-across tiles of 88px with little 3D pictures), the 3D view (floating tool bar of 44px buttons, camera buttons, a view cube) and the right panel (Style / Detail / Behavior), with a bottom row of Layers / Parts, views, Model info and the In-World Preview (196px tall); under 1024px the view on top (44% of the height), the rail as a row, then the one panel picked (the preview hides); a phone on its side: view and panel side by side. On a friend's island the name card says whose it is underneath (and the name can't be changed); Build shows only for builders; Your look and the coins hide. Top right under the bar: "Here: …" (who else is on the island). Bottom right: a gesture button (smile, "Hi!") before Sit. Your island's ⋮ also has Island look (a small window: theme, time of day, weather), How far you see (a small window: Near, Normal, Far) and Camera (follows you / stays put). The Map window (up to 860px) has three 44px zoom buttons in a lavender-soft strip at the top (Near you, This area, Whole world; the picked one white with lavender words), the map, then Go here, Name this place and Go home. Next to the cottage door the yellow button says Go in; going in and out is a quick fade to dark (`.worldFade`, none with calm motion). Inside your home: no Map, no Island look or How far you see; Build's Paint shows only floors plus a row of wallpaper buttons (`.worldWallpapers`, 44px, under the paints). In a boat or go-kart the yellow button says Get out. Under the top bar on the left: the coin button (your coins, and a coral dot with how many quests are ready); it opens the coins window (a medium dialog: Quests, Shop, History). On your home island (your first) a Garden button (sprout) by the stick opens the farm (`#worldFarm`, `css/farm.css`: a large window, a sheet on phones, cream with lavender; World's 3D pauses under it): the top bar (level and an XP bar, farm gold short ("2.7M", read in full), gems), a row of places (Field, Warehouse, Shop, Sunrise coins, Tasks with a coral dot when something can be claimed, Friends: your friends' farms, each with Visit and a "Needs a hand" sign when their crops need tending, and your farm's log (7 days) with a Thank you beside a friend's help), the tools (Seeds, Trowel, Fertiliser, Fast fertiliser (only with a bag: one crop at a time, never by dragging, each use a yes/no with its new ripe time and the bags left today), Tend all, Harvest all: 44px pills, the held one lavender), the field, drawn slantwise as it stands by your cottage (stage 2c: its picture rendered from the field's 3D model, turned 45° and seen from above at a slant; its 24 plots diamonds of soil in four timber beds; each crop standing on its plot, drawn bigger than life so a ripe one fills it, front ones in front (a tap picks the crop you see, else the soil under your finger); on each plot its time left short ("2h", "12m") or Ripe, a droplet badge when it's dry, and each weed a little weed at its foot and each bug a little ladybird on it (pictures from their own models; a new one drops in), a price tag on straw for sale, a padlock when locked; a better soil tints its plot's diamond under the crops (Rich soil red-brown, Dark loam near black, Golden soil gold, Blue and Purple crystal soil with a pale edge) and is said in the plot's name; the plots themselves are the grid's buttons, see-through diamonds on the soil, outlined when in focus or pressed), a line under it naming the plot you're on (or what's next), and a line saying what happened. Visiting a friend's farm the window says whose farm it is in its title, the top bar shows their name and level (none of their money) and, when it's so, "A dog guards this farm"; the places row is just Back to my farm; the tools are Help all and, between real friends, Pick all, Put a weed and Put a bug (with the weed's and ladybird's pictures; held, like the trowel); tapping one of their crops that needs a hand helps it, a ripe one marked Pick picks some. The farm's seventh place, the Crop book (once update 44's there): crop tiles (3 across on a phone; dim with "From level N" until grown), a grown crop's page (its stages as on the field, only the luck found on it), "How luck works" (every chance once, the golden promise), the shelf of finest finds, and the collections (progress, the reward said, Claim once; no badge or dot). A rare crop has a still, cool shimmer and ✨ on its mark ("rare" in its name; a friend's says only its owner picks it); once ripe a golden one shows gold (★); rare seeds are listed after the others in the seed picker; the rare seed gift (each gems day's, waiting 4 weeks) is in the Tasks place with its odds; golden beans in the warehouse say what they're for. Precious crops (stage 4d, once update 45's there): the Shop's Precious part lists Dusk melon, Glass roses and Wishing berries with their price in golden beans (locked below their level, "From level N"), and buying one asks first, honestly ("Spend 2 golden beans on Wishing berry seeds?", "You'll have 3 left. Golden beans also make Blue and Purple crystal soil, from level 70."); a precious crop has a soft lilac edge and a star on its mark ("precious" in its name; a friend's says only its owner picks it); the seed picker and the hotbar list precious seeds after the ordinary ones; the Crop book has a Precious row and keeps each one's first harvest on its shelf. The big bed (stage 4e, once update 46's there): the Shop's Big bed part offers it from level 30 with the giants it grows (Buy it only when World has found room beside your field; "Looking for room beside your field…", "Make room beside your field in Build first", or on the Dashboard's window "Buy it from the Garden on your island"), then Giant seeds (one held at a time: "You have one"); once it's yours the field has two 44 px pills above it, Field and "Big bed: ripe" (pressed shows lavender), and the Big bed is its own view: its picture slantwise with its giant over it (smaller while it grows), one big button for it (a lavender edge on focus or hover, gold when ripe) and its words under it ("Giant pumpkin: 1.2 m across, ripe Saturday."); after a giant's harvest the card says "A giant pumpkin! 253 × pumpkin" and a See it on your island button closes the window. In 3D it's a raised timber bed beside the field with its giant; after a harvest a pile of the fruit sits on it. On phones the line saying what happened keeps two lines' height. A plant that crops again (grapes) shows its vine alone, full size, between its crops, and the plot says which crop it's on ("crop 2 of 4"). The Shop's seeds are the ones open at your level and the next 3 (locked, with their level): never every crop to level 40 at once (stage 4b: 30 crops). The Shop also has Better soil (the next plot's soil, a diamond swatch of its colour, why that plot ("every plot gets Rich soil before any gets better"), how far along, what it gives in plain words and odds, Get it asked first; after it the field shows the plot's new soil with a card) and Gems (fast fertiliser, 5 gems a bag; Buy 5 asked first). The warehouse lists lucky fruit by its luck's name with stars (Plump ★, Glowing ★★) and a soft glow on its picture, at its own price; anything it doesn't know isn't listed. A lucky harvest has one calm card (its plain words and odds: "About 1 in 12 harvests is lucky (one roll a crop): Plump 3 in 100, …") and its picture rising with its stars. What happens shows on the field, not only in words: a pick's crop rises from its plot with "+2", and a card (`.farmToast`: cream, a gold edge, a picture and a line or two, low over the field, gone by itself in 3 or 4 seconds; for the eye only, the line under the field says it) says what happened (picked, spotted by the guard dog (with a dog), a weed or bug put there, helped, or why not); a crop you've picked says Picked (green), one where the dog spotted you Spotted. The Friends place's friends and log entries each have a More (a 44 px summary) opening Block and Report (Sunrise's own); under them your guard dogs (picking and tricks aren't settings: a game feature nobody turns off) (plain words: "guarding" or "not guarding: no food", food 7 days or to 4 weeks, Home: none guarding); your dog shows in the top bar only while it guards. On a friend's home island the Garden button opens their farm. Below your farm friends, "Friends without a farm" (no count) with Invite, then "Invited: they'll see it when they open the farm" (never how they're getting on); a farm in its first week says who invited it in the line under the top bar; a welcome back is a small card like a level up's (its words never name the days away), with Claim. The Dashboard's Farm card (`#farmCard`, after My World's: the same card, a picture of crop rows on soil, no counts or badges) opens the same farm window without World. On a short screen (a phone on its side) the field sits on the left at the screen's height and the rest beside it, the places as just their pictures. Beside your cottage the same farm stands in 3D: four timber beds of 2 × 3 plots with paths between, each plot's crop by its stage (it grows in with a little spring, and wiggles when tended), straw on plots not bought yet; with no level room for it, the farm window says to make room in Build. In Build the field can be moved and turned (its crops go with it) but not copied or deleted: its Copy and Delete buttons hide and the hint says it stays. The top bar has just back, the name and ⋮ (on phones the logo hides to make room); in Build mode the Build button turns lavender and says Play. On a computer (1024px and up, taller than 560px) Build mode is laid out like the pictures: the catalogue as a left panel (330px: Things / Paint / Height, a search box, kinds as chips, the kind's groups as chips, a 3-across grid of things), the picked thing's tools as a bar at the top middle, the hotbar stays at the bottom; the picked thing in the world glows lavender with red and blue arrows and a purple ring to drag. In Build mode you can still walk (keys; on touch screens a smaller stick sits just above the build panel, `.worldPlay.building`, with Jump, Sit and the rest hidden). In Build mode the bottom is a light card (the same in dark mode, like the other floating controls): the tools, Undo and Redo, the kinds and Grid, then the search box ("Search things": it finds things in every kind; tapping a kind empties it) beside the kind's groups (All, then e.g. Trees, Bushes, Flowers & plants…; a row that scrolls, hidden for kinds without groups), and a tray that scrolls sideways (on a phone on its side the kinds show only icons and the tray's things lie flat); above it a hint and, when a thing is picked, Turn, Copy, Delete, Done (selecting a thing in the world: the hint starts with its name and its id, e.g. “Oak · nature.tree@oak”, and the search box finds either; its collision is drawn over it, pink what stops you, blue the camera's). The same layout on every size. Messages (`#worldNote`) sit in the middle. The 3D view (`js/world/view.js`) starts further back on tall phone screens so the whole island fits.
- Maker, building together: watching someone else change a game adds `.makerWatching` to `#makerApp` (the stage, the blocks and the buttons that change things don't respond, and look faded); `#makerTogetherBar` says who's changing it. After playing, `#makerTraceBar` and a badge on each block (`.mkRanBadge`, `.mkNever` for grey) show what happened.
- Maker's player (▶ Play: `#makerPlayView` over the editor, the game in a sandboxed `<iframe>`): its own styles are written into the frame (`makerPlayerPage` in maker.js), since nothing from Sunrise's CSS reaches it. Phone buttons show on touch screens (`pointer: coarse`); portrait phones get "Turn your phone sideways". The dark-mode rule for every button is beaten with `#makerApp` for the coloured Play and Stop buttons.
- Maker's editor (`#makerApp`, `css/maker.css`): its own screen with no menu, like a drawing. Phones and tablets: the stage on top (at most a third of the screen's height), then **Things** or **Blocks** (tabs). Computers: Things beside the stage, the blocks across the bottom with the shelf down their left. Sideways phones: the stage on the left, the tabs on the right. Blocks have touch-action none (so they can be dragged); the phone's shelf scrolls sideways and a block is picked up by dragging it up or down. Block colours are `--mk-*` (in `.mkBlocks`).
- Seasonal themes (`seasontheme.js`) add their colours through the same `#userLook` style as Settings, so they work in light and dark. The falling things (`#seasonFall`) sit over the pages (layer 45) and under the menu (50) and pop-ups, and taps go through them.
- Sideways phones (`max-height: 560px`): the side menu has no light/dark button (it's in Me → Settings), so Me still fits.
- Everything you change about your own profile (picture, display name, status, About you, colour, Best art, who can see it and add you, showing when you're online) is in **Settings → Your profile** (`#settingsProfile`). A new profile thing goes there too, not in the Account tab or the profile window.
- A ⋮ menu (`dotsButton` / `showMenu`, chat.js) works inside a window too: it goes inside the window, in front of it. Anything else that pops up from inside a window has to do the same, or it can't be tapped (everything outside an open window is switched off).

### Games

- Every game's screen comes from `gameScreen` (`games.js`), which adds the full screen button for phones and tablets. A new game uses it too, so it gets the button. While it's on, `<body>` has `gameFull`: only the part you play with shows (no top bar, menu, header, banners or the cards beside a game with friends; css/games.css). A game's own Start / Next buttons go in a `guessControls` box, which moves under the board in full screen.

### The drawing editor (`css/editor.css`)

- **The tools** are `#toolRow`: the dock at the bottom on phones, a strip down the left on tablets and computers. A new tool is a button in it with an icon (the icon is all that shows, at every size) and a `title` (its name and key).
- **The options** (colour, size, opacity, background) are the rest of `#homeOptions`: the colour sheet on phones, the options bar under the top bar on tablets and computers. A tool's own options go there, or in the Insert and Tools rows.
- **The right-hand panel on computers** has two tabs (`#sideTabs`, `showSideTab` in `canvas.js`): Layers (`#leftPanel`, Properties and Layers) and Chat (`#bottomPanel`). On phones and tablets they slide in, and the chat is a sheet.
- The tool strip starts under the top bar; `canvas.js` measures where (`--editor-top`), so a taller top bar is fine.
- `phoneOnly` (on a button) shows it only on phones and tablets.
- The menus and sheets are open while `<body>` has `editorMoreOpen`, `toolSheetOpen`, `editorChatOpen` or `sidePanelOpen`; only one at a time (`canvas.js`). `sideChat` means the Chat tab is showing (computers). `inEditor` is there while the drawing is the page you're on.

### The tutorial (`js/tour.js`)

- **One tutorial in chapters** (welcome, your account, Home, how to draw, more drawing, chat, with friends, games, staying safe), not a tour popping up the first time you open each part. New people get a card asking if they'd like it (once on their account); Help plays it all, or any chapter. A new feature gets a step in the right chapter (and a "How do I…?" answer if it's hard to find).
- A step points at something you can see. If that's in a different place on phones, add a second step for phones with `media: "(max-width: 1023px)"` and give the computer one `media: "(min-width: 1024px)"` (Help counts only the steps for the screen).

## Phones: the rules

- **Buttons and links: at least 44×44px.** Icons in them about 20 to 22px. **The one exception: the farm field's plots** (World → Garden, the slanted field: the product owner's choice, GARDEN_FARM_PRD.md R1a): on a phone a plot is a diamond about 54 × 36 px (50 × 34 at 360 px wide) that holds a 24 px circle (WCAG 2.5.8), with safeguards: a held tool acts when the finger lifts, the plot you're on is outlined and named, digging always asks first, and a drag takes a plot only near its middle. The 3D field's plots (planting from the hotbar, stage H; about 65 × 28 px on a phone at the usual distance) are its other part: lit when pressed, planted only when let go on the same plot, a near miss of 15 cm counting, and the farm window as the equivalent with big targets (WCAG 2.5.8). Its marks (a plot's short time, Ripe, a price) are small words, 11 px (10 on phones), bold on cream chips (7:1): each plot's name and the line under the field say them in full. `screens.css` ("Touch screens: big enough for a finger") does this for touch screens and phone and tablet sizes with minimum sizes; a new kind of button goes in that list. A small text link can keep its look and get a bigger tap area with an `::after` (like `#forgotLink`).
- **Text you type: at least 16px** on touch screens (`screens.css` does it for every box; don't set a smaller one with an `id`). iPhones zoom the whole page in on smaller boxes and stay zoomed in.
- **Text you read: at least 13px** (12px only for the small words under menu icons and the red numbers).
- **Nothing wider than the screen.** Long rows scroll sideways inside their own box (like the tool dock); long words wrap (`overflow-wrap: anywhere`).
- **The notch and the home bar:** use `var(--safe-top)`, `--safe-bottom`, `--safe-left`, `--safe-right` for anything stuck to an edge of the screen (they're 0 on computers).
- **Heights:** use `dvh`, not `vh`, with a `vh` line first for older browsers:
  ```css
  max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px);
  ```
- **No hover-only things:** anything you can only find by pointing with a mouse needs another way on a touch screen.

## Colours, fonts and dark mode

- **Colours:** `--sr-text` (words), `--sr-muted` (quieter words), `--sr-line` (borders), `--sr-soft` (highlights and "you are here"), `--sr-bg` (behind the panels), `--sr-coral` (the main colour: buttons, the tool you're using), `--sr-deep` (main-colour words), `--sr-grad` (big buttons), `--sr-shadow` and `--sr-shadow-big`. In dark mode, panels are `--dark-panel` and raised things `--dark-raised`.
- These follow Settings (your main colour) and dark mode. A fixed colour like `#7860d8` doesn't, so only use one where it's always the same (the logo, the drawing paper).
- **Dark mode:** check everything new in it. Dark rules go in `dark.css`, or next to the light ones as `html[data-theme="dark"] …` (like `nav.css` does).
- **Words have to be readable:** at least 4.5:1 against what's behind them (3:1 for big text). The browser's inspector shows the contrast.
- **Fonts:** Inter for Sunrise itself (`studio-theme.css`). The Google fonts are for text boxes in drawings.

## Icons

- `<i data-icon="house"></i>` in `hello.html`; `iconElement("house")` or `setIconLabel(button, "house", "Home")` in JavaScript. The names are in `js/icons.js` (Lucide icons); add a new one there.
- **Never emoji** for buttons or labels (they look different on every phone).
- A button with only an icon needs an `aria-label` (and a `title`) saying what it does.

## Words

- Plain, short and friendly, like the rest of Sunrise ("Save Picture", "Draw this together with your friends").
- Say what will happen ("Reload", "Log out"), not "OK" or "Submit".
- Asking "are you sure?" is for things you can't undo (Clear, Delete): the safe choice comes first.

## Before you finish

- [ ] Looked at it at **phone (375px), tablet (768px) and computer (1280px)** sizes: nothing cut off, nothing sticking out sideways, nothing under the menu or the dock.
- [ ] Looked at it in **light and dark mode**.
- [ ] Every new button is at least 44px on phones, and has words or an `aria-label`.
- [ ] Ran the tests for what you changed ([TESTING.md](TESTING.md)). If a test checks the old design and you changed it on purpose, update the test.
- [ ] Changed the version date (`?v=…`) in `hello.html`, in every line (Find and Replace), so phones get the new files. (A new module in `js/world/` or `js/vendor/three/`: also add it to the import map at the top of `hello.html`. A new part of World's screen, `js/world/world-*.js`: a `<script>` line after the others, near the end of `hello.html`.)
- [ ] A big change to how Sunrise looks: run `tests\screenshots.ps1` for new install screenshots.
- [ ] Wrote it down in `PROJECT.md` (and here, if it's a new rule or building block).

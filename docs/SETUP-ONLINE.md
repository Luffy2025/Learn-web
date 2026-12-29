# Setting up Sunrise's online accounts

Sunrise keeps accounts, drawings, friends and chats in **Supabase**, a free
online database. Supabase also hosts the logins. The website itself is put
online with **GitHub Pages**, so it opens on any computer, phone or tablet.

You only need to do this once. It takes about 15 minutes.

---

## 1. Make a Supabase project

1. Go to <https://supabase.com> and press **Start your project**. Signing in
   with your GitHub account is easiest.
2. Press **New project**.
   - **Name:** `drawlab`
   - **Database password:** press **Generate a password**, then save it
     somewhere safe, like a password manager. Sunrise doesn't need it, but
     you might later.
   - **Region:** the one nearest to you.
   - Plan: **Free**.
3. Wait a minute or two while it gets ready.

## 2. Make the tables and safety rules

1. In the left menu, open **SQL Editor**, then press **New query**.
2. Open [supabase/setup.sql](../supabase/setup.sql), copy **all** of it and
   paste it in.
3. Press **Run**. It should say *Success. No rows returned*.

This also makes a private storage area called `chat-files` for chat photos
and videos (you can see it under **Storage**).

> ⚠ Running it again later deletes every drawing, friend and message.
> Only do that if you want to start completely fresh, or when a new Sunrise
> feature needs it. Afterwards, delete the old accounts too, in
> **Authentication → Users** (their usernames are lost, so they can't log
> in properly any more).

### Updates by themselves (Supabase's GitHub link): nobody pastes SQL any more

**On since 25 December 2026, and checked working** (updates 59 to 63 found in the live database after their pushes to
`main`, none pasted by hand). From update 59 on, Supabase runs each new update itself when `main` gets it: no copying,
no SQL editor, no "Run without RLS". Every update from 59 is also
in `supabase/migrations/` (`node tools/migrations.mjs` copies them there, word for word; a Node check keeps them the
same), and Supabase runs each file there once, in order, keeping which it has run in
`supabase_migrations.schema_migrations`. Running one that's already been run by hand is safe (every update is), and
59 to 89 in order is safe whatever was run before (an older update run again by hand is followed by every update after it: from 83 on, a later update replaces some of its functions). A failing update stops the ones after it: the GitHub check on the
push says so. Never change an update once it's on `main`: put a fix in the next one.

**For whoever writes an update** (a person or Claude): write `supabase/updates/update-NN-….sql` as before (it stops with a
message when the one before is missing; safe to run more than once), add its part to `supabase/setup.sql`, then run
`node tools/migrations.mjs` (its copy in `supabase/migrations/`; `npm run check` fails without it). It reaches the
database when `main` gets it, with the page that uses it, so an update must never break the live site's older page.
Never ask the product owner to paste an update. To see that one ran: the push's **Supabase** check on GitHub, or its
functions on the live database.

How it was turned on (once, in the Supabase dashboard; it needs no keys or passwords):

1. Open your project, then **Project Settings → Integrations → GitHub Integration**.
2. Press **Authorize GitHub**, sign in to GitHub and allow Supabase, then choose the repository (`Learn-web`).
3. **Working directory**: leave it as the repository's top (`.`): the `supabase` folder is there.
4. Turn on **Deploy to production**, its branch **main**. Leave **Automatic branching** off (preview databases need a
   paid plan; Sunrise's preview site shares the one database).
5. Press **Enable integration**. The next push to `main` runs the updates it hasn't run yet.

Updates 1 to 58 and the fixes (`fix-58a-…`) were run by hand before the link, as below.

### Updates (1 to 58: the history, run by hand before the link)

Updates 1 to 58 and the fixes (`fix-58a-…`) were run by hand, each once, in the SQL Editor (New query → paste → Run).
They're listed here as a record; from 59 on, see above: they run by themselves. Some new Sunrise features need a small
database change. Those come as `supabase/updates/update-N-....sql` files. Unlike the full setup, **updates keep all
your data**. If you set up a brand new project with `supabase/setup.sql`,
you don't need them, because it already includes them.

- `supabase/updates/update-1-auto-delete.sql`: chat messages are deleted after 7 days.
- `supabase/updates/update-2-files.sql`: chat photos and videos are deleted once everyone has them; photos up to 1 MB, videos up to 5 MB, 50 MB a week each.
- `supabase/updates/update-3-drawing-limit.sql`: each person can own up to 20 drawings.
- `supabase/updates/update-4-chat-extras.sql`: Delivered/Read, unread numbers, Mute, editing messages, and "typing…".
- `supabase/updates/update-5-online.sql`: green (online) and grey (offline) dots, only for friends.
- `supabase/updates/update-6-chat-limit.sql`: each person can be in up to 10 chats.
- `supabase/updates/update-7-comments-history.sql`: 📌 comments on drawings, and 🕘 version history (the last 10 versions).
- `supabase/updates/update-8-folders-palettes-replies.sql`: folders for your drawings, your colour palettes (on every device), and replies and reactions in chats. Needs update 7 first.
- `supabase/updates/update-9-voice-notifications.sql`: voice messages (up to 2 MB, about 2 minutes), and the list of devices that want notifications. Needs update 8 first. Notifications also need [step 6](#6-notifications-optional).
- `supabase/updates/update-10-chat-calls-fun.sql`: group descriptions, voice and video calls (the notes the browsers swap to connect), drawing streaks and badges. Needs update 9 first.
- `supabase/updates/update-11-games.sql`: lets the people in a chat play Draw & Guess together (a private game channel for each chat).
- `supabase/updates/update-12-drawing-files.sql`: keeps drawings' pictures as files in storage instead of inside the database (much less space). It makes a private storage area called "drawing-files". Old drawings move over by themselves when they're next saved.
- `supabase/updates/update-13-space.sql`: up to 200 MB of drawings for each person (with a meter on the home page and in Account), and version history keeps the newest 5 plus one from each of the 3 days before (instead of the newest 10). Needs update 12 first.
- `supabase/updates/update-14-reports-weekly.sql`: **reporting** (a message or a person) and the **weekly challenge** with voting. Reports can only be read by you, in Supabase: **Table Editor → reports** (tick `handled` when you've dealt with one). Weekly challenge pictures are small (under 80 KB each), and only this week's and last week's are kept. Reports are deleted after 3 days.
- `supabase/updates/update-15-safety.sql`: **automatic safety blocks**. When 5 different people report the same person, they can't send messages, friend requests or calls for 7 days (the second time: until you unblock them). The first account made on Sunrise is the admin: it gets an alert in Sunrise (Account → Safety) and can unblock people there. Needs update 14 first.
- `supabase/updates/update-16-settings.sql`: **settings follow your account** (Account → Settings is kept with your account, so it's the same on every device). Only you can see or change your own settings.
- `supabase/updates/update-17-profiles.sql`: **profiles**: a few words about you (up to 160 letters) and your best art (up to 3 of your own drawings, kept as small pictures). Anyone logged in can see a profile; only you can change yours. Until it's run, profiles still open (name, @username, when they joined, Add friend), just without the words and the art.
- `supabase/updates/update-19-bin-feed-friends.sql`: **Recently deleted** (deleted drawings wait 7 days, and can be restored), **the friends' feed** (post a drawing for friends, with hearts and comments; posts go after 30 days), a **friends leaderboard** (wins this week) and **challenge streaks with friends**. Needs update 18 first. Until it's run, deleting is for good (as before) and the feed, leaderboard and streaks don't show.
- `supabase/updates/update-20-polls-pins-contests-moderator.sql`: **pinned messages**, **polls** in group chats, **contests with friends**, the numbers for **Your month**, and the **moderator page** (Account → Safety → Reports, for the admin: the first account made on Sunrise). Needs update 19 first. Until it's run, those stay hidden (a poll shows as words).
- `supabase/updates/update-21-filter-friends-comics-requests.sql`: the **rude-word filter** (rude words are starred out by the database; the moderator can change the list in Reports → Blocked words), **friend suggestions**, **comics with friends**, **drawing requests**, and the reward profile looks (Galaxy, Gold). Needs update 20 first. Until it's run, those stay hidden (nothing is filtered).
- `supabase/updates/update-22-frames-name-colours.sql`: **picture frames** and **name colours** (Settings → Your profile). Needs update 21 first. Until it's run, they don't show.
- `supabase/updates/update-23-banner-levels-close-stickers-family.sql`: **profile banners**, **levels** (and the moving picture frames they unlock), **close friends**, **your stickers** and **Family view**. Needs update 22 first. Until it's run, those don't show.
- `supabase/updates/update-24-friend-banners.sql`: your **friends' banners** show faintly behind their chats, their row in Friends and the top of the chat. Needs update 23 first.
- `supabase/updates/update-30-world.sql`: **Sunrise World**: your own island (Dashboard → My World), kept in pieces. Only you can see or change your worlds. Needs update 29 first.
- `supabase/updates/update-31-coins.sql`: **World coins, quests and the shop**: coins only the server can give (a ledger nobody can write to directly), 15 quests the server checks itself (claimed once each day, week or ever), the shop's prices (set in this file) and what you've bought; shop things on your island and shop colours on your avatar must be bought first. Daily and weekly quests start at midnight Sydney time (change `quest_zone()` for another place). Needs update 30 first. Until it's run, World works as before, without coins.
- `supabase/updates/update-32-models.sql`: **World's Model Maker**: your own 3D models (parts as numbers, never code; up to 30 each, 200 parts; only you can see them). Needs update 31 first.
- `supabase/updates/update-33-visits.sql`: **Visiting friends' islands and building together**: friends can visit (not change) your island unless you choose "nobody"; builders (friends you pick) can build; a live channel per island so everyone there sees each other; visitors see only what's on the island, with words through the word filter. Needs update 32 first.
- `supabase/updates/update-34-big-world.sql`: **The big world** (16 × 16 km): the land is worked out on each device from the world's seed, so the server only keeps the pieces somebody changed; pieces can now be anywhere in a 64 × 64 km world, up to 400 changed pieces a world (was 64, near the middle). Needs update 33 first. Until it's run, World works, but changes far from your island can't be saved (the app says so).
- `supabase/updates/update-47-farm-no-limits.sql`: **The Farm: no daily limits** (stage L). Fast fertiliser as many bags as you have (no 3 a day); tending and helping friends give 1 XP for each problem fixed with no daily cap; weeds and bugs for tricks are bought in the Shop's Tricks part with farm gold (priced by level, once you have a real friend) and used from your bag, only on crops that grow half an hour or more; the farm's log knows a trick's kind. Changing farm gold into Sunrise coins keeps its daily room. Needs update 46 first. Run it with 42 to 46, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 46), run this one again. (Update 42's three checks are now `not valid`, so 42 can run again while weeds and bugs are held.)
- `supabase/updates/update-58-farm-tricks-reward.sql`: **The Farm's weeds and bugs that reward both** (stage 5c2). `farm_tricked`'s `n` (its problem's index), `pulled_at` and `pay` (the lower of the two levels' trick prices when it was put down); `farm_levels.trick_back` (a sender's gold back: the numbers model's rows); new `farm_growing`, `farm_holds`, `farm_ripe_at`, `farm_trick_gone`; copies of `farm_progress` (a held crop at half speed), `farm_base` (no loss for a trick), `farm_plot_json` (each trick's times; a trick past its time gone; its sender to the owner only), `farm_needs_help`, `farm_trick` (the sender's thanks), `farm_act` (tending pulls a trick for the owner's reward), `farm_help` (a helper's tenth, never their own) and `farm_tester` (its time and grow tools move a trick's times). Needs update 57 first (it stops with a message when 57 isn't there); after running any update with those functions again, run this one again. Put the stage's page on main first. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-59-admin-panel-messages.sql`: **The admin panel (Me, a player or everyone) and big messages** (stage A). `sunrise_admins` (the account named **owner** when this first runs, kept by its id, made a farm tester too; never added by name again), `sunrise_is_admin`, `sunrise_admin_who` (the name check), `admin_log` (every use of the panel, a year), `sunrise_gifts` and `sunrise_gifts_opened` (a gift each farm opens on its own next opening, within 30 days; an everyone gift only for accounts made before it), `earned`'s source `farm_gift`, `big_messages` and `big_message_reads` (read through row-level security, added to the live updates), `big_message_send`, `big_messages_waiting`, `big_message_read`, `admin_sent`, `admin_take_back`; copies of 51's `farm_get` (opening gifts: its answer's `sunrise_gifts`) and 58's `farm_tester` (`arg.target`; for others only give, level up and the merchant here). Needs update 58 first (it stops with a message when 58 isn't there); after running 51 or 58 again, run this one again. Put the stage's page on main first. Safe to run more than once. Choose "Run without RLS" if Supabase asks. **On a new project** (no account named owner when it first runs), make the admin by hand once the account is made: `insert into sunrise_admins (user_id) select id from profiles where username = 'owner'; insert into farm_testers (user_id) select id from profiles where username = 'owner' on conflict do nothing; insert into farm_totals (owner, what, n) select id, 'exchange', 1 from profiles where username = 'owner' on conflict (owner, what) do nothing;`
- `supabase/updates/update-60-farm-pick-all-guard.sql`: **The Farm: picking every plant, and guard berries** (stage P). Friends may pick every ripe crop (rare: its rare fruit; precious; giants: their own fruit, a giant pumpkin's harvest now giant pumpkins; special plants; grass for a picker with a paddock; guard berries); crops planted before it keep the old rule till harvested (`farm_plots.own_only`, marked the one time); guard berries (`fruit.guard_berry`: the numbers model's row, `special` guard: never lucky, no fast fertiliser, never sold); `farm_plots.guard` and `farm_guard(plot, n, req)`; `farm_guarded`; copies of `farm_plot_pickable`, `farm_pick` (25 plots), `farm_plot_json`, `farm_visit_json`, `farm_sell`, `farm_trick` and `farm_act`. Needs update 59 first (it stops with a message when 59 isn't there); after running any update with those functions again, run this one again. Put the stage's page on main first. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-61-farm-mosquitoes.sql`: **The Farm's mosquitoes that reward both** (stage 5c3). A real friend puts a cloud of mosquitoes (`trick.mosquito`, the Shop's Tricks part, priced as a weed) on one of your grown paddock animals: waved off within a quarter of its goods time it never slows; after that it eats and makes goods at half pace till it's waved off or its time is up; waving it off (in time or late) gives the owner XP and farm gold, a friend waving it for you a tenth; the sender gets a little too. One cloud an animal between its collects. `farm_animal_kinds.xp` (the numbers model's); `farm_animals.mosquito_by`, `mosquito_at`, `mosquito_pulled`, `mosquito_pay`, `clouded`, `half`; `farm_hold_from`, `farm_hold_to`, `farm_held`, `farm_cloud_on`; `farm_mosquito(friend, animal, req)`, `farm_wave(owner, animal, req)`; `farm_items.paid` (the lowest price paid for the tricks in your bag: a weed's, a bug's or mosquitoes' rewards never more than it, so tricks bought cheap at a low level never make gold sent at a higher one); copies of `farm_ranch_settle`, `farm_collect`, `farm_swap_animal`, `farm_ranch_json`, `farm_buy`, `farm_trick` and `farm_tester`. Needs update 60 first (it stops with a message when 60 isn't there); after running 49, 57, 59 or 60 again, run this one again. Put the stage's page on main first. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-62-farm-crops-4.sql`: **The Farm's grade 4 crops** (stage 5d). Eight crops for levels 41 to 55, each with its own model and picture in the page: rice (41), cotton (42), pineapple (43), avocado (44), eggplant (45), lavender (47), leeks (48) and asparagus (52); and two collections (Warm fields: 20 gems; Market stall: a golden bean). Only rows added (the numbers model's: `node tools/farm-economy.mjs --sql62`), none changed. Needs update 61 first (it stops with a message when 61 isn't there). Put the stage's page on main first. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-63-farm-trips.sql`: **The Farm's pet trips and the album** (stage 6a1). From level 10, your farm's home island's pet (the cat, dog or bunny in Your look) goes travelling with a bag of snacks packed from your warehouse (plain crops and ranch goods, used up): back in a couple of hours, overnight or once a day, each bag's worth by your level (`farm_trip_bags`). It's home at its back time, with a postcard for every 10 hours away (a long trip's first while it's away), never a duplicate till every open postcard is found; a place's set found gives its gems. The first two places, Pebble Bay and Snowcap Village (`farm_places`, `farm_postcards`: the numbers model's rows); `farm_trips` and `farm_postcards_found` (row-level security, no read policy: only the farm's functions read them); `farm_trip_send(len, bag, req)`, `farm_trip_home(req)`, `farm_trip_now()`, `farm_album()`; copies of `farm_json` (51's), `farm_get` (59's) and `farm_tester` (61's: its time tool moves a trip; "trip": home now). Needs update 62 first (it stops with a message when 62 isn't there); after running 51, 59 or 61 again, run this one again. Supabase's GitHub link runs it when `main` gets the stage's page (see above). Safe to run more than once.
- `supabase/updates/update-64-farm-places.sql`: **The Farm's other six places for pet trips** (stage 6a2). Bluebell Valley (15), Lantern Market (20), Mossy Bridge (25), Windmill Hill (30), Coral Cove (40) and Starry Dunes (50), each six postcards (the numbers model's rows: `node tools/farm-economy.mjs --sql64`); only rows added. Needs update 63 first (it stops with a message when 63 isn't there). Supabase's GitHub link runs it when `main` gets the stage's page. Safe to run more than once.
- `supabase/updates/update-65-farm-souvenirs.sql`: **The Farm's souvenirs from pet trips** (stage 6b1). Once a place's six postcards are all found, your pet brings that place's souvenirs: three keepsakes for the album's shelf, then a decoration for your island (earned by play, Build's Outdoors, Garden: decision 0012's `farm_trip`); the first right after the postcards, then one every 14 finds with nothing new between, one place at a time; a souvenir comes home with the pet, never by mail. Every answer an older page reads keeps its shape. Supabase's GitHub link runs it when main is pushed (after 64).
- `supabase/updates/update-66-farm-travel-crops.sql`: **The Farm's travel crops** (stage 6b2). One crop from each trip place (sea kale, cloudberries, bluebells, cape gooseberries, wasabi, flax, passion fruit, prickly pears), its seeds only from trips: once a place's postcards are found, the trips' plain finds bring packets of seeds (from the finished place whose seeds you've had fewest of), every 4th still a spare postcard; sold at the same price for all eight by your level (`farm_travel_prices`); planted from the held seeds, picked, tricked and lucky as any crop; the twelfth collection, Travellers' garden (a golden bean). Supabase's GitHub link runs it when main is pushed (after 65).
- `supabase/updates/update-67-farm-swaps.sql`: **The Farm's swaps** (stage 6c1). A spare postcard (found more than once) swapped one for one with a real friend's, from any place (one above your level shows in the album as a peek; its place's gems come once you reach it): one offer to each friend at a time, lasting 3 days; yes or no (after a no that pair can't be offered again); taken back; offers turned off from one friend. New tables `farm_swaps`, `farm_swap_nos`, `farm_swap_blocks` (no read policy), `farm_postcards_found.given` and `given_by`. Supabase's GitHub link runs it when main is pushed (after 66).
- `supabase/updates/update-68-farm-travel-food.sql`: **The Farm's travel food** (stage 6t). No snack bag: a trip takes travel berries (a berry for each 2 hours away), grown from a seed only the travelling merchant sells (one each visit; a missed visit's waits; a day bag's worth of farm gold; `farm_merchant_berry`); 20 a harvest whatever the soil, luck or powers; friends pick them; never sold. A trip brings back gold and, by chance, a rare seed (hours ÷ 100, sure at 200 hours: `farm_trips.gold`, `rare`). What a trip finds: a random open place and everything from it (a random one of its six postcards till all are found, a copy a spare; then one souvenir a trip; then its seeds or a spare). Nothing by mail: everything at home. The new step `farm_trip_go`; an older page's `farm_trip_send` still works (its bag never read). Supabase's GitHub link runs it when main is pushed (after 67).
- `supabase/updates/update-69-farm-audit-1.sql`: **The farm audit's fixes, part 1** (stage F1). Islands always open to friends ("Nobody" islands opened, their owners told once; "Nobody" refused kindly by a trigger on `worlds`); the merchant sells rare seeds however many you hold; a rare seed that can't be planted is never given (held ones and ones waiting in gifts turned into ordinary seeds); the golden promise counts rare harvests, never stacked; spare postcards sold (`farm_spare_sell`); the Admin's lookup says the paddock and level. Supabase's GitHub link runs it when main is pushed (after 68).
- `supabase/updates/update-70-farm-audit-2.sql`: **The farm audit's fixes, part 2** (stage F2). Every ranch settled at the old numbers, then each newer animal earns more than the one before, a day and a grass (the sheep eats 5); a bale costs 50,000 (the lowest that never turns gold into more gold); buying an animal, or a look from the merchant, needs room in the paddock (gifts and the testers' still reach the meadow); an animal can be let go (`farm_let_go`, its goods collected first); a friend's bug eats up to 10% of a crop's fruit while it's left (`farm_tricked.eats`: bugs from before keep slowing); whoever clears a weed, bug or mosquitoes first gets the whole reward, lower for everyone; grapes' power: the crops beside them pay 10% more in farm gold. Supabase's GitHub link runs it when main is pushed (after 69).
- `supabase/updates/update-71-farm-trips-together.sql`: **Trips together** (stage 6c2). On an overnight or once-a-day trip you can invite a real friend's pet (`farm_trip_go` with a friend; `farm_trip_invites`); your trip is rolled as alone and the invite goes if that place is open to them; they join for free in the trip's first 30% (`farm_trip_join`: both farms locked in owner order), to the same place, home with yours; the inviter's gold 1.5 ×, the joiner's half a trip's at their level for the hours away and half the rare chance; a postcard of both at each homecoming (`farm_together_found`, `farm_together()`); Not this time (`farm_trip_decline`); Go's friends (`farm_trip_friends`). Supabase's GitHub link runs it when main is pushed (after 70).
- `supabase/updates/update-72-farm-crops-5.sql`: **The farm's grade 5 crops** (stage 6d). Only adds rows: nine crops for levels 56 to 70 (ginger, peaches, pomegranate, figs, kiwi fruit at 61, cherries, orchids at 64, taro, mango at 69) and two collections (Orchard: 20 gems; Sunny garden: a golden bean). Supabase's GitHub link runs it when main is pushed (after 71).
- `supabase/updates/update-73-farm-achievements.sql`: **The farm's achievements** (stage 7a). `farm_achievements` (24 of three stars: the numbers model's rows, read by signed-in players); `farm_ach_have` (what each counts, all from what the server keeps: harvests of crops of half an hour or more, daily tasks done, fertiliser, kinds, plots, soil steps, level, special plants, lucky and rare harvests, collections, giant crops, goods, grass, the merchant's decorations and things, trip hours, postcards, souvenirs, places, help, swaps); a copy of 63's `farm_json` with `achievements`; `farm_ach_claim(n, req)` (every star reached and unclaimed: 3, 5 or 10 gems and the level's task gold × the star, each its ledger line; trophies for Build at 10, 30 and 48 stars through `earn_item`, a fifth way to earn: `farm_achievement`); two counts kept by triggers (`ranch_help` from the log's brush, feed and wave rows, for the friend who did it; `together` from each trip together's landing), each filled in once from the rows there; 6c2's together index made again with ordinary nulls (two friends who went to the same place can both delete their accounts). Supabase's GitHub link runs it when main is pushed (after 72).
- `supabase/updates/update-74-farm-field-decos.sql`: **The farm's field decorations** (stage 7b1). `farm_field_deco_kinds` (the numbers model's rows: four spots round the field, path, arch, post caps and border, their first style each); `farm_field_decos` (the ones you have: gone with your account); `farm_farms.field_shown` (what each spot shows); `farm_field_deco_buy(deco, req)` (your level, farm gold through the ledger, once; shown at once) and `farm_field_deco_show(spot, deco, req)` (one you have of that spot, or none); copies of 73's `farm_json` and 60's `farm_visit_json` with them (a friend sees what's shown). Supabase's GitHub link runs it when main is pushed (after 73).
- `supabase/updates/update-75-farm-field-decos-2.sql`: **The field's decorations, the other eight** (stage 7b2). Only adds rows: each spot's second and third styles (crushed shells and red brick; a wisteria arch and a lantern arch; copper caps with weathervanes and little lanterns; lavender and tulips with daisies). Supabase's GitHub link runs it when main is pushed (after 74).
- `supabase/updates/update-76-farm-events.sql`: **The farm's events: Lunar New Year, the free side** (stage 7c1). `farm_events` (the calendar), `farm_event_steps` (ten steps of red lanterns), `farm_event_wares` (the stall), `farm_event_prices` (the event crops priced by your level); red lanterns a money of their own; the end's change into farm gold (`farm_event_settle`); the testers' own dates (`farm_event_overrides`).
- `supabase/updates/update-77-admin-money.sql`: **The Admin panel's money as much as you like** (the product owner). Up to 1,000,000,000,000,000 of farm gold, gems or acorns a gift (update 82: the admin's only).
- `supabase/updates/update-78-farm-event-premium.sql`: **Lunar New Year's premium side** (stage 7c2a; decision 0013). 300 earned gems, once an event; a premium reward on each even step (`farm_event_premium_steps`), claimed on its own; `farm_event_unlocks` (the premium plants and the coat, kept for good); `farm_coats`.
- `supabase/updates/update-79-farm-event-premium-2.sql`: **The premium side's paddock lanterns** (stage 7c2b). The sixth premium row: players can buy it from here; an event's paddock decoration waits for the paddock and is never the merchant's.
- `supabase/updates/update-80-farm-crops-6.sql`: **Grade 6's crops** (stage 7d). Only adds rows: nine crops for levels 71 to 85, two collections, the event crops' prices from level 71.
- `supabase/updates/update-81-farm-crops-7.sql`: **Grade 7's crops** (stage 7e). Only adds rows: ten crops for levels 86 to 100, two collections, the event crops' prices from level 86.
- `supabase/updates/update-82-admin-start-over.sql`: **The Admin panel's Start over** (the product owner) and stage 7's full review. `farm_start_over` (internal): a tester's own farm made new at level 1 with only a new farm's gold and seeds (every farm table with an `owner`, their open swaps and trip invites, the things their farm earned for Build; kept: whom they've blocked and what they did on friends' farms today); Lunar New Year on the calendar to 2036; a claim's name up to 60 letters; testers who aren't the admin back to 1,000,000 of money a gift.
- `supabase/updates/update-83-farm-year-animal.sql`: **The year's animal** (stage 7f). `farm_events.animal` and `thing` (each Lunar New Year's animal and its lantern for Build, filled in by the database from the year); the event's answer says them and the earlier years' lanterns you haven't; the last step also gives the year's lantern; the stall sells an earlier year's lantern (`farm_event_buy('zodiac:<event>')`, 150 red lanterns, once each); `farm_tester_event_year` for testers: Start it now with a year.
- `supabase/updates/update-84-lunar-dragon-fruit.sql`: **The Lunar dragon fruit tree** (its name; its model redesigned).
- `supabase/updates/update-85-farm-event-kinds.sql`: **Events of more than one kind** (stage 7g1, no change a player sees). `farm_event_kinds` (each kind's token money and words, the crop its token's gold follows, its premium side's rows and price); `moon_lanterns` a money; every event function reads its kind (`farm_act`, `farm_event_settle`, `farm_event_json`, `farm_event_buy`, `farm_event_premium_buy`, `farm_tester_event`, `farm_tester_event_year`); `farm_event_reset`; the Event place: another kind on or coming first, an ended one's step its own line; two endings at once each said.
- `supabase/updates/update-86-mid-autumn.sql`: **Mid-Autumn, the free side** (stage 7g2). Its kind (moon lanterns, the pomelos' gold); its calendar to 2036 (15 days round its full moon), each year's rabbit colour and lantern filled in by the database (`farm_events.colour`, twelve, 2027 jade); its crops (pomelos, osmanthus) and prices; its steps (step 10 the osmanthus border, the border's fifth style, and the year's rabbit lantern); its stall (a moon lantern post, earlier years' rabbit lanterns, never this year's).
- `supabase/updates/update-87-mid-autumn-premium.sql`: **Mid-Autumn's premium side** (stage 7g3). Only adds rows, and one fix: the Moonlit pomelo tree and the Moon palace osmanthus (their prices their twins'), the moonlight coat (an alpaca's), the paper moons (the paddock's, an event's own), the jade rabbit caps (the caps' fourth style), its six premium rows; `farm_event_current` puts a tester's own event first.
- `supabase/updates/update-89-farm-tidy-up.sql`: **the farm's tidy-up** (stage 7h). Running short of an event's money says its own word ("Not enough moon lanterns.", `farm_pay`); a coat for the wrong animal says "an alpaca" (`farm_animal_coat`); `farm_event_lantern_gold` (unused since 85) dropped; `farm_act` without two totals nothing read. Nothing a player has changes. After 88.
- `supabase/updates/update-88-event-stall-fixes.sql`: **the event stall's fixes** (the full review of stages 7f and 7g). Seeds bought at an event's stall cost their tokens' worth in farm gold (`farm_items.paid`), so the event's end gives back no more; an earlier year's lantern still yours free (its last step reached, not claimed) is never sold at the stall; another kind's waiting line counts its steps (`waiting`); an event kind's money is never gold, gems or acorns (a check). Two helpers (`farm_event_thing_waiting`, `farm_event_waiting_n`), copies of `farm_event_json` and `farm_event_buy`.
- `supabase/updates/update-57-farm-ranch-friends.sql`: **The Farm's friends on the ranch: brushing and feeding** (stage 5c1). `farm_animals.brushed_by` (a friend's waiting brush) and `boosted` (goods made after one); `farm_brushes` (who brushed which animal today: internal) and `farm_shares` (a helper's brushes and grass toward their shares: internal); `farm_brush` and `farm_feed_friend` (real friends only; the friend's ranch settled first; nothing taken from them; helping XP and a share made new; logged as help with its kind, so Thank you works); copies of 49's `farm_ranch_settle` (the brush used by the next good made) and `farm_visit_json` (what you've brushed today, your shares), 51's `farm_collect` (a good made after a brush rolled at 1 in 25) and 56's `farm_ranch_json` (each animal's brush: who only to the owner); the log's kinds. Needs update 56 first (it stops with a message when 56 isn't there); after running 49, 51 or 56 again, run this one again. Put the stage's page on main first (an older page calls ranch help "helped with your crops"). Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-56-farm-rare-looks.sql`: **The Farm's rare looks** (stage 5b3b). Six rare looks join the merchant's wares (`farm_ware_kinds` rows of kind `look`: the numbers model's), in the turn after the farm things; `farm_animals.look` (the ware's id; one of each a farm). Copies of 55's `farm_ware_had` (a look: an animal with it), `farm_ware_give` (a look: a young animal of its kind, beyond the 30; given twice: one; never without the paddock), `farm_ware_after` (the looks in the turn), `farm_merchant_buy` (a look: its acorns and its kind's farm gold, no goods; its answer names the animal) and `farm_merchant_ask`; 52's `farm_ranch_json` (each animal's look: friends see it); 49's `farm_buy_animal` (the 30 counts ordinary animals only). Needs update 55 first (it stops with a message when 55 isn't there); after running 49, 52 or 55 again, run this one again. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-55-earned-farm-wares.sql`: **The core's things earned by play and the Farm's wares** (decision 0012; stage 5b3a). The core: `earned` (the things earned by play each player has: read by its owner only) and `earn_item` (internal: only a feature's own server function calls it; its sources a fixed list, never a paid one). The farm: `farm_ware_kinds` (the six farm things for Build: the numbers model's rows), `farm_farms`' `merchant_ware`, `merchant_ware_next`, `merchant_ware_asked`, `merchant_ware_asked_visit`; `farm_ware_had`, `farm_ware_give`, `farm_ware_after`; copies of 53's `farm_merchant_open_at`, `farm_merchant_json_at` (the ware in fields of its own) and `farm_merchant_buy` (a ware: its acorns and eggs, once), `farm_merchant_ask` (ask for a ware next, once a visit), and a copy of 54's `farm_tester` (give a ware). Needs update 54 first (it stops with a message when 54 isn't there); after running 51, 52, 53 or 54 again, run this one again. Safe to run more than once. Choose "Run without RLS" if Supabase asks.
- `supabase/updates/update-54-farm-testers-grow.sql`: **The Farm: the testers' "Grow every plant now"** (stage M). A copy of 53's `farm_tester` with one more tool, `grow`: every crop on your field and big bed ripe now, each plot's own start moved back by what it had left (friends' picks and tricks with it); nothing else moves. Needs update 53 first (it stops with a message when 53 isn't there); after running 53 again, run this one again. Safe to run more than once. Choose "Run without RLS" if Supabase asks (it makes no table).
- `supabase/updates/update-53-farm-merchant-clock-testers.sql`: **The Farm: the merchant by the clock, the testers' panel** (stage M). **Put stage M's page on the live site (main) before running it**: the older page reads the merchant's days. The travelling merchant by the clock (`farm_farms`' `merchant_from`, `merchant_until`, `merchant_clock`, `merchant_seen`; `farm_merchant_gap` (12 to 72 hours from a hash), `farm_merchant_clock`; copies of 52's `farm_merchant_open`, `farm_merchant_json` and `farm_merchant_buy`: a visit two days, 10 minutes' grace for a buy); every farm with the paddock given a visit from now. The testers: `farm_testers` (the accounts named test1 and owner **the first time it runs**, by id; never again by name, so run it after both exist), `farm_is_tester`, `farm_tester` (level, give, merchant, time: refused to everyone else); a copy of 38's `farm_exchange` refusing a tester. After running update 38, 51 or 52 again, run this one again. Needs update 52 first (it stops with a message when 52 isn't there). Safe to run more than once. On a new project made from `setup.sql`, the testers are added before any account exists: add them by id by hand (`insert into farm_testers (user_id) values ('…')`). In the SQL editor, when Supabase asks about "a table without Row Level Security", choose "Run without RLS": the script turns it on for every table it makes.
- `supabase/updates/update-52-farm-decorations.sql`: **The Farm: the paddock's decorations** (stage 5b2). `farm_decoration_kinds` (the numbers model's six: read by signed-in players), `farm_decorations` (the ones each farm has: internal), `farm_farms`' `merchant_deco` and `merchant_deco_next` (each visit's decoration, fixed when it starts, and the next's), `farm_deco_after` (the turn); copies of 51's `farm_merchant_open`, `farm_merchant_json` (the visit's decoration and the next's in fields of their own, `deco` and `deco_next`, so a page from before 5b2 on the same database keeps working; `decos_left`) and `farm_merchant_buy` (a decoration: once, for its acorns and ordinary eggs or duck eggs), and 49's `farm_ranch_json` (the decorations had: friends see them); a farm already in a visit is given its decoration and the next. After running update 49 or 51 again, run this one again. Needs update 51 first. Safe to run more than once.
- `supabase/updates/update-51-farm-giants-merchant.sql`: **The Farm: long grass, giant goods, acorns and the travelling merchant** (stage 5b1). Long grass (a week's crop cut 3 times, for the trough); giant goods (each good collected 1 in 50, surely the 74th of a kind without one: a count per kind; 2 × its price; acorns by kind; the first a keepsake); acorns in the farm's wallet and ledger; fast fertiliser refused on grass; the travelling merchant by the days you open your farm (from the paddock: `farm_farms` gains its counter and each visit's fixed rare seed), `farm_merchant_buy` (a rare seed for acorns, one held at a time). Copies 49's `farm_get`, `farm_collect`, `farm_sell`, `farm_trough`, `farm_act` and `farm_json`: after running an earlier farm update again (38 to 49), run this one again. Needs update 50 first. Safe to run more than once.
- `supabase/updates/update-50-farm-ranch-room.sql`: **The Farm: sheep, cows, pigs, alpacas and room** (stage 5a2). Four more kinds of animal (sheep, cow, pig, alpaca: the numbers model's rows) and room for the paddock: `farm_buy_room` (a bigger shelter at level 18, a hay barn at 26, a second shelter at 34, each 2 more places, 10 at most; bought in order for farm gold; the ranch settled first; animals waiting in the meadow moved in, the oldest first; a played day). Needs update 49 first. It copies no earlier function, so running an earlier farm update again never undoes it. Safe to run more than once.
- `supabase/updates/update-49-farm-ranch.sql`: **The Farm: the ranch** (stage 5a1). A paddock beside the field (from level 15, for farm gold) with chickens (level 15: eggs) and ducks (17: duck eggs), each bought young, grown in 3 days, named from a list (never typed), one favourite, at most 30 a farm (4 in the paddock, the rest in a meadow); each grown one in the paddock turns the trough's grass into its goods while there's grass, kept till collected (one settle, the same sum as the page's `grow.js`, run before every change); grass a crop (once a day, cut 3 times, never sold, never lucky) put in the trough from the warehouse, or a bale bought; goods sold as produce; each kind of goods' first a keepsake. New tables `farm_animal_kinds`, `farm_ranch_names` (read by everyone signed in) and `farm_animals` (only through its functions); new columns on `farm_farms`. Needs update 48 first. Run it with 42 to 48, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 48), run this one again (it copies their functions and widens their checks, `not valid`).
- `supabase/updates/update-48-farm-special.sql`: **The Farm: special plants and the plant of the day** (stage S). Five special plants (grapes, the honey bush, marigolds, the clover patch, the lantern tree), each open from its level once its challenge is done (counted from that level), always on sale for farm gold, one planted at a time, harvested a day apart then done, its seed never refunded; their powers on the crops planted beside them (10% more fruit, 20% more XP, luckier; the lantern tree's seeds); a friend takes one gift from each (a seed of their grade's day crop, given by the game); the plant of the day at half price. Grapes stop being an ordinary crop. Needs update 47 first. Run it with 42 to 47, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 47), run this one again. (Update 45's two checks are now `not valid`, so 45 can run again with special plants planted.)
- `supabase/updates/update-46-farm-giants.sql`: **The Farm: the big bed and giant crops** (stage 4e). The big bed (from level 30, 3,300,000 farm gold: plot 100 on the server, never better soil) grows one giant at a time: a giant pumpkin, watermelon or sunflower, each a week, its seed bought with farm gold (one held at a time); its harvest is many of its base crop's fruit (no luck roll) and a keepsake; friends can't pick it or play tricks on it, but can help. Plots 0 to 23 and 100 allowed where 0 to 23 were; Tend all, Harvest all and Help all take 25. Needs update 45 first. Run it with 42 to 45, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 45), run this one again.
- `supabase/updates/update-45-farm-precious.sql`: **The Farm: precious crops** (stage 4d). Three magical crops (Dusk melon, Glass roses, Wishing berries) whose seeds are bought only with golden beans; friends can't pick them or play tricks on them; their first harvest is a keepsake in the Crop book; the Precious collection (2 beans back). The crops gain `special`, `beans`, `base`, `size` and `one` (special crops aren't for sale, so every list of seeds leaves them out). Needs update 44 first. Run it with 42 to 44, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 44), run this one again.
- `supabase/updates/update-44-farm-rare.sql`: **The Farm: rare seeds, golden crops, the crop book, collections** (stage 4c). A rare seed a week in the gems day's gift (waiting 4 weeks; none back-dated); rare crops (only their owner picks them; fruit ×2); golden 1 in 100 and every 20th (2 golden beans); a golden bean a week from level 40; collections. Needs update 43 first. Run it with 42 and 43, when the live site gets the farm's newest page. After running an earlier farm update again (38 to 43), run this one again.
- `supabase/updates/update-43-farm-crops-2.sql`: **The Farm: grades 2 and 3's crops** (stage 4b). Eighteen new crops for levels 11 to 40 (corn, roses, watermelon, squash, onions, blueberries, runner beans, peas, grapes (they crop 4 times), garlic, lilies, melon, sugar cane, peppers, raspberries, cucumbers, wheat, sweet potato): only their rows. Needs update 42 first. Run it with 42, when the live site gets the farm's newest page (they share the database: an older page has no pictures for these crops).
- `supabase/updates/update-42-farm-soil-luck.sql`: **The Farm: better soil, luck, fast fertiliser** (stage 4a). Each plot's soil upgraded one tier at a time with farm gold (Rich soil from level 20, then Dark loam, Golden soil, Blue and Purple crystal soil: more fruit, then quicker growing, more XP and luck; golden beans for the top two); lucky harvests (Plump and Glowing fruit sell for ×2 and ×3; Bountiful and Abundant give ×2 and ×3 the fruit); fast fertiliser for 5 gems a bag (4 hours off a crop, 3 a day). Needs update 41 first. Until it's run, the farm works as in 3c. **After running an earlier farm update (38 to 41) again, run this one again.** **The live site and the preview share this database**: once it's run, the live site needs the farm's newest page too (a lucky fruit would show wrongly in an older page's warehouse): run it when the live site is updated, at the product owner's go.
- `supabase/updates/update-41-farm-invites.sql`: **The Farm: inviting friends, a welcome back** (stage 3c). Invite a Sunrise friend who has no farm yet (once each, at most 20 waiting); they see who invited them when they open the farm; once they've played their farm on 3 days and you're real friends, a thank-you (2 bags of fertiliser and 10 gems, at most 5 in all). A welcome back after 14 days away, once a month (6 seeds and a bag of fertiliser). Needs update 40 first. Until it's run, the farm works as in 3b; invites and the welcome back don't show.
- `supabase/updates/update-40-farm-picking.sql`: **The Farm: picking, tricks, guard dogs** (stage 3b). Real friends (friends a day, both farms played) can pick a tenth of a ripe crop as soon as it's ripe (each friend once a crop, a crop picked 3 times at most; the owner always keeps 70%); tricks (weeds and bugs on a friend's young crop) between real friends, a weed and a bug once each a crop from each, at most 3 a crop; guard dogs (the first from main task 21, the others for farm gold, never gems). Needs update 39 first. Until it's run, friends' farms work as in stage 3a; picking, tricks and the settings don't show. **If update 41 is on the database, run update 41 again after running this one** (41 builds on 40's versions of the farm's functions). **Changed on 23 December 2026** (a weed and a bug from each friend on one crop; a crop you've picked marked Picked, one where a guard dog spotted you Spotted): if you ran update 40 before, run it again, then update 41 again.
- `supabase/updates/update-39-farm-friends.sql`: **The Farm's friends** (stage 3a): your friends' farms (the Friends place in the farm window), visiting and helping them (tending their crops: XP for you, 30 a day from friends' farms), your farm's log (who visited and helped, 7 days) and a Thank you for help. Every friend action is checked on the server: friends, not blocked either way, not restricted, and their home island not set to "Nobody can visit". It adds when a friendship was accepted (`friendships.accepted_at`; old ones: the day the request was sent) and counts the days each farm is played (for stage 3b's "real friends"). Needs update 38 first. Until it's run, World and your own farm work; the Friends place says friends' farms aren't ready on the server yet.
- `supabase/updates/update-38-farm.sql`: **The Farm** (docs/design/GARDEN_FARM_PRD.md): each person's farm (24 plots), its crops, farm gold and earned gems (a ledger nobody can write to directly), the Shop, levels, tasks and the day's gift, and changing farm gold into Sunrise coins (into update 31's coin ledger). It **replaces update 37's garden** (its tables go, with any test garden). Needs update 37 first (and update 31's coins). Until it's run, World works; the farm says it isn't ready on the server yet.
- `supabase/updates/update-37-garden.sql`: the first garden (replaced by update 38: run it only to then run 38).
- `supabase/updates/update-36-model-meshes.sql`: **Model Maker's Edit Mode**: a model's edited parts may be bigger (up to 250,000 bytes). Needs update 35 first.
- `supabase/updates/update-35-big-world-together.sql`: **Everyone in the big world**: anyone logged in can join the big world's live channels (one each square km), so the people near you see you move and wave (gestures only, no typing). Nothing is stored. Needs update 34 first. Until it's run, the big world works, but you won't see anyone in it.
- `supabase/updates/update-29-maker-together.sql`: **building a Maker game together**: an invite to build a game says it's a game, so saying yes opens Maker. Needs update 28 first.
- `supabase/updates/update-28-maker-sharing.sql`: **sharing Maker games with friends**: the shared version (copied by the server, rude words starred out), hearts, comments, remix (only if the maker allows it; the remix always says where it came from) and recently played. Only friends who haven't blocked each other can see a shared game. Needs update 27 first.
- `supabase/updates/update-27-maker.sql`: **Sunrise Maker** (Games → Make your own game). Saved drawings get a kind (`drawing` or `maker`); games are kept like drawings (only you, or people you share with, see them), have their own limit of 20 and don't show among your drawings. Needs update 26 first. Until it's run, Maker says it needs it.
- `supabase/updates/update-26-seasonal-frames.sql`: the **seasonal picture frames** (Christmas, Halloween, Easter, Valentine's, New Year) that a seasonal theme puts on your picture. Needs update 25 first. Without it the themes still work, just without the frame.
- `supabase/updates/update-25-stories-forward-later-status.sql`: **drawing stories**, **Forwarded** messages, **Send later** and **your status** (Online, Busy, Do not disturb). Needs update 24 first. After it, deploy the `send-notifications` function again (step 4d: open it, paste in the new `index.ts`, Deploy), so Do not disturb stops notifications and an @mention gets through a muted group.
- `supabase/updates/update-18-profiles-more.sql`: **more on profiles**: who can see your profile (everyone, friends of friends, only friends) and who can send you friend requests; a status line, a colour and a background (colours, or pictures like Night sky); "Online now" / "Seen 2 hours ago" for friends (with a switch to hide it); hearts on best art; games played and won; badges and friends you both have on profiles. Needs update 17 first. Until it's run, profiles work as before.

## 3. Connect Sunrise to your project

1. In the left menu, open **Project Settings**, then **Data API**, and copy
   the **Project URL**. It looks like `https://abcdefgh.supabase.co`.
2. Open **API Keys** and copy the **anon public** key. It's a long one
   starting with `eyJ`. (If you see a **publishable** key starting with
   `sb_publishable_`, that works too.)
3. Open `hello.html`, search for `SUPABASE_URL`, and paste both in between
   the quotes:

   ```js
   const SUPABASE_URL = "https://abcdefgh.supabase.co";
   const SUPABASE_KEY = "eyJhbGciOi...";
   ```

> ✅ These two are **meant** to be public. Anyone can see them in the
> page's code, and that's fine. What people can actually see or change is
> decided by the rules from step 2, which the database checks every time.
>
> ⛔ **Never** paste the **service_role** or **secret** key into Sunrise.
> That one skips all the rules.

## 4. Login settings

In the left menu, open **Authentication**.

1. **Sign In / Providers → Email:**
   - Turn **Confirm email** **off**. Sunrise accounts don't need an email,
     so there's nothing to confirm when you sign up. (Behind the scenes, an
     account without an email gets a pretend one like
     `sam@drawlab.invalid`, because Supabase needs one. `.invalid` addresses
     can never receive email.)
   - Turn **Secure email change** **off**. Otherwise adding a real email
     later would also need a "yes" from the pretend email, which can never
     arrive.
   - Keep **Email** itself turned **on**.
2. **Password settings** (on the same page, or under **Policies**): set the
   **minimum password length** to **8**, to match Sunrise.
3. **URL Configuration:**
   - **Site URL:** `https://sunriseonline.pages.dev/hello` (Sunrise's home)
   - **Redirect URLs:** add all of these:
     - `https://sunriseonline.pages.dev/**` (the new home, Cloudflare Pages)
     - `https://luffy2025.github.io/Learn-web/**` (the old address, GitHub
       Pages: it still works for people who already use it)
     - `http://localhost:8080/**`, for testing on your computer (not 8000: a printing program, C-Lodop, uses that port here)

   These are where the links in emails go (confirming an email, "forgot
   password", changing your email). Sunrise asks for the website you're on;
   Supabase only allows the ones in this list (anything else goes to the Site
   URL), so both websites have to be in it.

## 5. Put the website online

Sunrise is on two websites, both from the same repository, with the same
accounts and database:

- **Cloudflare Pages** (`https://sunriseonline.pages.dev/hello`): Sunrise's
  home, for everyone new. The QR code and Share link point here.
- **GitHub Pages** (`https://luffy2025.github.io/Learn-web/`): the old
  address. It keeps working for everyone who already uses it (and the app
  they installed from it). Only there, a note says where the new home is.

### Cloudflare Pages

1. In Cloudflare: **Workers & Pages → sunriseonline → Settings → Build**.
2. **Build command:** `sh tools/build-site.sh`
3. **Build output directory:** `site`
4. Every push to `main` builds and publishes it by itself.

The build puts only Sunrise's own files on the website (`hello.html`,
`index.html`, `sw.js`, the manifest, `css`, `js`, `icons` and `_headers`), so
the notes, the database setup, the tests and the tools (`docs/`, `supabase/`,
`tests/`, `tools/`) aren't on the website. Whole folders are copied
(`css`, `js`, `icons`), so new files in them need nothing. A new file or
folder at the top that the app uses needs adding to the script's `cp` lines:
if you forget, the build stops and says which file is missing (and
Cloudflare keeps showing the last good version). `_headers` adds safety rules (no
other website can show Sunrise in a frame; the camera and microphone only
for Sunrise).

Cloudflare sends any `….html` address on to the same address without
`.html` (`hello.html` → `hello`). Sunrise works with both, and its offline
helper (`sw.js`) keeps a copy it can show offline either way.

**Don't change** the manifest's `id`, `start_url` or `scope`, rename
`hello.html`, or move `sw.js`: the apps people installed (from either
website) depend on them.

### Changing Sunrise's address

Sunrise's address is in one place: `js/config.js` (`sunriseHome`). The QR
code, the poster, the Share link and the "new home" note all use it. To
change it:

1. Change `sunriseHome` in `js/config.js` (or, on Cloudflare only: **Settings
   → Variables and Secrets**, add `SUNRISE_HOME` with the new address; the
   build puts it in).
2. Add the new address to Supabase's **Redirect URLs** (step 4), and make it
   the **Site URL**.
3. (Optional) the notification function: `supabase secrets set
   SITE_URL=https://the-new-address/hello`.

When the GitHub repository goes private, the GitHub address stops working:
take `luffy2025.github.io` out of `sunriseOldHosts` in `js/config.js`, and
out of Supabase's Redirect URLs.

### GitHub Pages

1. Commit and push your changes, including the two keys from step 3.
2. On GitHub, open the **Learn-web** repository, then go to
   **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*,
   set **Branch** to `main` and `/ (root)`, then press **Save**.
4. After a minute or two, Sunrise is live at
   **https://luffy2025.github.io/Learn-web/**

Every time you push to `main`, the website updates by itself within a
couple of minutes.

## 6. Notifications (optional)

This lets Sunrise send an alert when someone messages you, even when
Sunrise is closed. It takes about 15 minutes. Do it after update 9.

It uses two **notification keys** (called "VAPID keys"): a public one, which
goes in Sunrise, and a **private** one, which only ever goes in Supabase's
secrets. Plus a **webhook secret**: a long password that stops anyone else
from making the server send alerts.

> ⛔ The private key and the webhook secret must **never** go in Sunrise's
> code, on GitHub, or in a chat. If one ever leaks, make new keys (everyone
> then has to press Turn on again).

**a. Make the keys**

1. In the Sunrise folder, double-click `tools/make-push-keys.html` (it opens
   in your browser and works without the internet: nothing is sent
   anywhere).
2. Press **Make new keys**. Keep the page open for the next steps.

**b. Put the public key in Sunrise**

1. Open `js/online/server.js`, find `PUSH_PUBLIC_KEY`, and paste key 1
   (VAPID_PUBLIC_KEY) between the quotes:

   ```js
   const PUSH_PUBLIC_KEY = "BOrj3n0H...";
   ```

**c. Add the secrets to Supabase**

1. In Supabase, open **Edge Functions** (left menu), then **Secrets**.
2. Add three secrets, with these names, pasting each value from the page:
   - `VAPID_PUBLIC_KEY`: key 1
   - `VAPID_PRIVATE_KEY`: key 2
   - `WEBHOOK_SECRET`: key 3
3. Press **Save**. Now you can close the key page. (Don't save keys 2 and 3
   anywhere else. If you lose them, just make new ones.)

**d. Make the function that sends the alerts**

1. Still in **Edge Functions**, press **Deploy a new function**, then
   **Via Editor**.
2. Name it exactly `send-notifications`.
3. Delete the example code. Open
   `supabase/functions/send-notifications/index.ts`, copy all of it and
   paste it in. Press **Deploy function**.
4. Open the function's **Details** (or **Settings**) and turn **off**
   **Verify JWT** (also called *Enforce JWT verification*), then save. (The
   webhook proves who it is with the webhook secret instead.)

**e. Call the function when a message is sent (a webhook)**

1. Open **Database → Webhooks** (on newer dashboards: **Integrations →
   Database Webhooks**). If asked, press **Enable webhooks**.
2. Press **Create a new hook**:
   - **Name:** `new-message-alert`
   - **Table:** `messages`
   - **Events:** tick **Insert** only
   - **Type:** *Supabase Edge Functions*, and pick `send-notifications`
     (method **POST**)
   - **HTTP Headers:** add one called `x-sunrise-secret`, with key 3
     (the webhook secret) as its value
3. Press **Create webhook**.

**f. Put it online and try it**

1. Commit and push (only the public key changed in the code).
2. On the website, open **Account → Notifications → Turn on**, and allow
   notifications when the browser asks. (iPhone and iPad: first add Sunrise
   to the Home Screen, open it from there, then turn them on.)
3. Close Sunrise, and have a friend send you a message. An alert should pop
   up within a few seconds. Tapping it opens the chat.

**g. Calls that ring when Sunrise is closed**

This makes a friend's call ring on your phone or computer (with Answer
and Decline) even when Sunrise is closed. It uses the same function and
the same webhook secret, so there are no new keys. Already did a to f
before? Just do this part.

1. **Update the function:** open **Edge Functions → send-notifications →
   Code** (or **Edit**). Delete all of the code, then copy all of
   `supabase/functions/send-notifications/index.ts` and paste it in. Press
   **Deploy**. Check **Verify JWT** is still **off**. (The Decline button on
   a call notification talks to this function straight from the phone,
   with a one-off pass instead of a login.)
2. **A second webhook**, for calls: **Database → Webhooks → Create a new
   hook**:
   - **Name:** `call-alert`
   - **Table:** `call_signals`
   - **Events:** tick **Insert** only
   - **Type:** *Supabase Edge Functions*, and pick `send-notifications`
     (method **POST**)
   - **HTTP Headers:** add `x-sunrise-secret`, with the same webhook secret
     (key 3) as the first webhook. You can copy it from the first one:
     open `new-message-alert` → **Edit** → **HTTP Headers**. (Copy and
     paste it straight across: don't save it anywhere else.)
3. Press **Create webhook**.
4. Try it: turn on notifications on your phone (Account → Notifications),
   close Sunrise, and have a friend call you from their 1-to-1 chat with
   you.

The logs (below) say `Rang 1` for a call that rang one device, `Missed 1`
when the caller hung up before you answered, `Stopped 1` when you
answered or declined (the other devices stop ringing), and `Nothing to do`
for the small "ways to connect" notes a call sends (that's normal: there
are a few of them for each call).

Not working? In Supabase, open **Edge Functions → send-notifications →
Logs**. Each message shows what happened: `Sent 1` is good; `Not allowed`
means the `x-sunrise-secret` header doesn't match `WEBHOOK_SECRET`;
`Nobody to tell` means nobody else in that chat has notifications on (or
they muted it).

---

## Good to know

- **Free plan limits:** 500 MB of database and 1 GB of file storage. Since update 12, drawings' pictures are files, so the database stays small and drawings take much less space. You can see how much you're using on the Supabase dashboard (Reports, or Storage). The Pro plan has 8 GB of database and 100 GB of files.
- **Paused projects:** free projects are paused after a week with nobody
  using them. If Sunrise says it can't reach the server, log in to
  supabase.com and press **Restore project**.
- **Emails:** Supabase's built-in email sender only sends a few emails an
  hour, for resetting passwords. That's fine for
  you and your friends. For lots of people you'd set up your own email
  sender, under **Authentication → Emails → SMTP Settings**.
- **Seeing your data:** **Table Editor** in Supabase shows every table. You
  can see everyone's data there because you own the project, so treat it
  as private.

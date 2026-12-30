# PROJECT.md: Drawing App Plan

This file records the plan for the app. The product owner makes the design
decisions. Anything marked **TO DECIDE** is waiting for the product owner's
answer..

_Last updated: 29 December 2026_

## Where we are now

- **Database updates run by themselves (since 25 December 2026).** Supabase's GitHub link runs every new update (from
  59 on, `supabase/migrations/`) when `main` gets it: nobody copies SQL into the dashboard any more. Older lines below
  that say "then run update NN" were written before it ([SETUP-ONLINE.md](SETUP-ONLINE.md), "Updates by themselves").

- **Newest (30 December 2026): Model Maker's Edit Mode, stage 3: loop cut, subdivide, bevel, snapping.** Three more tools in Edit Mode: **Loop cut** (Ctrl+R: a ring of new edges round a band of four-sided faces, how many cuts and where on its card), **Subdivide** (faces cut into smaller ones) and **Bevel** (Ctrl+B: edges rounded or flattened into a strip, its width and steps on the card; Shift+Ctrl+B cuts off a corner point). With **Snap to steps** on, moves go in 5 cm steps from where you start dragging. An edited part has a **Smooth angle** slider (which edges look sharp). Every tool checks the shape can't come apart, crack or turn inside out. No database update.
- **Before that (30 December 2026): Model Maker's Edit Mode, stage 2: shaping tools.** In Edit Mode, five new tools, each a button with words (and Blender's keys on a computer): **Extrude** (pull faces out or push them in, or grow a strip from an open edge), **Inset** (a smaller face inside, ringed by new faces), **Delete**, **Merge** (points into one) and **Fill** (close a hole). After Extrude or Inset a small card adjusts how far or how thick (and "each on its own"). A tool that would break the shape says why and changes nothing. On a phone the tool bars are rows that scroll sideways, and a phone on its side keeps room for the view. No database update.
- **Before that (30 December 2026): the farm's tidy-up (stage 7h, update 89).** Two server messages fixed ("Not enough moon lanterns.", never moon_lanterns; "The moonlight coat is for an alpaca."), and now shown to players (they saw "Something went wrong"); unused server code removed; 11 old farm picture sheets nobody used deleted (about 1.8 MB), and the sprite tool deletes old ones itself; the 28 event lanterns and things each one painted material (two tiny pictures: their colours softly shaded, the paper's glow) instead of 4 or 5 flat colours: one draw each, smaller files, their tray pictures and the 26 event banners made again.
- **Before that (29 December 2026): the full review of stages 7f and 7g (update 88).** Five fresh reviewers, no blocker; fixed: seeds bought at an event's stall come back at their tokens' worth (they gave more gold than the tokens kept), an earlier year's lantern still yours free never sold, the other event's Claim 44 px, a real Mid-Autumn harvest tested on the server, "an amber year", a tester's festival day, fuller pomelo crowns and a clearer moon palace. Build's tray shows the 28 event things from ready-made pictures (2 to 3 KB each, about 75 KB in all) instead of loading their 2.1 MB of models. See GARDEN_FARM_PRD.md, "Final review: stages 7f and 7g".
- **Before that (29 December 2026): Mid-Autumn's premium side (stage 7g3, update 87).** For 300 earned gems once an event, as Lunar New Year's: the Moonlit pomelo tree (glowing pale-blue pomelos like little moons, a jade rabbit at its foot) and the Moon palace osmanthus (gold on a silver tree under a floating moon palace), jade rabbit caps for the field's posts, a jade rabbit with its mortar for Build, a moonlight coat for an alpaca and paper moons for the paddock.
- **Before that (29 December 2026): Mid-Autumn, the second event (stage 7g2, update 86).** Each September or October, 15 days round the festival's full moon, from level 5: pomelos and osmanthus give moon lanterns; ten steps (step 10 an osmanthus border for the field and the year's rabbit lantern for Build, a new colour each year: 2027 jade); a stall with a moon lantern post and earlier years' rabbit lanterns; a dusk banner with a big full moon. Its premium side comes next (7g3).
- **Before that (29 December 2026): the year's animal (stage 7f, update 83).** Each Lunar New Year has its own animal (2027 the goat, 2028 the monkey: the twelve come round every 12 years): its own banner with that animal's festival lantern, a line saying the year, and the lantern for Build on step 10. A missed year's lantern is sold at the stall in later years (150 red lanterns, once each). Testers can try any year from the Admin panel.
- **Before that (29 December 2026): Start over in the Admin panel (update 82).** The farm's testers can start their own farm over: asked first, then a new farm at level 1 with only a new farm's gold and seeds (everything else on it goes, and the things it earned for Build). Another player's farm is never touched. With it, from stage 7's full review: Lunar New Year is on the calendar every year to 2036; the uncapped money is the admin's only (other testers 1,000,000 a gift); a locked Lunar New Year thing in Build opens the Event place, not the merchant; a model that fails to load is tried again; the farm's muted words read better in the dark theme.
- **Before that (29 December 2026): grades 6 and 7's crops (stages 7d and 7e).** Nineteen more crops on sale from level 71 to 100 (coconut to moonflowers; papaya and olives the product owner's picks), each its own model; four more collections in the Crop book; the event crops priced by the new grades.
- **Before that (29 December 2026): Lunar New Year (stages 7c1 and 7c2).** Each year for 15 days from Lunar New Year (from level 5): red lanterns from its own crops, ten steps of rewards, a stall, the end's red lanterns turned into farm gold. Its premium side, for 300 earned gems once an event: the dragon fruit tree and moon cake blossom, a red moon gate for your field, a lion dance lion for Build, the New Year coat for a sheep and red paper lanterns for the paddock (decision 0013). Gems never buy steps or speed.
- **Before that (29 December 2026): the field's other decorations (stage 7b2).** Each spot round your field has three styles now: crushed shell and red brick paths, a wisteria arch and a lantern arch, copper caps with tiny weathervanes and little lanterns, lavender and tulip-and-daisy borders. The lanterns glow brighter at night. Buy any style once you reach its level, in any order.
- **Before that (29 December 2026): decorating your field (stage 7b1).** The farm's Shop has a Field tab: decorations at fixed spots round your field, bought once with farm gold: a gravel path between the beds, a wooden arch over the back path, carved acorn caps on the corner posts and a marigold border. Try one on your field before buying; choose what each spot shows, or none. They show in the farm window and on your island in 3D, and friends see them. Three more styles for each spot come next (7b2).
- **Before that (28 December 2026): achievements (stage 7a).** The farm's Tasks place has a new Achievements tab: 24 long goals in six groups (fields, growing, luck, ranch, trips, friends), each with three stars, counted since your farm began (harvests of crops of half an hour or more, daily tasks, lucky harvests, goods, trip hours, postcards, helping friends and more; nothing a one-minute crop can pump). Each star pays 3, 5 or 10 gems and some farm gold. Three trophies for Build come with the stars: bronze at 10, silver at 30, gold at 48, each its own model made in Blender.
- **Before that (27 December 2026): grade 5's crops (stage 6d).** Nine new crops for levels 56 to 70: ginger, peaches, pomegranate, figs, kiwi fruit, cherries, orchids, taro and mango, each with its own 3D model and picture (five young fruit trees, each a different shape), and two new collections: Orchard (20 gems) and Sunny garden (a golden bean). Update 72 runs by Supabase's GitHub link.
- **Before that (27 December 2026): trips together (stage 6c2).** When you send your pet overnight or for a day, you can invite a real friend's pet. Your own trip is the same as alone; if the place is open to your friend, they can join for free in the first part of the trip, and their pet comes home with yours. You get one and a half times the trip's gold; they get half a trip's gold and half the chance of a rare seed. You both get a postcard of your two pets at that place (a seventh tile in the album). Update 71 runs by Supabase's GitHub link.
- **Before that (27 December 2026): the farm audit's fixes, part 2 (stage F2).** Each newer animal earns more than the one before, a day and a grass. A bale of grass costs 50,000. You buy an animal (or a rare look) only when there's room in your paddock, and you can let an animal go (its goods collected first). A friend's bug now eats a little of a crop's fruit while it's left (never more than a tenth) instead of slowing it; weeds still slow. Whoever pulls a weed or bug, or waves off mosquitoes, first gets the whole reward, the owner or any friend (a smaller reward for everyone). Grapes have a power: crops beside them pay 10% more in farm gold. Update 70 runs by Supabase's GitHub link.
- **Before that (27 December 2026): the farm audit's fixes, part 1 (stage F1).** Islands are always open to your friends (no more "Nobody": to keep someone away, unfriend or block them; islands that were closed are open, and their owners are told once). The travelling merchant sells rare seeds however many you hold; a rare seed that can't be planted is never given, and any held are now ordinary seeds. The golden promise counts rare harvests, the number the Crop book shows. Sell all sells only crops, and asks first. Spare postcards can be sold for a little farm gold (never the last copy). The guard dog's words say friends pick as soon as crops are ripe. The Admin warns before a gift a player can't take yet. Update 69 runs by Supabase's GitHub link.
- **Before that (26 December 2026): the Farm's stage 6t: travel food.** No more packing a bag of snacks: a pet trip takes travel berries, a berry for each 2 hours away (a day trip 10). They grow from a seed only the travelling merchant sells, one each visit (a missed visit's waits for the next), 20 berries a seed whatever the soil or luck; friends can pick them; they're never sold. A trip now brings back some farm gold, and sometimes a rare seed (about 1 in 5 day trips, never more than 10 day trips in a row without one). What a trip finds changed too (the product owner's rule): each trip goes to one random open place and everything comes from there: a random one of its six postcards till all are found (a copy becomes a spare for swapping), then one of its souvenirs each visit, then its seeds or a spare. Nothing arrives while the pet's away: everything it brought is listed once when it's home. Update 68 runs by Supabase's GitHub link when it goes to main.
- **Before that (26 December 2026): the Farm's stage 6c1: swapping spare postcards with friends.** Once your pet has found every postcard it can reach, its trips bring spare copies; now you can swap them, one for one, with a real friend (friends a day, both playing their farms). In Trips, a new Swaps tab: a friend's spares (only those; the ones you don't have marked "new for you") and yours; choose one of each and Offer. They View both cards, then Swap or No. A friend further along can swap you a postcard from a place above your level: the album shows it as a peek, and that place's 10 gems come when you reach it. One offer to each friend at a time; it lapses by itself after 3 days; after a no, that pair can't be offered again; you can turn off offers from one friend (they aren't told). A dot on Trips says an offer's waiting; nothing else calls you. Update 67 runs by Supabase's GitHub link when it goes to main.
- **Before that (26 December 2026): the Farm's stage 6b2: travel crops.** Each trip place has its own crop, its seeds only from your pet's trips: sea kale (Pebble Bay), cloudberries (Snowcap Village), bluebells (Bluebell Valley), cape gooseberries (Lantern Market), wasabi (Mossy Bridge), flax (Windmill Hill), passion fruit (Coral Cove) and prickly pears (Starry Dunes). Once a place's postcards are found, trips bring packets of its seeds (one seed a packet, the place you've had fewest of first), and still a spare postcard every 4th time (for swapping with friends later). A travel crop grows in a day and always sells for more than the best daily crop you can grow at your level, so even Pebble Bay's is worth planting at level 50. In the Crop book a Travel crops row; a new collection, Travellers' garden (all eight grown: a golden bean). Update 66 runs by Supabase's GitHub link when it goes to main.
- **Before that (25 December 2026): the Farm's stage 6b1: souvenirs from pet trips (for review).** Once your pet has found all six of a place's postcards, it starts bringing that place's souvenirs: three little keepsakes for a new shelf in the album (a jar of sea glass, a snow globe, a paper lantern…), then one decoration for your island, unlocked in Build under Outdoors, Garden (a little lighthouse, a wooden sled, a wheelbarrow of bluebells, a lantern post, a mossy stone lantern, a garden windmill, a beach hammock, a brass telescope). The first comes right after the last postcards, then about one a week of once-a-day trips, one place at a time; a souvenir always comes home with your pet (never by mail). Also: the Trips tabs readable (the Shop's look), the pet's picture on a soft purple round, and your farm drawn on your island even when its first read fails (tried again by itself). Update 65 runs by Supabase's GitHub link when it goes to main.
- **Before that (25 December 2026): the Farm's stage 6a2: the other six places for pet trips (for review).** Your pet can now travel to six more storybook places, each opening at its level: Bluebell Valley (15), Lantern Market (20), Mossy Bridge (25), Windmill Hill (30), Coral Cove (40) and Starry Dunes (50), each with six postcards painted with your own pet in them (48 in all). The album shows a place above your level as one line ("Bluebell Valley: opens at level 15"). Update 64 runs by itself when `main` gets this page (Supabase's GitHub link).
- **Before that (25 December 2026): the Farm's stage 6a1: pet trips and the album (for review).** From level 10, a new place in the farm window, **Trips**: your pet (the cat, dog or bunny in Your look) goes travelling with a bag of snacks packed from your warehouse (it fills itself from what you have most of; − and + to change it): back in a couple of hours, overnight or once a day. While it's away it doesn't follow you anywhere in World, and friends don't see it. It's home by itself at its back time; opening the farm shows a card of what it brought: a postcard for every 10 hours away (a long trip sends its first one while it's still away), each a painted picture of a storybook place with your own pet in it, never a repeat till you've found them all; a place's set found gives 10 gems. The first two places: Pebble Bay and Snowcap Village. Update 63 runs by itself when `main` gets this page (Supabase's GitHub link).
- **Before that (25 December 2026): the Farm's stage 5d: grade 4's crops (for review).** Eight new crops for levels 41 to 55, each with its own 3D model and picture: rice (41), cotton (42), pineapple (43), avocado (44: a small young tree), eggplant (45), lavender (47), leeks (48) and asparagus (52), and two collections for them: Warm fields (rice, cotton, pineapple, avocado: 20 gems) and Market stall (eggplant, lavender, leeks, asparagus: a golden bean). Put this page on main first, then run `supabase/updates/update-62-farm-crops-4.sql` (after 61).
- **Before that (25 December 2026): the Farm's stage 5c3: mosquitoes that reward both (for review).** A real friend can put a cloud of mosquitoes (the Shop's Tricks part, priced as a weed) on one of your grown animals in the paddock. Wave it off in time (a quarter of the animal's goods time: a chicken's 15 minutes) and it never slows; after that the animal eats and makes goods at half pace till you wave it off or its time is up. Waving it off, in time or late, gives you XP and farm gold; a friend can wave it off for you (they get a tenth); the sender gets a little too. One cloud an animal between collects. The animal's card says it, with a little cloud picture, and in 3D a cloud floats beside it: tap it to wave them off. A trick bought cheap at a low level never makes gold sent later (each bag keeps the price paid). Put this page on main first, then run `supabase/updates/update-61-farm-mosquitoes.sql` (after 59 and 60).
- **Before that (25 December 2026): the Farm's stage P: picking every plant, and guard berries (for review).** A real friend can now pick from every ripe crop: rare crops (their rare fruit), precious crops, giants in the big bed, special plants, grass (with a paddock) and guard berries, by the same rules (a tenth, at most 3 friends, you keep 70%). A giant's harvest is now its own fruit (a giant pumpkin gives giant pumpkins, at a pumpkin's price). Crops already growing when update 60 runs keep the old rule till they're harvested. **Guard berries**: a bush from level 8 (the Shop's Rare tab, one seed a day, as many bushes as seeds), 3 crops of 4 berries, never sold; the Guard tool puts berries on one of your crops, each an hour friends can't pick it once it's ripe; friends see only "Guarded". Put this page on main first, then run `supabase/updates/update-60-farm-pick-all-guard.sql` (after 59).
- **Before that (25 December 2026): the admin panel and big messages (stage A, for review).** The farm window's Testing place is now **Admin** (the Admin panel). For Sunrise's admin (the account named owner) a row at its top chooses who: **Me** (your own farm, as before), **Username** (one player) or **Everyone**. For a player or everyone only what adds: gifts (money, items, decorations, Build things, rare animals), a level up (each level's rewards paid) and the merchant here; each is asked first, and arrives like mail when that player next opens their farm, with a card "A gift from Sunrise" (30 days; Take back until then). A **big message** (up to 300 letters) shows once in a big window, "A message from Sunrise", when the player is free (never mid-game or mid-call), within 7 days. Every use of the panel is recorded for a year. test1 keeps Me only. Put this page on main first, then run update 58 (if not yet), then `supabase/updates/update-59-admin-panel-messages.sql`.
- **Before that (25 December 2026): the Farm's stage 5c2: weeds and bugs that reward both (for review).** Putting a weed or bug on a real friend's crop gives you a little XP and farm gold; pulling one off your own crop gives you XP and farm gold (in time or late); a friend who pulls it for you gets a little too. One left past a quarter of the crop's growing time slows that crop to half speed till it's pulled (at most three quarters of its time); nothing is lost at harvest for a trick any more. Put this page on main first, then run `supabase/updates/update-58-farm-tricks-reward.sql`.
- **Before that (24 December 2026): the Farm's stage 5c1: friends on the ranch, brushing and feeding.** A real friend (friends a day, both played) can brush each grown animal in your paddock once a day: the next good it makes has a 1 in 25 chance of coming out giant (1 in 50 without), said plainly; and put their own grass in your trough. Nothing is taken from you; the helper gets a little XP and a share made new (one of a kind's goods every 20 brushes of it, a thank-you egg every 10 grass). Your log says who helped, with Thank you. Put this page on main first, then run `supabase/updates/update-57-farm-ranch-friends.sql`.
- **Before that (24 December 2026): the Farm's stage 5b3b: the rare looks.** The travelling merchant now also brings rare animals in its turn, after the farm things: a speckled hen, a blue duck, a black sheep, a ginger cow, a spotted pig and a chocolate alpaca, each bought once for acorns and its kind's own farm-gold price. It's a young animal of that kind with its own colouring, the same goods at the same pace, beyond your 30 animals (36 at most); your friends see it. Run `supabase/updates/update-56-farm-rare-looks.sql` after 55.
- **Before that (24 December 2026): things earned by play, and the Farm's stage 5b3a: six farm things for Build.** The travelling merchant now also brings one farm thing for Build each visit (a straw beehive, a farm sign, a hay cart, a dovecote, a stone well, a garden wind pump), bought once for acorns and eggs or duck eggs; you can see the whole turn and ask for one to come next. In Build they show locked, saying where to get them, until you have them; never for Sunrise coins (decision 0012). Run `supabase/updates/update-55-earned-farm-wares.sql` after 54.
- **Before that (24 December 2026): the Farm, stage M: the merchant at random times, the testers' panel.** The travelling merchant now comes by the clock: each visit lasts two days, the next 12 to 72 hours after it goes, never straight after, no countdown. The farm's testers (the accounts test1 and owner) have a Testing place beside the Crop book to set their level, give themselves money and things, bring or send away the merchant and move time on; their farms can't exchange into Sunrise coins. Put this page on main first, then run `supabase/updates/update-53-farm-merchant-clock-testers.sql`.
- **Before that (24 December 2026): the Farm, stage 5b2: the paddock's decorations.** Six decorations for the paddock, looks only: a flower box, a water tub for the ducks, a bench, bunting, a scarecrow and a weathervane, each opening at an animal's level and bought once from the travelling merchant for acorns and eggs or duck eggs. The merchant brings one you haven't got each visit, in turn. They show in the paddock in 3D (one shape with its huts: no extra cost to draw) and in the Ranch view, and friends see them. Run `supabase/updates/update-52-farm-decorations.sql` after 51.
- **Before that (24 December 2026): the Farm, stage 5b1: long grass, giant goods, acorns and the travelling merchant.** Long grass (a week's crop cut 3 times) lets players who come less often run a ranch too. Now and then a collected good is giant (each good 1 in 50; the 74th of a kind without one always is; the odds shown): it sells for twice its good and gives acorns, a money of their own only earned this way. The travelling merchant comes on 2 of every 3 days you open your farm (a Merchant tab in the Shop) and sells a rare seed for acorns, one held at a time. Fast fertiliser no longer works on grass. Run `supabase/updates/update-51-farm-giants-merchant.sql` after 50.
- **Newest (24 December 2026): the Farm, stage 5a2: sheep, cows, pigs, alpacas and room (for review).** Four more animals for the ranch, small and cute like the chickens and ducks: sheep (level 20: wool), cows (24: milk), pigs (28: truffles) and alpacas (32: fleece), each with its own way of moving and its own soft sound. Room for the paddock in the Shop's Ranch tab: a bigger shelter (level 18), a hay barn (26) and a second shelter (34), each 2 more places (10 at most) that you see in the paddock; animals waiting in the meadow move in. Goods ready show as little bubbles over the animals in 3D. Run `supabase/updates/update-50-farm-ranch-room.sql` after 49.
- **Newest (24 December 2026): the Farm, stage 5a1: the ranch (for review).** From level 15 a paddock beside your field (bought in the Shop's new Ranch tab) where chickens (level 15: eggs) and ducks (level 17: duck eggs) live: bought young, grown in 3 days, named from a list, one favourite, never sold, never sick, never lost. Each grown one in the paddock turns the trough's grass into eggs at its own pace while there's grass, kept till you collect them (in the Ranch view, or a tap on the animal in 3D); a fifth lives happily in a meadow (swap any time). Grass is a crop you grow on your field (once a day, cut 3 times; its seeds once you have the paddock), put in the trough; a bale of grass can be bought for when you forgot. The Ranch view shows the paddock, the trough's words and a card for each animal; never "hungry". Sheep, cows, pigs and alpacas come in stage 5a2. Run `supabase/updates/update-49-farm-ranch.sql` with 42 to 48.
- **Newest (24 December 2026): the Farm, stage S3: marigolds, the clover patch and the lantern tree (for review).** The last three special plants, each with its own model: marigolds (from level 35, after growing 6 kinds of crop: the crops beside them give 20% more XP, said at their harvest), the clover patch (from level 50, after 5 lucky harvests: the crops beside it are lucky 1.5 times as often, with sparkles over it in 3D) and the lantern tree (from level 65, after 200 harvests: each harvest also gives 3 seeds; its lanterns glow at night). Needs update 48 (already holds them).
- **Newest (24 December 2026): the Farm, stage S2: special plants and the plant of the day (for review).** Rare plants that crop again and again, each special in its own way: grapes (from level 10, after harvesting 20 crops: their fruit sells for more) and the honey bush (from level 20, after 60 crops: the crops you plant beside it give 10% more fruit, with bees about it in 3D). Each opens once its challenge is done (its progress shown in the Shop's Rare tab), is always on sale for farm gold (never discounted), one of each planted at a time, harvested a day apart (4 or 6 crops), then done; its seed never comes back if dug up; friends can't pick it or play tricks on it, but each friend visiting takes one small gift from it (a seed, given by the game). The plant of the day: one ordinary crop at half price, shown at the top of the Seeds tab. Marigolds, the clover patch and the lantern tree come in stage S3 (their server rules are already in). Run `supabase/updates/update-48-farm-special.sql` with 42 to 47.
- **Newest (23 December 2026): the Farm, stage S1: the Shop's tabs and cards (for review).** The farm's Shop has four tabs: Seeds (a grid of crop cards with each crop's picture, grade, time, price and how many you have; your open crops, then the next 4 locked with a padlock and their level; tap a card to buy 1, 5 or 10), Pets (your guard dogs, moved from the Friends place), Items (land, better soil, fast fertiliser, the big bed and giant seeds, weeds and bugs) and Rare (precious seeds; special plants come next). Every link into the Shop opens its own tab (a plot for sale opens Items, the hotbar's Buy seeds opens Seeds). The Crop book's tiles take the arrow keys too. No database update.
- **Before (23 December 2026): the Farm, stage L: no daily limits.** Things are limited by how many you have, never by days: fast fertiliser as many bags as you have; tending and helping friends give XP for every problem fixed; weeds and bugs for tricks are bought in the Shop's new Tricks part with farm gold (priced by level, once you have a real friend; "A joke on a friend: they'll see it was you"), used from your bag (the tools show how many: "Put a weed × 4"), only on crops that grow half an hour or more, never giving anyone XP. Your farm's log puts a friend's tricks on one day on one line ("6 weeds, 6 bugs") with Block beside it. Changing farm gold into Sunrise coins keeps its daily room. **Database update 47** (with 42 to 46, when the live site gets the farm's newest page).
- **Before (23 December 2026): the Farm, stage 4e: the big bed and giant crops.** From level 30 the Shop sells the big bed (3,300,000 farm gold) when there's room beside your field: a raised timber bed put down there by itself, that nobody can walk onto. It grows one giant at a time, a week each: a giant pumpkin (level 30), giant watermelon (36) or a 4 m giant sunflower (45), their seeds for farm gold, one held at a time. In the farm window, Field / Big bed; the giant grows a little every day ("1.8 m tall, ripe Saturday"); its harvest is a heap of its crop's fruit (a giant pumpkin gives 253 pumpkins), shown as a pile on the bed, a keepsake in the Crop book, and See it; a tap on your own ripe giant on the island harvests it too. Friends can help it but can't pick it or play tricks. **Database update 46** (with 42 to 45, when the live site gets the farm's newest page).
- **Before (23 December 2026): the Farm, stage 4d: precious crops.** Three magical crops of Sunrise's own: Dusk melon (a lilac melon with silver crescents that glow at night, from level 40), Glass roses (petals painted like glass, from 50) and Wishing berries (silver star-shaped berries on a willow arch, cropping 3 times, from 60). Their seeds are bought only with golden beans in the Shop's Precious part, asked first ("You'll have 3 left. Golden beans also make Blue and Purple crystal soil"); friends can't pick them or play tricks on them; their first harvest is a keepsake on the Crop book's shelf, with a Precious row of tiles and a Precious collection (2 beans back). In the hotbar by your field they come last, with a star. **Database update 45** (with 42 to 44, when the live site gets the farm's newest page).
- **Before (23 December 2026): the Farm, stage H: planting from the hotbar.** By your field the hotbar turns into your seeds, each the ripe crop's 3D model; hold one and tap a plot on the 3D field to plant it.
- **Before (23 December 2026): the Farm, stage 4c: rare seeds, golden crops, the crop book, collections (for review).** Each week's gems gift brings a rare seed (it waits 4 weeks) of a crop you know, by turn; a rare crop shimmers, only its owner picks it, and its fruit sells for twice as much. It turns golden 1 in 100 (and every 20th rare crop without one always does): rolled when planted, shown once ripe, 2 golden beans; from level 40 a golden bean a week too. The Crop book: every crop you've grown, the luck you've found, how luck works, and collections with small rewards (none needs a golden crop). Nothing is bought with gems. **Database update 44** (with 42 and 43, when the live site is updated too).
- **Before (23 December 2026): the Farm, stage 4b: grades 2 and 3's crops.** Eighteen new crops for levels 11 to 40, each its own model and picture: corn, roses, watermelon, squash, onions, blueberries, runner beans, peas, grapes on a frame (they crop 4 times: the vine stays standing between its crops, which the plot says: "crop 2 of 4"), garlic, lilies, melon, sugar cane, peppers, raspberries, cucumbers, wheat, sweet potato. In 3D the crops that stood on their own mound, and the new ones, stand on one shared mound, and only plants 30 cm or taller cast a shadow (a field of 22 different crops stays within a phone's draw calls); grapes between their crops show the vine alone. The Shop shows the seeds open to you and the next 3. **Database update 43** (with 42, when the live site is updated too).
- **Before (23 December 2026): the Farm, stage 4a: better soil, luck, fast fertiliser.** In the Shop, Better soil: each plot's soil upgraded one tier at a time for farm gold, every plot to Rich soil (from level 20) before any gets Dark loam, then Golden, Blue and Purple crystal soil; more fruit, then quicker growing, more XP and more luck; each soil its own colour on the field and in 3D. Lucky harvests (crops of half an hour or more, about 1 in 12): Plump and Glowing fruit (★, ★★) sell for twice and three times as much; Bountiful and Abundant are a double and triple harvest; one calm card with its odds. Fast fertiliser: 5 gems a bag in the Shop's Gems, its own tool, one crop at a time, asked first with the new ripe time; 4 hours off, at most 3 a day (no daily cap since stage L). Nothing bought with gems is random or changes a chance. **Database update 42** (run when the live site is updated too: they share the database).
- **Before (22 December 2026): the Farm, stage 3c: inviting, a welcome back, the Farm card.** The Dashboard has a Farm card beside My World's: it opens your farm without opening World. In the Friends place, friends who haven't a farm yet are listed with Invite (they see "Sam invited you to the farm" when they open it; nothing else tells them); once they've played their farm on 3 days, a thank-you: 2 bags of fertiliser and 10 gems (at most 5). Away 14 days or more: a welcome back gift, once a month. **Database update 41.**
- **Before (22 December 2026): the Farm, stage 3b: picking, tricks, guard dogs.** Real friends (friends a day, both farms played) can pick a tenth of a friend's ripe crop as soon as it's ripe: the owner always keeps 70%. Each friend picks a crop once, and a crop is picked 3 times at most (per plant, not per day). Tricks (a weed or bug on a friend's young crop, for them to tend: no XP for anyone) between real friends, a weed and a bug once each a crop from each, at most 3 a crop: a game feature nobody turns off (no switch). Weeds and bugs show on the crop as a little weed and a little ladybird; a pick rises from its plot with a card, and the plot then says Picked. Guard dogs: the first from the main task "Have 15 plots", two more for farm gold (never gems); fed, one may catch a picker, who gives the owner a tenth of the pick's worth. Block and Report beside every friend and log entry. **Database update 40** (changed 23 December 2026: run update 40 again, then update 41 again).
- **Before (22 December 2026): the Farm, stage 3a: friends' farms.** The farm window has a Friends place: your Sunrise friends who have a farm, with a "Needs a hand" sign when their crops need tending. Visit one to see their field (their name and level, never their money or warehouse) and help: tap a crop that needs a hand, or Help all, to fix its weeds, bugs and dry patches (you get the XP, up to 30 a day from friends' farms; their crop keeps its fruit). Your farm's log shows who visited and helped this week, with a Thank you for help. On a friend's home island in World their field shows their plants, and the Garden button opens their farm. A child whose island is set to "Nobody can visit" has a closed farm too. **Database update 39.**
- **Before (22 December 2026): the Farm, stage 2c.** The farm window now shows your field slantwise, as it stands by your cottage: four timber beds of tilled soil on a patch of grass, each plot a diamond, each crop standing on its plot (drawn bigger than life, so a ripe one fills it), with its time left ("2h", "12m") or Ripe, a need's badge, a price tag or a padlock on it; the plot you're on is outlined and named under the field. On a phone the plots are small diamonds (about 54 × 36 px: the product owner's choice), with safeguards: a held tool acts when your finger lifts, digging always asks first, a drag takes a plot only near its middle. On a phone on its side the field sits beside everything else. No database update.
- **Before (22 December 2026): the Farm, stage 2b.** Your farm now stands in 3D beside your cottage: four timber beds of 2 × 3 plots (0.8 m each) with paths you can walk between, each plot's crop drawn as it grows (a seed mound, a sprout, the crop smaller, then ripe; a tended crop wiggles), straw on the plots you haven't bought. It's put down for you the first time (trees, rocks and flowers in its way move aside) and put back if it's ever gone; in Build you can move and turn it but not copy or delete it. Three new crops in the Shop: cress, spring onions and strawberries. **Run database update 38 again** (it adds `farm_mine` and puts the three crops on sale).
- **Before (22 December 2026): the Farm, stage 2a.** On your home island the Garden button opens your farm, played in a 2D window: 24 plots (6 to start), crops that grow by the clock while you're away (radish, potato, carrot, sunflowers, cabbage, lettuce, pumpkin, tomato, tulips), weeds, bugs and dry patches to tend, harvesting into the warehouse, selling for farm gold, seeds and land in the Shop, levels, the main task and daily tasks (they wait a week), the day's gift, gems (earned, for later) and changing farm gold into Sunrise coins (within a room that saves up a week). Stage 1's walk-up garden and its hotbar are gone (the hotbar is props again). The plan: docs/design/GARDEN_FARM_PRD.md. **Database update 38** (it replaces update 37's garden).
- **World's code rearranged, stages 2 to 5 (nothing you can see changes).** Every place in World is a map description (`js/world/maps/`) and every trip goes one way (`game.go`); every part of World's screen is a feature in its own folder (`js/world/features/`: build, coins, home, together, map, look, island look, pets, photo, vehicles, your things, Model Maker, adventures); the screen's logic is the core's (`core/screen.js`); the land, drawing and people code in `land/`, `render/`, `people/`; all of World type-checked; `npm run check` also checks the screen, the land, the import map and the old files' loads. The tests: faster and steadier (`-parallel 1` is really one at a time), and TESTING.md's "Testing effectively" and REVIEWS.md (the review standard). No database update.
- **World's code rearranged, stage 1 (nothing you can see changes).** Sunrise World is being rearranged into a core (the main control) with features that plug into it and maps as descriptions ([WORLD-ARCHITECTURE.md](WORLD-ARCHITECTURE.md); the plan: [design/WORLD_REDESIGN_PRD.md](design/WORLD_REDESIGN_PRD.md), its tasks and board: [design/WORLD_REDESIGN_TASKS.md](design/WORLD_REDESIGN_TASKS.md)). Stage 1: the core (`js/world/core/`: the game, events, the screen's slots, saving, this device's choices, coins and what you own, the old names), shared helpers (`js/world/util/`), `js/world/main.js`; `npm run check` also checks World's layers and the core. How work is done from now on: [PROCESS.md](PROCESS.md). No database update.
- **Newest (20 February 2027): The island maker (for review).** My Land's own generation rules (docs/SUNRISE_MY_LAND_GENERATION_RULES.md; the big world keeps docs/SUNRISE_NATURE_GENERATION.md) have their own island maker: a gentle meadow island from a seed, with room to build (two or three open clearings, paths to them, to the beach and the pond), woods in pockets, one little pond, every island checked before it's shown. Try it in World → ⋮ → New island preview (nothing saved; ⋮ → Island report shows its checks and maps; Another island). Nobody's island changes: new people still get the old one until the product owner approves the new one. No database update.
- **More land on your island (19 February 2027).** Your island is mostly land now: one little pond with grassy banks (no river, no lakes), the coast further out, and a soft sandy shoreline instead of zig-zag squares. Water anywhere on a piece saved before this (even a pond you painted) is land again, as the product owner asked; water you paint from now on stays. No database update.
- **Lighter to draw (18 February 2027).** About a third fewer things to draw and a quarter fewer triangles with the garden, the same look: the grass counted properly, lanterns and Build pieces joined, nothing drawn out of sight, trees and plants of a kind drawn together. No database update.
- **The example garden on your land (17 February 2027).** World ⋮ → Add the example garden puts the Nature preview's garden round your cottage: stone paths, a fountain courtyard, a seating terrace, a dining pergola, flower beds, lanterns, climbing roses. Anything you built stays (the garden goes round it); Undo in Build takes it away. The rock waterfall is bigger, about 2 m, and stands in the water. No database update.
- **Garden furniture and warm windows (16 February 2027).** Build → Outdoors has a garden table, chairs and a bench in warm wood with sage cushions, climbing roses on a trellis and a lavender pot. At sunset and night the cottage's and houses' windows glow warm. The Nature preview's garden has a dining set under its pergola. No database update.
- **A garden to look at (15 February 2027).** World ⋮ → Nature preview now has a whole garden round its cottage, like the design picture: a rose arch, a curving stone path, a fountain courtyard, a raised terrace with stone walls and benches, a dining pergola by the pond with its waterfall, flower beds and lanterns. It shows in My Land's warm look. Build → Outdoors has the Garden pergola and Stone garden wall. No database update.
- **The pond (14 February 2027).** Your island's pond has grassy banks, a soft shoreline, a little rock waterfall, rounded rocks, reeds and lily pads (some with water lilies) that bob on the water. Build → Nature has Lily pads, Water lilies and Rock waterfall. No database update.
- **Flower beds (13 February 2027).** Build → Nature has three flower beds (Cottage, Lavender, Wildflower): garden plants in natural layers on soft dark soil, no box. And six garden plants on their own (lavender, rose, ornamental grass, daisy, ground cover, foxglove). No database update.
- **Garden trees (12 February 2027).** Broad, rounded garden trees (round, oval, spreading, flowering) on your land and in Build → Nature; trees no longer come in random pinks; lighter, fewer pines on your land. No database update.
- **A warmer, softer land (11 February 2027).** Your land has the warm storybook look (muted greens, warm sunlight); soft meadow grass instead of dark spikes everywhere; natural stone paving on paths; the cottage with a terracotta roof and softer colours. ⋮ → Colour and light still has A, C and Classic. No database update.
- **Colour and light for your land (10 February 2027).** World ⋮ → Colour and light: try three new looks for your land (A soft natural daylight, B warm storybook sunlight, C muted painterly afternoon) with muted natural colours and warmer light, or Classic. Kept on this device while you choose. No database update.
- **Smaller, richer maps (9 February 2027).** Your land is an island of 128 × 128 m round your house: a coast with beaches, hills, a pond and a little river, woods and open meadows (worlds saved before keep everything: their land grows to take in what was built further out). The shared world is 1 × 1 km: the town, meadows and woods, mountains in the north, a river to a sandy south coast, a lake. Build → Build has the new village buildings. No database update.
- **Each model on its own, forests, smoother (8 February 2027).** Build → Nature has every tree, pine, bush, rock, flower, log and stump on its own (the mixed ones too). Trees and plants no longer change round you as land loads. Your land and the big world have real forests (close together, ragged edges, clearings) and open meadows. When it runs slowly it steps lighter by itself; ⋮ → Show speed. No database update.
- **The Nature preview (7 February 2027).** World ⋮ → Nature preview: a place laid out by hand to try the new look (a lane, a stream under a bridge, a pond, a cottage, woods, rocks; natural greens, a strong warm sun, no puff clouds; a speed readout). Build works there, nothing is saved. Everywhere: water shows its depth (see-through shallows, foam at the shore, ripples) and you can wade into shallow water; rivers without trenches, lakes without cliffs; rock without stripes; path bushes in clumps; a brush with sizes, strength and a soft edge, and painted previews. New: docs/SUNRISE_NATURE_RENDERING.md and docs/SUNRISE_NATURE_GENERATION.md. No database update.
- **A lane like the picture (6 February 2027).** Your valley path runs a little sunken between gentle banks, lined with clumps of flowering bushes (white, red, coral and yellow), tall bright grass and rocks up on the banks, with trees framing it now one side, now the other. A clear blue day sky with more white cloud. Real leafy trees are drawn in the pieces right round you on computers too (further off, their pictures): about half the triangles, so forests no longer go over the budget. New: [docs/SUNRISE_NATURE_ART.md](SUNRISE_NATURE_ART.md), the art direction for nature (Painterly Storybook Nature). No database update.
- **Your island on the land (5 February 2027).** No more water round your island: its sea and beach are grass (what you changed stays), the land comes right up to it, and the dock is put away (paint water to make a pond and put a dock in it). A winding dirt path runs from your island along your valley east and west, its edges thick with flowers, bushes, tall grass and rocks. From real places: fallen rocks at the foot of cliffs, no trees high on the mountains (the tree line), smaller lakes and only a thin coast at the very edge. No database update.
- **Your own land reworked (4 February 2027).** Your land is now **2 × 2 km**. Your island stays as it was (everything you built on it too), in a lagoon with a beach; round it, joined on, land like an adventure map: your island in a valley between two mountain ranges (rocky cliffs, peaks and passes), uneven hills, more ranges further out, a river, lakes, and the sea round the edge. An open meadow near your island, forests further out. **Stones** everywhere (in both worlds): boulders in little groups, big rocky outcrops on steep ground. Pieces you saved before are fitted onto the new land (what you changed is kept). The old mainland (its farm, windmill and ducks) is gone. No database update.
- **The big world reworked (3 February 2027).** One land joined up all the way across, like an adventure map (sea only round its edges): uneven hills, low plains, high uplands, long mountain ranges with snow and bare rock, valleys between them, rivers in wide valleys, lakes. Your town and the land round it are meadows. Far-off mountains show to about 900 m (finer on computers), with rock on their steep sides and a haze that thickens slowly. Your own land is unchanged. No database update.
- **Lush ground and trails (2 February 2027).** Thick grass in lush patches, flowers in patches (one kind to a patch), grass and flowers spilling over path edges, small flowering bushes and ferns near you on the open land; winding dirt trails across the big world. Phones get fewer. No database update.
- **Painted ground (1 February 2027).** World's ground looks painted: brushy grass, dirt paths with soft edges, sand and gravel with grit and pebbles, rock on the mountains' steeper sides (and big rocks there); a richer green on the open land; a soft warm haze into the distance; drifting clouds and a glow round the sun. You can walk under a street lamp's arm, round the fountain's edge, and travel to hill tops. No database update.
- **Only leafy trees (31 January 2027).** No more blob trees anywhere: near you the leafy trees (phones: lighter copies of them), further off pictures of the same trees; far-off bushes are the real bushes. No database update.
- **Leafy trees and pots (30 January 2027).** Trees are the leafy ones (little leaves in clusters; blossom trees a rich pink and lilac) on computers and tablets, near you; phones' lighter trees, pines and bushes have a pattern of little leaves. The pointed cones in pots are now round shrubs in terracotta pots. New in Build → Decorations: a monstera, a succulent bowl and a pothos. No database update.
- **World has two layers (29 January 2027).** **Your own land** (256 × 256 tiles, about 250 m: your island, the mainland, sea all round to build out into; only what you change is saved) and **the big world** (8 × 8 km, the same for everyone: a town in the middle, hills, forests, mountains, rivers, lakes; to explore, not to change). **Explore** (down the right) takes you there; **Home** brings you back. In the big world everyone near you sees you (within about 60 tiles, the 20 nearest; never anyone you've blocked; gestures only, no typing). Run `supabase/updates/update-35-big-world-together.sql`.
- **World looks nicer, and the code is tidier (28 January 2027).** The open land's hills are smoothly shaded with colours that fade into each other; the ground has a fine grain; grass, flowers and leaves sway in the wind; on computers and tablets, soft shadows where things meet and a gentle glow on lamps; shiny things (gold, metal) catch the light. World's screen is now eight smaller files, and `npm run check` checks World's code for mistakes (TESTING.md). No database update.
- **Sunrise World, the big world (27 January 2027).** Every world is **16 × 16 km**: your island and the mainland in the middle, and over the sea on three causeways the open land (hills, mountains with snow, forests, rivers, lakes, deserts, cold pine lands, other seas), worked out from the world's seed near you as you go, so only the pieces you change are saved. The **Map** shows Near you, This area (2 km) and the Whole world; tap anywhere and **Go here** (or **Go home**). ⋮ → **How far you see**. Phones: moving and turning the camera at once no longer makes it jump. Run `supabase/updates/update-34-big-world.sql` (so changes far out can be saved).
- **Sunrise World, phase 9: bigger (6 January 2027).** ⋮ → **Make the island bigger** (up to 96 tiles across: paint land on the new sea) and **Island look**: themes (meadow, autumn, snow, tropical, or follow the seasons), time of day (day, sunset, night with stars and lamps lit, or the real time) and weather (cloudy, rain, snow, or changing). **Pets** in Your look (a cat, a dog or a bunny that follows you; others see it). A **boat** and a **go-kart** to ride (Build → Adventure). Faster for big islands. No database update.
- **Newest (5 January 2027): Sunrise World, phase 8: together.** ⋮ → **Visit a friend's island**: walk about it as yourself, play its adventures and games, but not change anything. Everyone on an island sees everyone else move (up to 8), with names over their heads and **gestures** (👋 🎉 ✨ ❤️ 😂). Your island's ⋮ → **Visitors and builders**: friends or nobody can visit; friends you choose can build too, taking turns. Words on a friend's island go through the word filter. Run `supabase/updates/update-33-visits.sql`.
- **Newest (4 January 2027): Sunrise World, phase 7: adventures.** Build → **Adventure**: a treasure chest, a door, a lamp, a portal and people, and a ready-made **treasure hunt** (talk to the king to get the key, then open the chest). Any thing can have a name and **Rules**, made with Maker's blocks (World's own: when you talk to this, say, ask, quests, open, lights, take me to, notes, messages, if, repeat). In Play: Talk / Open / Use buttons, conversations at the bottom, your quests top left. No database update.
- **Newest (3 January 2027): Sunrise World, phase 6: Model Maker.** Build → **My models** → Model Maker: make your own 3D things from parts (box, ball, cylinder, cone, wedge, or a shape you draw), starting from a template (chair, table, lamp, sign) or nothing; colours, materials (wood, stone, metal, glass, shiny, or one of your drawings), move, size, turn, copy, mirror, Undo; "You can sit on it". Save it and place it on your island like anything else (and sit on your own chair). Run `supabase/updates/update-32-models.sql`.
- **Newest (2 January 2027): Sunrise World, phase 5: your Sunrise things on your island.** Build has a **Mine** tab: a painting and a poster for your walls, an easel and a photo frame (your drawings, or your profile picture), a sign (a sticker, or words), a trophy (a badge you've earned), an arcade machine (a Maker game: walk up and Play, then you're back on your island) and a TV (it plays your animation). The island keeps only which one, so changes show and a deleted drawing shows a blank frame. No database update.
- **Newest (1 January 2027): Sunrise World, phase 4: coins, quests and the shop.** My World has a **coin button**: 15 quests (today, this week, once: your island, drawings, games, friends, messages) checked and paid by the server, once each; a **shop** (14 things for your island, 10 colours for your avatar, prices set on the server); a history of coins in and out. Shop things show a price and a lock in Build until they're yours; Your look has hat colours, more cape colours (a rainbow cape) and **saved outfits**. Coins can't be made up: only the server writes them. Run `supabase/updates/update-31-coins.sql`.
- **Newest (30 December 2026): Sunrise World, phase 3: building.** My World has **Build** (the hammer button): a tray of things (Nature, Build, Furniture, Decorations, Outdoors) with little pictures: pick one, tap the ground; tap a thing to drag it, Turn, Copy, Delete; Grid or Free; **Paint** the ground (grass, sand, path, soil, stone, wood floor, water; paint the sea to make more land); **Height** (raise or lower tiles; Stairs to walk up); a building kit made in code (walls, windows, a doorway, roofs that go see-through when you're under them, stairs, fences, gates, a hedge); Undo and Redo; each change saved a moment later, carefully (another device's change: you get the newest). The **map**: your island from above, named places, go there. No database update.
- **Newest (29 December 2026): Sunrise World, phase 2: you, on your island.** My World now has your **avatar** (KayKit Adventurers by Kay Lousberg, CC0, made slim: no weapons, one shared file of moves). Walk, run and jump with the arrow keys or WASD (Space: jump, E: sit), or the stick and the Jump and Sit buttons on a phone; the camera follows you. The cottage, trees, rocks and things stop you (you slide along them, and can jump onto low ones); the sea stops you, the dock doesn't. Sit on the bench, a chair, or the ground. The person button: **your look** (5 people, hat, cape, cape colour), saved with your island. Where you were is kept for next time. No database update.
- **Newest (28 December 2026): Sunrise World, phase 1: your own island.** Dashboard → **My World**: your own island in 3D (Three.js, loaded only when it opens). The first time, Sunrise makes and saves a starter island (a cottage made in code, a path, a dock, trees, pines, rocks, a table and chairs, a bench, street lights, bushes: models by Kay Lousberg, KayKit, CC0), so it's the same on every device. Drag to look around, pinch or scroll to zoom; rename it; Picture quality Low/Medium/High (kept on this device); Who made the models. Building and walking around come next. The plan: [WORLD-PLAN.md (and WORLD-ASSETS.md: where its 3D models come from)](WORLD-PLAN.md). Run `supabase/updates/update-30-world.sql`.
- **Newest (27 December 2026): Maker, steps M5 and M6: more logic, building together, and what happened.** New blocks: **send message …** and **when I receive …** (messages between things; capitals don't matter), **every … seconds**, **make a copy of this** and **when I start as a copy** (up to 100 copies a scene; a copy of a star counts as the star for "touching"), **go to a random place**, **move … steps towards …**, **next costume** and **switch to costume …** (⋮ → **Add a costume**: up to 20 pictures a thing), **set … to a random number from … to …**, and 6 more sounds (meow, drum, bell, whoosh, magic, splash). **Your own boxes** (Points → **Make a box**: up to 10, like food or coins; they show in the corner while playing). A **Virtual pet** starting point and lesson 7 (**A virtual pet**). **What happened**: after playing your game, each block shows how many times it happened (×3), and the ones that never happened are grey (for checks: how many times they were true), with **Hide**. **Build it together** (Share): invite friends to build a game with you (the drawing-together invite; their notification and chat message say it's a game, and yes opens Maker). You take turns: whoever opened it first changes it, the others watch it change (and can play it); when they close it, it's the next person's turn. Saving checks nobody saved it since you got it, and asks (Keep mine / Load theirs) instead of losing anyone's work. **My games** says "With Sam" for games you build with someone (⋮ → Leave this game). A friend's **profile** shows the games they've shared (tap to play). `js/maker/together.js`. Run `supabase/updates/update-29-maker-together.sql`.
- **Newest (26 December 2026): Maker, step M4: sharing games with friends.** The editor's **Share**: your friends (only friends, not blocked: no public list) can play the **shared version**, a copy the server makes from your saved game with rude words starred out (`share_game`). You keep changing yours; **Update the shared version** copies it again; **Stop sharing** takes it away (with its hearts and comments). **Friends can remix it** only if you tick it: a remix is the friend's own game that always says "Remixed from … by …" (`drawings.remixed_from…`, which can't be changed). **Send it to a chat**: a message ("🎮 Play my game: …") with a **Play** button. The Maker page: your games say Shared · ❤ · comments; **Friends' games** and **Recently played**. Playing a friend's game: who made it, **❤**, **comments** (up to 30 an hour, filtered; delete yours, or any on your own game), ⋮ → **Remix** (if allowed) and **Report** (reports the person, saying which game). `js/maker/share.js`. Run `supabase/updates/update-28-maker-sharing.sql`.
- **Newest (26 December 2026): Maker, step M3: stories, quizzes and cards.** **Scenes** (up to 20; above the stage: Scene, **+ Scene**, and ⋮: Play from this scene, Rename, Make a copy, Make the game tall/wide, Delete): each has its own background and things. New blocks: **open scene** (the next scene, or one by name), **when this scene opens**, **ask … and wait for the answer** (a box to type in, in the player) and the check **the answer is …** (capitals and spaces don't matter). Add a thing → **Words** (small, medium or big, 8 colours) and **A button** (8 colours): their pictures are made from their words, so ⋮ → **Change the words** keeps their blocks. A **tall** stage (540 × 960) for phones, cards and stories. New starting points: **Blank, tall**, **Story** (3 scenes, 2 endings), **Quiz** (Sunny asks 3 questions) and **Card** (tall: tap the present). Lesson 6: **An interactive story**. Play starts in the first scene; things in a scene start where they were put each time it opens; points and lives carry on; "when the game starts" happens the first time a scene opens; timers count from when the scene opened. Every tap counts (a clicker can't miss one). No database update.
- **Newest (25 December 2026): Maker, step M2: getting started.** **Create a game** now offers starting points that already work: **Blank**, **Jump game** (Sunny, platforms, 3 stars), **Collect the stars** (and a ghost), **Maze** (walls and a door) and **Clicker** (tap the star 20 times). **Ready-made** (in Blocks) gives the picked thing a behaviour in one tap: Player (arrows move, space jumps), Player (arrows move all ways), Collect me, Enemy (back and forth; touching it loses a life; no lives = Game over), Goal, Wall or ground, Tap me for points, Win at 10 points. They're ordinary blocks you can open and change; Collect me, Enemy and Goal react to the player (the thing with a Player behaviour). A new check: **standing on something** (so you only jump from the ground). **⋮ → Change its picture** swaps a thing's picture (draw one, one of yours…) and keeps its blocks. **Learn to build** (on the Maker page): 5 lessons (a moving character, a jumping game, collect the stars, win and lose, a maze), each a new game with a step panel that ticks itself when you've done the step and says **why** it works; Skip, Back, Finished!, ✕; finished lessons get a tick (kept on this device). `js/maker/starters.js`. No database update.
- **Newest (25 December 2026): Maker's engine: ▶ Play.** The editor's **Play** runs your game: 60 steps a second, keys (a press moves once; holding it repeats, like a keyboard), taps, touching ("when this touches…" happens when it starts touching), timers, points and lives (shown in the corner when the game uses them), If / If… Else / Repeat / Repeat forever, wait, glide, say (a speech bubble), turn, change size, sounds (made by the player itself: nothing to download or license), remove this, You win! / Game over (with Play again) and restart. Each thing has three switches (Things): **Falls down** (gravity; a thing with a Jump block always falls back), **Solid** (others stand on it and can't go through: the ground, platforms and blocks are solid when added) and **Stays on the stage**; and it shows its x and y for "go to". Phones get on-screen buttons for the keys the game uses, and a note to turn sideways. **Pause**, **Start again**, **Stop** (or Escape). The player (`js/maker/engine.js`) runs in a **sandboxed frame** (`sandbox="allow-scripts"`, written into the frame so it works offline): it can't reach Sunrise's page, accounts, storage or the server, it's handed the game as data, and a script can't freeze the page (a "repeat forever" goes round once a step; at most 2000 blocks a step). A removed thing's blocks stop too (so "when points reach 10 → You win" goes on the player, not on a star). No database update.
- **Newest (25 December 2026): Sunrise Maker, the first step.** Games → **Make your own game** → Maker: **Create a game**, then add things (draw one now, one of your drawings, a shape, Sunrise's things like stars, coins and platforms, or a picture; the white round a drawing disappears) and give each thing **blocks that snap together**: When (yellow), Move, Looks, Sound, Points, Control (If, If… Else, Repeat, Repeat forever, wait, You win, Game over…) and Checks (touching, a key held down, points more than…). Drag blocks from the shelf (or tap one: it goes where the glowing line is), drag them to move them (a block takes the ones under it), drag them back to the shelf to delete. Undo, autosave, My games. See [MAKER-PLAN.md](MAKER-PLAN.md). Run `supabase/updates/update-27-maker.sql`: a saved drawing gets a kind (drawing or maker), games have their own limit of 20, and they never show in your drawings.
- **Newest (24 December 2026): seasonal themes.** Me → Settings → Seasonal theme: Off, **Match the time of year**, Christmas, Halloween, Easter, Valentine's Day or New Year (`seasontheme.js`). While one's on it picks the main colour, your messages' colour and the background; adds a faint pattern behind Home, the Dashboard, Chat and Games, and things gently falling (snow, bats and leaves, petals, hearts, confetti: not in a drawing, or with calm animations); dresses up the chat's background, the banner at the top of Home and the Dashboard, and the Sunrise logo (a tree, a ghost, an egg, a heart, a party popper); and puts the theme's **frame on your profile picture** (Christmas candy-cane, Halloween orange and black, Easter pastels, Valentine's pinks, New Year gold), which everyone sees. The frame can be turned off; the frame you had comes back when the theme goes (`frameBefore`), and picking a frame yourself leaves it alone. "Match the time of year": Christmas (December), Halloween (15 to 31 October), Valentine's (1 to 14 February), New Year (1 to 7 January), Easter (the week before Easter Sunday to Easter Monday, worked out each year). Kept with your settings. Run `supabase/updates/update-26-seasonal-frames.sql` for the frames (the rest works without it). The installed app's icon on the phone's home screen can't change (it's the same for everyone, from the manifest).
- **Newest (23 December 2026): the Dashboard.** A new page in the menu, under Games: stories, the season note, today's challenge, your streak, badges, the weekly challenge, contests, comics, drawing requests, Your month and the friends' feed moved there from the top of Home. Home keeps the templates, lessons, colouring pages and your drawings. It's part of the Home page (`showHome("dashboard")` / `showHome("home")` in `screens.js`; `showHome()` alone stays on the one you were on, so leaving a drawing goes back there), with its own address (`?app=dashboard`). The tutorial's chapter 7 is now "The Dashboard and friends" (it opens the Dashboard). No database update.
- **Newest (23 December 2026): stories, QR codes, Watch me draw, status and more.** See [Update: stories, Watch me draw, status and more](#update-stories-watch-me-draw-status-and-more). Run `supabase/updates/update-25-stories-forward-later-status.sql`, and deploy `send-notifications` again.
- **Newest (22 December 2026): Family view, levels, banners, doodles, stickers, Spot the Difference and more.** See [Update: Family view, levels, stickers and more](#update-family-view-levels-stickers-and-more). Run `supabase/updates/update-23-banner-levels-close-stickers-family.sql`.
- **Newest (21 December 2026): picture frames and name colours.** Settings → Your profile: a frame round your profile picture (8 rings: Sunrise, Rainbow, Ocean, Forest, Candy, Fire, and Gold and Galaxy as rewards) and a gradient colour for your name (the same 8). Everyone sees them wherever your picture and name show: chats, group messages, Friends, profiles, the feed, the menu. Run `supabase/updates/update-22-frames-name-colours.sql`.
- **Newest (20 December 2026): the tutorial, learn to draw, comics, requests and more.** One big tutorial in 9 chapters instead of a short tour in each part; step-by-step drawing lessons; comics with friends and drawing requests; people you might know; a rude-word filter; a take-a-break reminder; seasonal themes; Make a book; rewards to unlock; Teams in Draw Battle. See [Update: the tutorial, learn to draw, comics and more](#update-the-tutorial-learn-to-draw-comics-and-more). Run `supabase/updates/update-21-filter-friends-comics-requests.sql`.
- **Newest (19 December 2026): polls, pins, contests, Draw Battle, the moderator page and more.** Pin a message at the top of a chat; polls in group chats; messages wait and send themselves when there's no internet; remix a friend's post; Kaleidoscope (Mirror); turn a photo into a colouring page; Your month; contests with friends; a new game, Draw Battle; and Reports, the moderator page for the owner. See [Update: polls, pins, contests and the moderator page](#update-polls-pins-contests-and-the-moderator-page). Run `supabase/updates/update-20-polls-pins-contests-moderator.sql`.
- **Newest (18 December 2026): two homes, GitHub Pages and Cloudflare Pages.** Sunrise's home is now Cloudflare Pages (`https://sunriseonline.pages.dev/hello`), for everyone new; the GitHub Pages address keeps working for everyone who already uses it. Same accounts and database. The Share QR code, poster and link point to the new home; the offline helper works with Cloudflare's `hello.html` → `hello` redirect; Cloudflare publishes only Sunrise's own files (`tools/build-site.sh`) with safety headers (`_headers`); on the old address only, a note says where the new home is (and can turn notifications off there). See [Update: two homes](#update-two-homes-github-pages-and-cloudflare-pages). Supabase needs the new address in its Redirect URLs (SETUP-ONLINE.md, step 4).
- **Newest (17 December 2026): type the brush size, up to 100.** Next to the size slider there's a box: type a number from 1 to 100 (it changes as you type; too big or too small becomes 100 or 1 when you finish). The slider goes up to 100 too, and the shortcut keys [ and ] go up to 100. The preview dot shows up to 40 (its box is 44px). `brushSizeTyped` (canvas.js). Tests: `steps43`. No database update.
- **Newest (17 December 2026): phones on their side, and Play again stays full screen.** Turn a phone sideways and full screen games use the whole height: Draw & Guess has its tools on the left and the word, colours and guess box on the right; Stick Brawl has the arrows on the left and Kick, Punch and Jump on the right (where your thumbs are); games on your own have their tools beside the board. The menu strip fits (no more Help and Me cut off at the bottom) and the editor's options bar is one row. Fixed: Play again (Stick Brawl practice, Draw & Guess's Try again, joining again) ended full screen; now full screen only ends when you go back to the Games list or leave Games (`endGameFull`, games.js). Tests: `steps37`. No database update.
- **Newest (17 December 2026): Recently deleted, the friends' feed, quiet hours, colouring pages and more.** Deleted drawings wait 7 days in Recently deleted; post drawings for friends (hearts and comments); quiet hours for alerts and calls; Steady lines is easier to find and remembered; save all your drawings in one zip file; 6 colouring pages; a friends leaderboard; challenge streaks with friends; Rematch on the winner card. See [Update: Recently deleted, the feed and more](#update-recently-deleted-the-feed-and-more). Run `supabase/updates/update-19-bin-feed-friends.sql`.
- **Newest (16 December 2026): delete several drawings at once.** On the Home page, **Select** (next to "Search your drawings"), or hold a drawing down: tap your drawings to pick them (a tick, and an outline; their buttons hide so a tap can't open one), then **Delete N** (asks first: Keep them / Delete N). **Select all** picks the ones showing (in the folder and search), **Cancel** or Escape stops. Drawings shared with you can't be picked (they're someone else's; Leave is on each one). `pickingDrawings` and friends in `screens.js`, the bar `#drawingPickBar`, styles in `home.css`. The cards' small words are 13px now. Tests: `steps42` (new). No database update.
- **Newest (16 December 2026): Delete works on a selection.** Part of the drawing picked with Select (the lasso) can now be deleted with the **Delete** button at the top too, not only the bar under it or the Delete key (phones and tablets have no Delete key; the button shows there while something is selected). `deleteSelected` (layers.js) hands it to `deleteSelection` (select.js). Tests: `steps12`. No database update.
- **Newest (16 December 2026): a perfect fill, bigger chat photos.** The paint bucket now fills right up to a line, with no thin pale ring inside it: a line's soft edge is mixed as part line, part your colour (`paintBucket`, canvas.js). Tap a photo in a chat to see it big in a window in the middle (who sent it, when, and Save; `openChatPhoto`, chat.js) instead of a new tab. Tests: `steps6` (a filled circle has no see-through dots), `two` (the photo window). No database update.
- **Newest (16 December 2026): more on profiles.** Choose who can see your profile and who can send you friend requests; a status line, a colour for the top and one for the background; "Online now" or "Seen 2 hours ago" for friends (and a switch to hide it); ⋮ Report and Block on a profile; tap a drawing to see it big and give it a heart; games played and won, badges, and friends you both have. See [Update: more on profiles](#update-more-on-profiles). Run `supabase/updates/update-18-profiles-more.sql`.
- **Newest (15 December 2026): easier to use on every device.** From a check of every screen at phone, tablet and computer sizes: hold a button (or point at it) to see what it does; buttons big enough for a finger on touch screens; no text smaller than 13px; Speed Sketch's Start on the board; tool names; and more. See [Update: easier to use on every device](#update-easier-to-use-on-every-device). No database update.
- **Newest (14 December 2026): profiles, Call back, full screen games.** Tap anyone's name or picture for their profile (words about them, when they joined, Add friend, their best art); tap a call message to call back; games go full screen on phones and tablets; notifications and new friends' private chats are on from the start; the Home page's chat panel is gone; "See requests" in Notifications works. See [Update: profiles, Call back, full screen games](#update-profiles-call-back-full-screen-games). Run `supabase/updates/update-17-profiles.sql`.
- **Newest (12 December 2026): the new look for phones, tablets and computers** (steps 1 to 5 of the UI review). One menu instead of the Apps page, a full-screen drawing editor on phones and tablets, compact Chat and Games on phones, pop-up windows as sheets on phones (step 5), and the iPhone app fits round the notch. See [Update: one menu, and the editor on phones](#update-one-menu-and-the-editor-on-phones). No database update.
- **Built:** 8 of the 9 must-have features are ✅. The last one, "Clear
  toolbar and layout", is ⚠️ because the Tools tab and the bottom panel are
  still empty. The left panel is now the Properties panel.
- **New (15 November 2026):** accounts (kept in the browser), a home page
  with templates and your drawings, automatic saving, photos, stickers, more
  shapes, filters, PDF and SVG export, keyboard shortcuts, and sharing with
  project files. See [Accounts and the home page](#accounts-and-the-home-page).
- **New (15 November 2026, later):** real **online accounts** (Supabase), so your account and drawings work on any device; **friends**; and **chat** (1-to-1 and groups) in the bottom panel. See [Online accounts, friends and chat](#online-accounts-friends-and-chat). Before it works, follow [SETUP-ONLINE.md](SETUP-ONLINE.md) once.
- **Newest:** drawing together live with friends (share through a 📥 Inbox, with a "who's editing" sign), photos and videos in the chat, unsend, deleting chats and groups, nicknames, blocking, and profile pictures. Project files were removed. See [Sharing: drawing together with friends](#extra-features-already-built) and [Online accounts, friends and chat](#online-accounts-friends-and-chat).
- **Newest (6 December 2026):** live cursors, 📌 comments, 🕘 version history (last 10) and a 🎬 time-lapse. See [Phase 4](#extra-features-already-built). Run `supabase/updates/update-7-comments-history.sql` first (see [SETUP-ONLINE.md](SETUP-ONLINE.md)).
- **Newest (6 December 2026, later):** Select (lasso) to move part of a drawing, Adjust colours for a layer, more fonts and text effects (outline, shadow, curved), search your messages, voice messages, animation (frames, onion skin, GIF and video) and notifications for new messages. See [Select, text, animation, search, voice, notifications](#extra-features-already-built). Run `supabase/updates/update-9-voice-notifications.sql` first. Notifications also need step 6 in [SETUP-ONLINE.md](SETUP-ONLINE.md).
- **Newest (9 December 2026):** a new look for the chat (from the product owner's picture), a Groups tab, chat and friend search, an emoji picker, a details panel (members, shared files, a group description, quick actions), **voice and video calls**, changeable keyboard shortcuts, a daily drawing challenge, drawing streaks and 12 badges. Versions are now saved every 50 changes. See [Chat redesign, calls, hotkeys and fun](#extra-features-already-built). Run `supabase/updates/update-10-chat-calls-fun.sql` first.
- **Newest (9 December 2026, later):** a third app, **🎮 Games**: Draw & Guess (with friends, live), Speed Sketch, Trace It and Memory Draw. See [The Games app](#the-games-app). Draw & Guess needs `supabase/updates/update-11-games.sql`.
- **Newest (after 11 December 2026):** calls ring when Sunrise is closed (with Answer and Decline, and a full-screen incoming call); calls keep going on the lock screen; the call window moves, resizes and shrinks; new messages pop up wherever you are in Sunrise; Draw & Guess gets 3 guesses, harder words, 5 rounds and a winner screen; a new multiplayer game, **Stick Brawl**; lessons with "Try it" steps and a Help centre; accepting a shared drawing opens it. See [Update: calls everywhere, Stick Brawl, lessons](#update-calls-everywhere-stick-brawl-lessons). No database update, but calls need the new function and a second webhook: [SETUP-ONLINE.md](SETUP-ONLINE.md), step 6g.
- **Newest (11 December 2026):** a big update. Layers get opacity, blend modes, alpha lock, Duplicate, Merge down and small pictures. A ruler and a reference picture (Tools). A welcome tour and "What's new". Two new games: Finish the Drawing and Pass the Picture. Offline saving. **Report** a message or person, and the **weekly challenge** with voting (update 14). Every screen fits phones and tablets. See [Update: 11 December 2026](#update-11-december-2026). Run `supabase/updates/update-14-reports-weekly.sql`.
- **Newest (10 December 2026, last):** icons instead of emoji for badges, the streak, the games and Sunrise's own chat messages.
- **Newest (10 December 2026, later still):** no more plain browser pop-ups. Renaming, naming folders and palettes, comments, nicknames, group descriptions and every "are you sure?" now use Sunrise's own panel (see [Design decisions](#design-decisions)).
- **Newest (10 December 2026, later):** drag rows in the Layers list to put things in front or behind; several selected items move together. See [Drawing layers and the Layers list](#extra-features-already-built).
- **Newest (10 December 2026):** a 200 MB space limit for each person with a meter, smarter version history, WebP photos, and 24-frame animations (update 13). Before that, the same day: drawings take much less space on the server: their pictures are kept as files (not text in the database), empty layers aren't saved, empty edges are cut off, and a picture that's the same in many versions or animation frames is kept once. See [Saving space](#saving-space). Run `supabase/updates/update-12-drawing-files.sql`, then `update-13-space.sql`.
- **Next steps:**
  1. Follow [SETUP-ONLINE.md](SETUP-ONLINE.md) to connect Supabase and put the site on GitHub Pages.
  2. Run the [device tests](#device-tests) on a phone, iPad, laptop and PC.
  3. Answer the **TO DECIDE** questions below (who it's for, purpose, what goes in the Tools tab).
  4. Finish the toolbar and layout.

## How the files are organised

Split up on 6 December 2026, the way professional websites are: one job per
file. Nothing about how Sunrise works changed. There are no build tools: the
browser loads the files as they are, so GitHub Pages hosts them as before.

```
hello.html            the page: just its HTML (the buttons, panels, windows)
index.html            sends you on to hello.html (GitHub Pages opens it first)
css/                  the look
  base.css            Sunrise colours, buttons, inputs, panels
  studio-theme.css    the "Sunrise Studio" redesign
  chat.css, login.css, chat-app.css, games.css, home.css
  nav.css             the menu (Home, Chat, Games, Dashboard, Me): bottom bar, icon strip or side menu
  editor.css          the drawing editor on phones and tablets (tool dock, More, sheets)
  screens.css         Chat and Games on phones
  dialogs.css         every pop-up window: one look, three sizes, sheets on phones (loaded last)
  responsive.css      phones, tablets and small laptops, and the safe areas (loaded last)
js/                   what the buttons do (they load in the order in hello.html)
  icons.js            the icons (loaded first)
  theme.js            dark mode, installing as an app, the shortcuts page
  ask.js              Sunrise's own boxes for typing a name, "are you sure?" and messages
  online/notices.js   Notifications (the bell): calls, invites, shared drawings, friend requests
  sound.js            one sound player for the ding and ringtone (switched on by your first tap)
  settings.js         Account → Settings: your colours, the chat's look, pop-ups, sounds, animations
  tour.js             the tours and lessons, the Help centre, and "What's new"
  sharesite.js        Share Sunrise: the QR code
  editor/             the drawing editor
    canvas.js         layers, pages, zoom, brushes, paint bucket, mirror
    undo.js           Undo and Redo
    perfect.js        Perfect shapes (hold still: circles, boxes, curves)
    view.js           turning/flipping the view, guides, recent colours, palettes
    ruler.js          the ruler and the reference picture
    paper.js          the see-through (or coloured) background, and items' transparency
    moretools.js      Lasso fill, Clone, Lighten and Darken
    enhance.js        Enhance (make a photo look better)
    curve.js          the Curve tool
    select.js         the Select tool (lasso): lift part of a drawing and move it
    textfx.js         text outline, shadow and curved text
    adjust.js         Adjust colours (a whole layer)
    gif.js            makes GIF files (for animations)
    animate.js        animation: frames, onion skin, play, GIF and video
    items.js          text boxes, shapes, handles, dragging, snap guides
    properties.js     the Properties panel and the Cursor/Brush/Eraser tools
    layers.js         the Layers list, layer opacity/blend/alpha lock, Duplicate, Merge down
    export.js         Save Picture (PNG, JPG, PDF, SVG)
    photos.js         photos, stickers, Edit photo, filters
    shortcuts.js      keyboard shortcuts (and changing them)
    history.js        version history and the time-lapse
    templates.js      templates
  online/             accounts, saving and everything shared with friends
    server.js         every conversation with Supabase (and the two keys)
    files.js          a drawing's pictures kept as files (saving space)
    offline.js        offline saving: drawings kept on the device until you're back online
    accounts.js       log in, sign up, Account window
    screens.js        screens, the home page, opening and saving drawings
    chat.js           people, friends and chat (and search, voice messages)
    chatinfo.js       the chat's details panel, group descriptions, the emoji picker
    report.js         reporting a message or a person
    calls.js          voice and video calls
    fun.js            the daily challenge, drawing streaks and badges
    weekly.js         the weekly challenge (post a drawing, vote for friends')
    contests.js       contests with friends (a theme, 1 to 3 days, vote)
    recap.js          Your month (a picture of your month, to save or share)
    comics.js         comics with friends (each draws a panel, in turn)
    requests.js       drawing requests ("Draw me a dragon!")
    padwindow.js      a window to draw a quick picture in (comics and requests)
    seasons.js        seasonal extras (Christmas, Halloween, Valentine's Day, New Year): challenges, colouring pages, stickers
    seasontheme.js    seasonal themes you pick in Settings: colours, background, logo, chat, picture frame
  js/maker/
    blocks.js         Maker's blocks: the list, how they look, dragging, snapping, tap to add
    maker.js          Maker: Games → Make your own, My games, the editor (stage, things, blocks), saving, ▶ Play
    engine.js         Maker's player: runs a game's blocks (only ever inside its locked-down frame)
    starters.js       Maker: Ready-made behaviours, starting points (Create a game) and Learn to build
    share.js          Maker: sharing games with friends, playing theirs, hearts, comments, remix
    together.js       Maker: building a game together (taking turns, careful saving), games on profiles
  js/world/           Sunrise World (docs/WORLD-PLAN.md; its layout: docs/WORLD-ARCHITECTURE.md)
    main.js           the entry: makes the game, lists every map and feature
    core/             the main control: game.js (state, the lifecycle), events.js, ui.js (the screen's slots), save.js, settings.js (this device's choices), owned.js (coins, what you own), compat.js (the old names: an ordinary script, loaded before world.js), maps.js (the map manager: game.go), screen.js (showing and stopping the 3D view, where you were, the Sit and Use buttons), choices.js (the core's own ⋮ items: camera, quality, how far you see, speed, credits)
    util/             helpers for every part: random.js (seeded random and noise), geometry.js (mergeByMaterial)
    maps/             the maps, as descriptions: my-land, home, big-world, nature-preview, island-preview, explore-preview
    land/             the land, plain data: terrain.js, island.js (the island maker), explore.js, starter.js (the starter island), ground.js
    render/           the 3D drawing (Three.js): engine3d, view, nature, cottage, kits, waterfx, paint, assets, far-land; and render's catalogue of things in the world (actors, animals, linked, kits, home: decision 0006)
    people/           you and others in 3D: avatar, vrm, walk, pet-model
    world.js          the World screen's page: the Dashboard card, opening and closing World, the bare page and its buttons, the note, loading the game (the screen's logic: core/screen.js)
    world-names.js    the old names the tests and the page still use, each a one-line stand-in
    render/view.js    (3D, loaded only when World opens) a world from its saved pieces; the ground's height, footprints and seats
    people/avatar.js  (3D) your avatar: the people (KayKit, and Pastel, made in Blender on the same skeleton), their moves, your look (hat, cape, colour; a person can call them something else, like a bow and a skirt)
    people/walk.js    (3D) walking: keys, the stick, jump, sit, bumping into things, the camera following you
    render/kits.js    (3D) the building kit, made in code: walls, doorway, roofs, stairs, fences, gates, hedge; pieces drawn by a Blender model instead (kitLook: the fountain)
    render/waterfx.js (3D) moving water on the graphics card for Blender models (pools, streams, foam, droplets)
    people/vrm.js     (3D) people made in VRoid Studio (VRM files): loading them, everyone's moves fitted to them, swinging hair, blinking (docs/VROID.md)
    render/linked.js  (3D) your Sunrise things: painting, poster, easel, photo frame, sign, trophy, arcade, TV
    features/model-maker/modelmaker.js (3D) Model Maker: models made of parts, templates, the editor
    render/actors.js  (3D) things that do things: chest, door, lamp, portal, people
    people/pet-model.js (3D) pets: a cat, a dog, a bunny (yours, and other people's in Together)
    features/         the features, each in its own folder (index.js in the feature shape): pets, photo, vehicles, island-look, look (Your look), map, coins, things (your Sunrise things), model-maker, adventures (with adventure.js), home, together (with together.js: everyone else here, in 3D), build (Build mode, the tray (its search box and groups), the example garden, the hotbar; with build.js: placing and picking in 3D; the garden layout itself is land/garden.js)
    render/animals.js (3D) animals that wander about (real models: assets/world/animals/)
    render/home.js    (3D) your home inside the cottage: a starter room, walls round the floor, wallpapers
    render/engine3d.js (3D) the Three.js view and the Sunrise look: sky, sun, shadows, water, the ground
    render/nature.js  (3D) trees, pines, bushes, rocks, flowers, grass, ferns, mushrooms, logs, stumps, reeds: real models (CC0, and Sunrise's own from Blender), stand-ins made in code; the dock; wood texture
    render/cottage.js (3D) the starter cottage: the model made in Blender (sunrise/cottage.glb), or made in code if that can't load
    render/assets.js  (3D) loading the official models (assets/world/registry.json)
    land/island.js    (3D) My Land's island maker (docs/SUNRISE_MY_LAND_GENERATION_RULES.md): the rules' numbers in one place, with a version; an island from a seed (coast, hills, clearings, paths, the pond, woods, trees, flowers), its checks, its maps
    features/previews/ the Nature, island and Explore previews (⋮) and their reports: checks, numbers, maps, Another island
  js/vendor/three/    Three.js 0.187 (MIT) and its glTF loader and camera controls; three-vrm 3.6.1 (MIT, pixiv) for VRoid people
  assets/world/       official 3D models (KayKit by Kay Lousberg, CC0) and registry.json
    kaykit-characters/  the people (slim copies: no weapons) and moves.glb, their shared moves
    sunrise/          Sunrise's own models, made in Blender (tools/blender, docs/BLENDER.md): the cottage, cosy furniture, the fountain, pines, bushes, flowers, grass, ferns, mushrooms, logs, stumps, reeds, Pastel, a lantern
    unlocks.js        rewards you unlock with badges (brushes, profile looks)
    breaks.js         the take-a-break reminder
    bigmessage.js     big messages from Sunrise: the admin's words in a big window, once, when you're free
    artbook.js        Make a book: your drawings in a PDF to print
    games.js          the Games app (Draw & Guess, Speed Sketch, Trace It, Memory Draw, Finish the Drawing)
    pass.js           Pass the Picture (a game with friends)
    stickman.js       Stick Brawl (stick people fight, 2 to 4 players or practice)
    stickdraw.js      Stick Brawl: draw a sword, lightning, a bomb or a falling block; the keys bar
    battle.js         Draw Battle (everyone draws the same word, then votes)
    spotdiff.js       Spot the Difference (one draws and changes it, the others find)
    invites.js        game invites: the Join button in the chat, and the pop-up
    msgalert.js       a note at the top for new messages, and the unread numbers
    profile.js        profiles: tap a name or picture (words, when they joined, Add friend, best art)
    pickmessages.js   picking several of your messages to delete
    chatextras.js     pinned messages, polls, messages waiting for the internet
    looks.js          picture frames and name colours
    profilemore.js    profile banners, levels, close friends
    stickers.js       your stickers (from drawings or chats), and doodle messages
    family.js         Family view (a grown-up linked with a child's account)
    stories.js        drawing stories (the circles on Home, gone after 24 hours)
    qradd.js          My QR code, and opening a friend's (?add=name)
    voicefx.js        voice effects for voice messages (Robot, Chipmunk, Giant)
    chatplaces.js     pinning chats to the top, and Archived chats
    presence.js       your status: Online, Busy, Do not disturb
    watch.js          Watch me draw (friends watch your drawing live)
    speedpaint.js     a short speed-paint video from the time-lapse
    suggest.js        People you might know (friends of your friends)
    safety.js         safety blocks after many reports, and the admin's alerts
    moderator.js      the moderator page (Reports): warn, block, unblock; warnings
    notify.js         notifications for new messages (Account → Notifications)
    sharing.js        sharing drawings
    live.js           drawing together, live cursors, comments
    old-accounts.js   moving drawings from the old browser-only accounts
  readaloud.js        Read aloud (the device's own voice reads words out)
  start.js            starts the app (always loaded last)
supabase/setup.sql    the whole database, for a new project
supabase/updates/     changes for an existing database (run each once)
supabase/functions/   send-notifications: runs on Supabase, sends the alerts
tools/make-push-keys.html  makes the notification keys (on your computer only)
tools/blender/        Model Scripts: Sunrise's own 3D models, built by Blender (docs/BLENDER.md)
sw.js                 the offline helper (keeps a copy of Sunrise's files)
manifest.webmanifest  Sunrise's name and icons, for installing it as an app
icons/                the app icons (made from the logo)
css/dark.css          dark mode's colours
css/farm.css          the farm screen (World's garden feature: js/world/features/garden/)
docs/                 this file, SETUP-ONLINE.md, RULES.md, TESTING.md (how we test) and UI.md (how screens look and work)
tests/                the tests: run.ps1 runs them, pages/ has them, node/ has the quick Node checks: World's core, screen and land (see docs/TESTING.md)
tools/check-world-layers.mjs  World's layer check (part of npm run check)
```

- **Something that runs by itself** (like the canvas resizing) is started in `start.js`, once every file has loaded, because the browser can resize things while the files are still arriving.
- **Names must be different in every file:** all the files share one set of names. Two functions with the same name (even in different files) means the later one replaces the other, with no warning. (This happened once: a new `catchUp` replaced the live-drawing one.)
- **Order matters:** the files share their functions with each other, and
  some code runs as soon as its file loads, so it can only use files loaded
  before it. `undo.js` loads early because other files need `saveState` at
  once. A new file goes in the list in hello.html, before `start.js`.
- **Version numbers:** every css and js file is loaded as `name.js?v=2026-12-06`. Browsers keep copies of files to load faster, so after changing any css or js file, change that date in hello.html (Find and Replace, every line). Then everyone gets the new files, and nobody runs half old, half new code. If Sunrise ever acts like an old version, press **Ctrl+F5** to reload everything. Sunrise World's 3D files (ES modules) load each other by name (`./engine3d.js`), so they're in the **import map** at the top of hello.html, which gives each one the same `?v=` (Find and Replace changes those too). A new World or Three.js file must be added to that list, or phones can keep an old saved copy of it (the offline helper, sw.js, keeps every file by its exact address).
- **Testing on your computer:** double-clicking hello.html still works. Or run
  `python -m http.server 8000` in the folder and open
  `http://localhost:8000/hello.html`.

## Update: stories, Watch me draw, status and more
The product owner asked for all 10 suggestions (popular in other apps), and
for the profile's ⋮ to sit under the ✕. Needs
`supabase/updates/update-25-stories-forward-later-status.sql` (after
update 24) for stories, Forwarded, Send later and your status, and
`send-notifications` deployed again (for Do not disturb and @mentions).
QR codes, voice effects, pinning and archiving, Watch me draw and speed
paints work without it.

- **Drawing stories** (`stories.js`): a row of circles at the top of Home. **Your story** → pick one of your drawings; friends see it for 24 hours (up to 10 a day). A coloured ring means you haven't seen it yet. Tap to see each for 6 seconds (tap the sides for back and next); reply or react (it goes to your chat with them). On your own: **Who saw it** and **Delete**. Close friends' rules and blocking apply (`friend_stories()`); old ones are deleted by the database.
- **Add a friend by QR code** (`qradd.js`, Chat → Friends → My QR code): a QR code of the link `…/hello?add=yourname`. A friend scans it with their camera; Sunrise opens and asks "Send a friend request to …?" (after they log in, if they need to). **Scan a code** uses the camera where the browser can read QR codes (Chrome, Edge, Android).
- **Voice effects** (`voicefx.js`): while recording a voice message, the button next to the bin changes the voice: No effect, Robot, Chipmunk, Giant. It's changed on your device before it's sent.
- **Pin and archive chats** (`chatplaces.js`, a chat's ⋮): **Pin to top** (up to 5, with a pin) and **Archive** (hidden under **Archived chats** at the bottom of the list; a new message doesn't bring it back). Kept with your settings, so it's the same on every device.
- **Forward** (hold a message → Forward): sends it (words, or the photo, video or voice message) to another chat, marked **Forwarded**.
- **Send later** (the pencil next to the emoji → Send later): words and a time (In 1 hour, Tomorrow 8 am, or pick one), up to 7 days ahead and 20 waiting. The database sends it at that time, even if your device is off (`send_due_messages`, every minute). It shows above the message box until then, with **Don't send**.
- **@mentions** (groups): type @ and pick someone. While you type, an @name that really is someone in the group is highlighted in the box (`showMentionShade`: a copy of the words sits behind the see-through box). In the message, their name is picked out, and the message stands out for them. A muted group still tells you when you're @mentioned.
- **Your status** (`presence.js`, Me → Account → Your status): **Online**, **Busy** (an orange dot) or **Do not disturb** (a red dot; no pop-ups, sounds, ringing or notifications for you until you change it back).
- **Watch me draw** (`watch.js`, **Watch me** in a drawing): pick a chat; friends there get a **Watch** button and see your drawing as you draw it (a picture every second or so, over the game channel; nothing is kept). Their emoji reactions float up on your screen. **LIVE · 2 watching · Stop** shows at the bottom left.
- **Speed paint** (`speedpaint.js`, the time-lapse → Share speed paint): your time-lapse made into a 15-second video with the drawing's name, to save or send to a chat.
- **The profile's ⋮** is now under the ✕, on the banner.
- On phones, while you type a message, the paperclip, photo, pencil and microphone step aside so the words have room.
- Tests: `two51` (all of the above). The database: the same 624 checks pass with update 25.

## Update: Family view, levels, stickers and more
The product owner asked for all 10 suggestions. For Family view they chose:
the child makes a code (the grown-up types it on their own account), and
only the grown-up can unlink. Needs
`supabase/updates/update-23-banner-levels-close-stickers-family.sql` (after
update 22) for banners, levels, the moving frames, close friends, stickers
and Family view. Doodles, streak freezes, Spot the Difference and Read
aloud work without it.

- **Profile banner, like Discord's** (Settings → Your profile → Banner: **One of my drawings** or **Upload a photo**): a wide picture right across the top of the profile card, with the profile picture half over its bottom edge (a ring round it in the card's own colour) and the name underneath. It's cut to 3 wide for each 1 tall (the middle of the picture). With no banner, the profile colour fills it (like Discord's banner colour). Others see it through `profile_card`, so it follows who can see your profile. A friend's banner also shows faintly behind your chat with them in the chat list, their row in Friends, and the top of the chat (faded where the picture and words are, so they stay readable). That needs `supabase/updates/update-24-friend-banners.sql` (`friend_banners()`: only your friends', not if either of you blocked the other; loaded at most every 2 minutes).
- **Levels** (`profilemore.js`): points for each day you drew (10), each daily challenge (5 more), game (2), win (8), post (5) and badge (25), worked out by the database (`update_my_level`, after your badges load: nobody can give themselves more). Level 2 at 40 points, 3 at 160, 5 at 640, 10 at 3240 (level n at 40 × (n − 1)²). "Level up!" when it goes up; "Lv 7" on profiles and by names in Friends; the Badges card says your level.
- **Moving picture frames** (rewards for levels): Sparkle (level 3, it twinkles), Shimmer (6, its colours slide), Spin (10, it turns). Calm animations stops them moving.
- **Close friends** (a friend's ⋮ → Add to close friends, or Settings → Your profile → Close friends): Post a drawing → "Only my close friends see it" (a star on the card), and "Status for close friends only". The database checks it for posts, the feed and status lines.
- **Doodle messages** (the pencil next to the emoji in a chat → Draw a doodle): a quick drawing (the drawing window, `padwindow.js`), sent as a picture.
- **Your stickers** (`stickers.js`): Save Picture → **Make a sticker** (the drawing, with the empty space round it cut off, up to 256 pixels), or hold a photo in a chat → **Save as sticker**. Up to 40. Send one (the pencil → Send a sticker), delete one (✕), or put it in a drawing (Insert → Stickers: yours first).
- **Streak freezes** (`fun.js streaks`): each week (Monday to Sunday) you draw on 3 days earns one (keep 2). A missed day uses one and the streak carries on. Worked out from the days you drew, so it's the same everywhere. The streak card says how many you have, or "A freeze saved your streak!".
- **Spot the Difference** (`spotdiff.js`, Games, with friends): the artist draws a picture (60 s), then changes a few things (40 s); Sunrise finds the changes by comparing the two pictures. Everyone else taps the differences on either picture (60 s; a wrong tap means 2 seconds' wait). Most found, then fastest, wins. Play again: the next person is the artist. Invites work like the other games.
- **Family view** (`family.js`, Me → Account → Family view): the child makes a 6-letter code (for a day); a grown-up types it on their own account (up to 2 grown-ups). The grown-up sees the child's time on Sunrise for the last 7 days (bars), their friends, and sets the child's break reminder and quiet hours (or "Let them choose"); those show as "Set by your family" in the child's Settings and can't be changed there. The child always sees that it's on and who with; only the grown-up can unlink. Time is only counted for a linked child (minutes a day, kept 14 days). The grown-up can't see messages or drawings.
- **Read aloud** (`readaloud.js`): a speaker on the tutorial's bubbles and the drawing lessons' steps, and "Read aloud" when you hold a message. The device's own voice: the words aren't sent anywhere.
- Tests: `two49` (Family view, close friends, levels, banners), `two50` (doodles, stickers, Read aloud in chats, Spot the Difference), `steps49` (streak freezes, the speaker), `two41` (12 frames). The database: 36 more checks.

## Update: the tutorial, learn to draw, comics and more
The product owner asked for all 10 suggestions, and "a super big tutorial
showing how to draw, account and all features instead of 5 steps in every
app" (the short tours are replaced: the owner chose that). Needs
`supabase/updates/update-21-filter-friends-comics-requests.sql` (after
update 20) for the word filter, suggestions, comics, requests and the
reward profile looks; the rest works without it.

- **The tutorial** (`tour.js`): 9 chapters: Welcome (the menu), Your account, Your Home page, How to draw (with "Try it" steps: draw a line, pick a colour, change the size, Undo), More drawing, Friends and chat, The Dashboard and friends, Games, Staying safe. New people get a card when they first log in: **Start the tutorial** or **Later** (once on their account). Played all together, the last step of each chapter is **Next chapter**, and it goes to the right part of Sunrise by itself (the drawing chapters start a new drawing called "Tutorial drawing" to practise on). **Stop the tutorial** stops it all. Help: **Start the tutorial from the beginning**, or any chapter on its own (ticks on the ones you've done), and 20 "How do I…?" answers. Account → Show me around plays the chapter for where you are. No tour pops up by itself any more. People who were here before get What's new instead of the card (it says where the tutorial is).
- **Learn to draw** (`js/editor/learn.js`, on the Home page above Colouring pages): Cat, Owl, Turtle, Rocket, Butterfly, 5 or 6 steps each. A new drawing ("Learn: Cat") with a steps window (Back, Next step, Finished!, ✕). Each step's lines are dashed red over the drawing, the steps before are faint (a canvas on top: never part of the drawing, and you can draw through it). Finished: the paint bucket is ready to colour it in. Leaving the drawing stops the lesson.
- **Comics with friends** (`comics.js`, Home card, `#comicDialog`): a title (or an idea), 3 to 6 panels, 1 to 5 friends. You draw panel 1, then each friend the next, in turn (they see the panel before theirs). The card says "Your turn in 1 comic!". When it's finished everyone in it sees the whole strip. The one who started it can delete it; kept 30 days.
- **Drawing requests** (`requests.js`, Home card, `#requestDialog`): pick a friend, say what to draw ("Draw me a dragon!"). They see "1 drawing to do for a friend", draw it in a quick window and send it back; you see it, and **Keep it** makes it one of your drawings. Up to 10 a day; kept 14 days. (Both use `padwindow.js`: the games' drawing board in a window.)
- **People you might know** (`suggest.js`, Chat → Friends, under your friends): friends of your friends (most friends in common first), with **Add**. Not people who let nobody add them, or who only let friends see their profile, or anyone blocked or already asked.
- **The rude-word filter** (update 21): the database stars out (****) rude words, and their -s, -ed and -ing, in messages, comments, post titles, polls, contests, comics, requests, group names, status lines and "About you", before anyone sees them. Whole words only ("Scunthorpe" stays). A starting list; the moderator changes it in **Reports → Blocked words**.
- **Take a break** (`breaks.js`, Settings → Feel → Take-a-break reminder: Off, 30 min, 1 hour (to start with), 2 hours): after that long on Sunrise (only while it's on screen; away 10 minutes or more starts again), a note at the top: "Time for a break?" with **5 more minutes** or **OK, I'll take a break**. Not over a window, a call or a game with friends.
- **Seasonal themes** (`seasons.js`, on the device's date): Christmas (1 to 31 December), Halloween (15 to 31 October), Valentine's Day (1 to 14 February) and New Year (1 to 7 January). A note on the Home page, the daily challenge from the season's ideas, its colouring pages first (Christmas tree, Snowman, Pumpkin, Ghost, Hearts, Fireworks) and its stickers first.
- **Make a book** (`artbook.js`, next to Save all): pick drawings and a name; a PDF (A4) with a cover (the name, by you, the date) and one drawing on each page with its name and a page number. Each drawing is opened in turn to make its picture, like Save all.
- **Rewards** (`unlocks.js`): the Gold brush (5 badges), the Galaxy brush (7 days in a row), the Galaxy profile background (win a game with friends), Gold shine background (10 badges), the Gold profile colour (10 daily challenges). Locked ones are greyed out with what to do; "Unlocked!" when you get one; the Badges window lists them under Rewards.
- **Teams in Draw Battle**: Everyone or **Teams** before Start. Team Red and Team Blue each draw together on one board (each line goes live to your team only), then everyone gives the other team's drawing 1 to 5 stars; the most stars (on average) wins.
- Tests: `two48` (suggestions, requests, comics), `steps49` (learn to draw, seasons, breaks, Make a book, rewards), `steps26` and `steps33` (the tutorial), `steps32` (Blocked words), `two47` (Teams). The database: 35 more checks.

## Update: polls, pins, contests and the moderator page
The product owner asked for all 10 suggestions, and for the owner to be
the moderator. Needs `supabase/updates/update-20-polls-pins-contests-moderator.sql`
(after update 19) for pins, polls, contests, the server's numbers in Your
month, and the moderator page; until it's run, those stay hidden or quiet
(a poll shows as words). Remix, Kaleidoscope, a photo to colour in, waiting
messages and Draw Battle work without it.

- **The moderator is the owner:** the admin, which Sunrise already had (the first account made on it: `admin_id()`, update 15). Account → Safety now has **Reports** (`moderator.js`, `#modDialog`, large): every report from the last 3 days (reports are still deleted after 3 days), To do / Dealt with / All. Each one shows who was reported, by whom, why, their words and the reported message. **Dealt with** ticks it off; **Warn** sends them a note they see once, the next time they open Sunrise ("A message from the person who runs Sunrise"); **Block…** for 1 day, 7 days or until you unblock them (the same block as the automatic one: no messages, friend requests or calls); **Unblock**. The red number on Me counts new safety alerts and reports to do. Nobody else can read reports or use these (`mod_reports`, `mod_handled`, `mod_warn`, `mod_block` check `am_i_admin()`).
- **Pinned messages** (`chatextras.js`): hold a message → **Pin**. A bar at the top of the chat ("Pinned · Sam: Meet at 4pm"): tap it to go to the message, ✕ to unpin. Anyone in the chat can pin or unpin; one at a time (`chats.pinned_message`, `pin_message`). Unsending the message (or the 7-day clean-up) unpins it. The others see it straight away (the chat's live channel: "changed").
- **Polls** (group chats: the chat's ⋮ → **Start a poll**, `#pollDialog`): a question and 2 to 4 choices. It's a message (`📊 Poll: …`), so it shows in the chat list and notifications; its choices are in `polls`, the votes in `poll_votes` (`new_poll`, `vote_poll`). Tap a choice to vote (again to take it back, or another to change); a bar shows how many picked each. A poll can't be edited.
- **Messages that wait for the internet:** sending with no internet keeps the message on the device (`sunrise-waiting-<your id>`), shown faded with "Waiting for internet…" and **Don't send**. It sends itself when the device is back online (and every 20 seconds while any are waiting, and after logging in). Words only (photos and videos are too big to keep waiting). A message the server says no to isn't kept: your words go back in the box, as before.
- **Remix** (`feed.js`): on a friend's post, **Remix** makes a new drawing of yours with their picture on it, called "Remix of Alex's Cat" (so the name says whose it was, wherever it goes).
- **Kaleidoscope** (Tools → Mirror: Kaleidoscope 4, 6 or 8): what you draw is turned round the middle that many times, and each copy mirrored too, like a snowflake. Dashed lines show the slices.
- **A photo to colour in** ("From a photo", the last card under Colouring pages): pick a photo, and Sunrise finds its outlines (where the colours change a lot) and makes them a colouring page, "Colouring: My photo", with the paint bucket ready. The photo isn't kept or sent: only the outlines are in the drawing.
- **Your month** (`recap.js`, a card on the Home page; last month's in the first week of a month): days you drew, your best streak, daily challenges, new drawings, games and wins, hearts on your posts, new badges, and your colour (the one you used most). A picture (1080 × 1350) to **Save** or **Share**. The drawings, games and hearts come from the server (`my_month`); the rest from your streaks and badges.
- **Contests with friends** (`contests.js`, a card on the Home page, `#contestDialog`): **Start a contest**: a theme (or "Give me an idea"), 1, 2 or 3 days, and up to 10 friends. Everyone in it posts one of their drawings (or starts a drawing for it) and votes for their favourite, not their own, until it ends. The most votes wins (a crown, and the **Contest winner** badge: 16 badges now). Only the people in it see it; the one who started it can delete it; kept 7 days after it ends. Up to 3 going at once each.
- **Draw Battle** (`battle.js`, Games, with friends, in one of your chats): everyone gets the same word and 60 seconds to draw it on their own board, then all the drawings show and everyone votes for the best (not their own, 25 seconds, or until everyone has voted). The most votes wins; Rematch and Play again; invites work like the other games. Up to 8 players; someone who comes in the middle watches until the next round.
- Tests: `two45` (pins, polls, waiting messages), `two46` (contests, Your month), `two47` (Draw Battle), `steps32` (the moderator page, warnings), `steps7` (Kaleidoscope), `steps43` (a photo to colour in), `two44` (Remix). The database: 49 more checks (pins, polls, contests, Your month, the moderator).

## Update: two homes (GitHub Pages and Cloudflare Pages)
From the product owner's review request: Cloudflare Pages is Sunrise's home
for new users; GitHub Pages keeps working for existing ones. Both use the
same Supabase project (accounts, database, notifications).

- **Sunrise's address is a setting** (`js/config.js`): `sunriseHome` (the address everyone new should use: `https://sunriseonline.pages.dev/hello`) and `sunriseOldHosts` (old addresses that still work: GitHub Pages, which may go private one day). Everything in the app uses them. To change the address: change `sunriseHome` there, or on Cloudflare set the environment variable `SUNRISE_HOME` (the build puts it in: `tools/build-site.sh`). Also put it in Supabase's Redirect URLs (SETUP-ONLINE.md, step 4), and optionally the notification function's `SITE_URL` secret.
- **Share Sunrise:** the QR code and the poster are made by Sunrise itself, from `sunriseHome` (`js/sharesite.js`, with the MIT QR code library in `js/vendor/qrcode.js`), so they follow the setting. There are no QR pictures to remake any more (`icons/sunrise-qr.svg` and `icons/sunrise-qr-poster.png` are gone). Checked: the QR code in the window and on the poster read back as exactly the address. The link to copy and send is the address too.
- **The offline helper** (`sw.js`): Cloudflare sends `hello.html` on to `hello`. A copy of a page that came through a redirect can't be shown as a page, so the installed Cloudflare app couldn't open offline, and the "new version" check always got the old saved page. Now it keeps a clean copy (under both names), treats `/hello` as the page (newest first), and offline it also finds the page without its `?app=…`. GitHub works as before. Test: `node tests/sw-test.mjs` (a pretend Cloudflare and GitHub; the old helper fails it).
- **Only Sunrise's own files on Cloudflare:** `tools/build-site.sh` copies them into `site/`, which Cloudflare publishes (its build settings: SETUP-ONLINE.md, step 5). `docs/`, `supabase/`, `tests/`, `tools/`, `CLAUDE.md` and `README.md` stay off the website. (No secrets were in them, and `.git` was never on it.)
- **Safety headers on Cloudflare** (`_headers`): no other website can show Sunrise in a frame; files are only used as what they are; the camera and microphone only for Sunrise; location, payments, USB and screen sharing off.
- **"Sunrise has a new home"** (`js/newhome.js`): only on the old address, on the login page or Home (never over a drawing, game, call or window). Open the new home; Turn off notifications here (if they're on in that browser, so alerts don't come twice); Not now (a week). It says that photos, videos and voice messages already received stay on the old website (they're only kept in the browser that received them).
- **Each website keeps its own things in the browser:** you log in again on the new one; received chat photos, videos and voice messages, unsent offline drafts, My Games scores and favourites and recent emoji stay with the website they were on. Everything kept with your account (drawings, settings, tours, profile, friends, chats) is on both.
- **Don't change** the manifest's `id`, `start_url` or `scope`, rename `hello.html` or move `sw.js`: installed apps from both websites depend on them.
- Tests: `steps30` (the new link and QR code, the note), `tests/sw-test.mjs`.

## Update: Recently deleted, the feed and more
The product owner picked 10 of the suggestions (all but "decide who it's
for"). Needs `supabase/updates/update-19-bin-feed-friends.sql` (after
update 18) for Recently deleted, the feed, the leaderboard and streaks with
friends; until it's run, those stay hidden (and deleting is for good, as
before). Quiet hours, Steady lines, Save all, colouring pages and Rematch
work without it.

- **Recently deleted** (`screens.js`, `#binDialog`): deleting a drawing (on its own or several at once) puts it in the bin for 7 days (`bin_drawing`): friends you shared it with can't see it, it comes off your profile's best art, and it doesn't count towards your 20 drawings. **Recently deleted (N)** next to Select on the Home page: **Restore** (`restore_drawing`; not if you already have 20) or **Delete for good** (asks first), and **Delete all for good**. After 7 days it's deleted for good the next time you're on the Home page (with its files). Only the owner can bin or restore (the app can't change `deleted_at` itself).
- **The friends' feed** (`feed.js`, "From your friends" on the Home page): **Post a drawing** (or **Post** on a drawing's card, which asks first) puts a small copy of its picture (like best art) in your friends' feeds for 30 days. Tap one to see it big (`#feedPostDialog`): who drew it and when, a **heart**, **comments** (up to 200 letters), **Report** (someone else's) or **Take it down** (yours). You can delete your own comments, and any comment on your post. Only you and your friends see a post (not blocked). Up to 5 posts a day, 30 comments an hour, your newest 20 posts kept; not while blocked by reports (update 15).
- **Quiet hours** (Settings → Feel): from / to (21:00 to 07:00 to start with, on the device's clock, past midnight works). Type a time ("9:30 pm", "21:30", "930": `readTypedTime`), or press the clock for the phone's own scrolling picker. Shown the way the device shows times (12 or 24 hours), with the time zone under them. Alerts still come, but without a sound or buzz; calls don't ring (they show, and become missed if you don't answer), and the message ding is off. The offline helper (`sw.js`, `quietNow`) reads them from a small saved note the page keeps (`shareQuietHours`, settings.js), so it works when Sunrise is closed. Kept with your settings.
- **Steady lines:** the "Smoothing" slider (Tools row) is now called **Steady lines** and is remembered with your settings (`look.steady`), on every device.
- **Save all my drawings** (`saveall.js`, **Save all** next to Select on the Home page): every drawing of yours as a PNG picture, in one zip file (`sunrise-drawings.zip`). A picture can only be made from the open drawing, so each one is opened in turn behind a progress window (nothing is changed or saved; **Stop** stops after the one it's on), then you're back on the Home page. The zip file is made in Sunrise itself (`makeZip`, the simple "stored" kind every device opens). Drawings shared with you aren't included.
- **Colouring pages** (`colouring.js`): Fish, Flower, House, Rocket, Tree and Snail under "Colouring pages" on the Home page (each card shows the page). The outlines are drawn on the drawing itself (not as shapes on top), so the paint bucket fills each part; it starts with the paint bucket and a colour.
- **Friends this week** (Games → My Games): you and your friends, most wins this week (from Monday) first. `count_game` now also keeps each game for 8 weeks (`game_results`); `friend_leaderboard()`.
- **Challenge streaks with friends** (today's challenge card): "With friends: Alex 4": days in a row you both drew the daily challenge (`friend_challenge_streaks()`), and "Alex drew today's challenge. Your turn!".
- **Rematch** on the Draw & Guess and Stick Brawl winner cards: the same as the game's Play again (everyone still in the room plays).
- **Two badges' worth of games**, from the last update, now also feed the leaderboard.
- Fixed while building it: `addComment` / `deleteComment` were already the drawing comments' names on `Server`; the feed's are `addPostComment` / `deletePostComment`.
- Tests: `two44` (new: feed, leaderboard, streaks with friends), `steps43` (new: colouring pages, quiet hours, Steady lines), `steps42` (Recently deleted), `two20` (Rematch, games counted), `steps35`, `steps38`. Database tests: 476 pass (49 new).
- **Real devices:** see [Device tests](#device-tests): "The newest things".

## Update: easier to use on every device

From a check of every screen at phone (375px), tablet (768px) and computer
(1280px) sizes: measured (buttons under 44px, text under 13px, anything
wider than the screen) and looked at. Nothing was wider than the screen.

- **Quick info** (`js/tips.js`): point at a button with the mouse, or hold it down on a phone or tablet, and a small bubble says what it does (its title, or the name of an icon-only button). Holding doesn't press it; a quick tap works as always. It shows on top of open windows too. Stick Brawl's buttons, the drawing, game boards and chat messages (things you hold down on purpose) don't get one.
- **Games on phones and tablets:** Speed Sketch shows the prompt and a **Start** button on the board itself (they were below the bottom of the screen). On phones the game's header is one short row ("Games", full screen, the chips) and the search bar is hidden in a game. Stick Brawl's "How to play" starts with the buttons on touch screens (the keys on computers). On computers the board is a little smaller, so Undo, Redo and Clear fit on the screen.
- **Fixed:** "Best art" showed with nothing under it on a profile with no art.
- **The drawing editor:** the tablet options bar goes onto more lines instead of being cut off at the side; on phones the tool dock fades at the end when there are more tools past it; Lighten and Darken have their own icons (a sparkle and a half-dark circle) instead of a sun and moon, which looked like light/dark mode.
- **Buttons big enough for a finger** (at least 44×44px) on touch screens and phone and tablet sizes (`screens.css`): windows, the top bars, log in, chat (the tabs, the buttons by the message box, the call buttons), the editor's options and zoom buttons, the quick colours, the game tools, Settings' colours. **Call back** in a chat is a button on touch screens. The log-in page's two text links keep their look with a bigger place to tap.
- **Each tour shows once on your account:** which tours you've seen is kept with your settings (`look.tours`, update 16's table), so a new phone, browser or the home-screen app doesn't show them again; a tour counts as seen as soon as it starts (leaving half way doesn't bring it back). Someone else logging in on the same device still gets theirs. Help → "Show me around" shows one again any time. (Tours seen on a device before this are added to your account when you log in.) Also: "Back to how Sunrise started" in Settings no longer forgets your muted calls or tours.
- **Reacting is holding, not pointing:** the ☺+ button that appeared when you pointed at a message is gone. Hold a message down (finger or mouse, half a second; it shrinks a little while you hold) for the reactions, Reply and the rest; right-click still works on computers. Tapping a reaction that's there already still adds or takes back yours.
- **Leaving a game with friends asks first:** in Draw & Guess, Pass the Picture or Stick Brawl with friends, "← Games", the menu, the top bar's Home/Games/Friends, the logo, Log out and Enter in the search box ask "Leave this game?" (Stay / Leave); closing or reloading Sunrise gets the browser's own question. Games on your own (and Stick Brawl practice) don't ask (`gameNow.withFriends`, `askToLeaveGame` in games.js).
- **Full screen shows only the part you play with** (phones and tablets; the button says "Full screen" / "Exit full screen" next to "← Games"). Draw & Guess: the word, the board, the guess box and Start / Next (moved under the board while it's on). Stick Brawl: the arena and its buttons. Pass the Picture: its board. Games on your own: the board and their buttons. The header, the banners, the cards beside a game with friends, Sunrise's top bar and the menu all go; a thin row keeps the clock and Exit. The board is as big as fits. On phones, Draw & Guess's colours go onto two lines (they made the board wider than the screen).
- **Clear** is last in the editor's ⋯ menu on phones and tablets (it was first, under your thumb). On computers it stays next to Undo.
- **No text smaller than 13px** (except the menu's words under icons and the red numbers): the 7-day note, message times, chat tabs, Help, Notifications, Settings hints, the Layers panel, the Games side panel, the Home page's labels, the log-in page.
- **Plainer words:** "You can have up to 10 chats (you have 3)" instead of "3 of 10 chats"; "These stay here for 3 days. Your messages are in Chat." in Notifications; the message box says "Message…" where there's little room.
- Tests: `steps40` (new: the bubbles); `two` and `two34` check the new words.

## Update: more on profiles
The product owner's "do all" on the 9 suggestions for profiles. Needs
`supabase/updates/update-18-profiles-more.sql` (after update 17). Until it's
run, profiles work as before (update 17), and Settings says the new parts
need update 18.

- **Who can see your profile** (Settings → Your profile): Everyone, Friends of friends, or Only friends. Anyone else sees only your name and picture ("This profile is private"). Someone you block, or who blocked you, never sees it (and isn't told). The database decides (`profile_card`), so it can't be got around: the words about you (`bio`) can't be read straight from the table any more, and best art only by people who can see the profile.
- **Who can send you friend requests:** Everyone, Friends of friends, or Nobody. Their profile then says "Not taking friend requests", and asking by username says so too (`send_friend_request` gives back `not-allowed`). A request they already sent you can still be accepted.
- **A status line** (up to 60 letters, "Drawing dragons"): on your profile, after your @username in friends' Friends lists, and in a 1-to-1 chat's top bar ("Online · Drawing dragons"). Friends get them with `friend_statuses()`.
- **A profile colour:** Sunrise (your main colour), Coral, Sky, Mint, Grape, Sun or Night, for the top of your profile, and a **profile background** behind the whole profile window: pictures (Sunrise, Sunset, Night sky with stars, Ocean, Forest, Candy) or the same plain colours, picked from little picture tiles like Chat background. Light and dark versions in `chat.css`; Night is dark in light mode too, with its own word and line colours.
- **Online now / Seen 2 hours ago** on a friend's profile. "Show when I'm online" in Settings turns off your green dot and your last seen together (`set_show_online`; `last_active` is kept separately from `last_seen`, which is wiped when you leave).
- **⋮ on a profile:** Report and Block (or Unblock); for a friend, the same menu as in Friends (Nickname, Mute, Unfriend…). The ⋮ menu now works inside windows: it goes in the window, in front of it (a popover), because everything outside an open window can't be tapped.
- **Best art, big:** tap a drawing on a profile (`#artViewDialog`, medium): its title, who drew it, ← → for the others, and **Like** (a heart). The cards show how many hearts. You can't heart your own; you see how many you got.
- **Games played and won** (all on your account now, not just on this device): a solo game counts when you start it; Draw & Guess, Stick Brawl (not practice) and Pass the Picture when one ends (`recordGame`, games.js; `count_game` on the server, at most once every 5 seconds a game). The profile shows games played, wins and the game they play most. Two new badges: **Winner** (win a game with friends) and **Champion** (win 10).
- **Badges** on profiles (hold one, or point at it, for its name), and **"You both know Charlie and 2 others"** with their pictures.
- Tests: `two41` (new, two windows: everything above, 50 checks). `steps18` counts 15 badges, `steps38` checks the new window's size. Database tests: 424 pass (54 new).

## Update: profiles, Call back, full screen games
From the product owner's list after the phone redesign. Needs
`supabase/updates/update-17-profiles.sql` (for the words and the best art).

- **Profiles** (`profile.js`, the `#profileDialog` window, medium size). Tap a name or picture: in Friends (and anywhere else people are listed, like Share), a 1-to-1 chat's top bar, a group's messages, or a chat's details (Members). It shows their picture, name (and real name, if you gave them a nickname), @username, **when they joined**, the **words about them** and their **best art**. The buttons depend on who they are: **Add friend** (not friends yet), Accept or Decline (they asked you), "Friend request sent", or **Friends** and **Message** (opens your chat with them).
  - **Your own: Account → Settings → Your profile** (at the top of Settings; Account → "Edit my profile" and Edit profile on your own profile go there). Everything about your profile in one place: your **picture**, **display name** (both moved here from the Account tab), **About you** (up to 160 letters) and **Best art** (up to 3 of **your own** drawings, not ones shared with you; Change, ✕ to take one off). "See my profile" shows it the way others see it. This part of Settings stays put while you change other settings (they redraw `#settingsLook` under it), so what you're typing isn't lost. A small copy of the drawing's picture is kept with your profile (480px, under 190 KB), so nobody can open the drawing itself. Deleting the drawing takes it off your profile.
  - On the server (update 17): `profiles.bio` and a `profile_art` table. Anyone logged in can see them; only you can change yours; the database checks the drawing is yours. Before update 17, profiles still open without the words and the art.
- **Call back:** a call message in a 1-to-1 chat with a friend (📞 Missed voice call, 🎥 Video call · 3 min…) says **· Call back**. Tap it and the same kind of call starts (`callAgainFromMessage`, calls.js). Holding it down still opens the menu, and it does nothing while you're picking messages.
- **Full screen games on phones and tablets:** every game has a button next to "← Games". The game fills the screen: no top bar, no menu, and where the browser can (Android, iPad), the phone's own bars go too. On iPhones websites can't hide Safari's bars, so only Sunrise's go. The button again, the phone's Back, or leaving the game ends it (`setGameFull`, games.js). Computers don't have it (the game already has room).
- **Notifications are on unless you turn them off.** If the browser already allows them, they're turned on when you log in. If it hasn't asked yet, your first tap in Sunrise asks (browsers, and iPhones especially, only allow asking after a tap). It asks once per device; turning them off in Account keeps them off on that device (`notificationsByDefault`, notify.js).
- **New friends get a private chat straight away:** accepting a friend request makes your 1-to-1 chat, so it's in Chats for both of you without pressing Message. (Not if one of you already has 10 chats: Message makes it later.)
- **The Home page's chat panel is gone** (it only showed on wide screens). Chat is in the menu; in a drawing, the chat is still in the right-hand panel (computers) or a sheet.
- **Fixed: "See requests" in Notifications did nothing.** It showed Friends in the Home page's chat panel, which was hidden on most screens. Now it opens the Chat app on Friends (in a drawing: its chat panel), with your requests at the top.
- Tests: `two39` (new, two windows): profiles, Add friend, Accept and Message from a profile, words and best art, Call back, See requests, full screen. `two` checks new friends get a chat, `steps38` the profile window's size. Database tests: 370 pass (17 new).

## Update: one menu, and the editor on phones

From a full review of every page at phone (375px), tablet (768px) and
computer (1280px) sizes. Sunrise had grown one screen at a time, so each
screen had its own top bar and its own fixes. Now there are three sizes for
everything: **phones** (under 600px), **tablets** (600–1023px) and
**computers** (1024px and wider). The designs are on the "Sunrise UI
Redesign" canvas (Claude artifact).

**Installing as an app (PWA)**
- Sunrise uses the whole screen on phones (`viewport-fit=cover`), and every page, the editor, the side panel and the notes at the top and bottom keep clear of the iPhone's notch, round corners and home bar (the "safe areas" part of `responsive.css`). Computers don't change.
- Heights use `100dvh` (the screen without the address bar) as well as `100vh`, so nothing slips under Safari's bar.
- The phone's top bar colour follows light and dark mode (two `theme-color` lines, and `js/theme.js` sets them to your choice).
- The manifest has an `id`, `lang` and **shortcuts**: long-press the installed app's icon for Draw, Chat or Games.

**The menu (instead of the Apps page)** (`css/nav.css`, `showNavFor` in `accounts.js`)
- The Home page, the Chat app and the Games app share one menu: **Home, Chat, Games, Me**. Phones: a bar along the bottom. Tablets: a strip of icons on the left (with light/dark, Notifications and Help). Computers: a side menu with words. A drawing and the log-in page have no menu.
- The **Apps page** isn't shown any more: logging in goes straight to Home, and anything that asked for the Apps page goes to Home (`showApps`). (Step 5 removed it completely.)
- **Me** opens the Account window, which now has **Share Sunrise**, **Install** and **Log out** at the top (the Account and Log out buttons on each page's top bar are gone).
- The Home page's chat panel only shows on screens 1280px and wider (Chat is one tap away).
- The **welcome tour** points at the menu and comes first on whichever page you land.

**The drawing editor on phones and tablets** (`css/editor.css`, `toggleEditorMore` / `toggleToolSheet` / `toggleEditorChat` in `canvas.js`)
- The top bar is **one row**: Home, the name, Undo, Redo, Delete (only when something's picked), Layers and **⋯ More** (Clear, Notifications, Chat, Share, Save Picture).
- The tools are a **dock at the bottom**: icons only, scroll sideways. Its first button is your colour: it opens a **sheet** with colour, quick colours, size, opacity and background (pressing the drawing closes it). Its last two open the **Insert** and **Tools** rows at the top.
- Properties and Layers slide in from the left (tablets too now). The chat is a **sheet** from the bottom (⋯ → Chat).
- On phones the drawing gets about 85% of the screen (it was about 55%). Computers keep the editor as it was; Cursor, Brush and Eraser have icons now, and Delete sits before Clear.

**Chat and Games on phones** (`css/screens.css`)
- Chat: the tabs are one slim row (search is an icon), the list uses the whole width, and an open chat gets the whole screen (the page's top bar and the menu step aside until you go Back).
- Games: each game is one row (picture, name, what it is, labels), so all 7 fit in about two screens (each card used to fill a screen). The top bar says "Games" with search on its own row.

**Pop-up windows** (`css/dialogs.css`, step 5)
- Every window's look is in one place now. Before, each window had its own border, padding and width in hello.html, and base.css, studio-theme.css and responsive.css changed them again with `!important`. Those are all gone; dialogs.css is loaded last, so it needs no `!important`.
- Computers and tablets: the same three sizes as before (small 440px, medium 620px, large 900px), never bigger than the screen.
- **Phones: every window is a sheet that slides up from the bottom**, the full width, with buttons big enough for a finger. Tapping the grey part above it closes it, like Escape (`js/ask.js`). No sliding with Settings → calm animations or the phone's "reduce motion".
- **The Apps page is gone** (its HTML, `css/apps.css` and its styles): the menu took its place. `showApps()` still works and goes to Home.

**The last of the review** (13 December 2026)
- **Offline from the first time:** when the offline helper (`sw.js`) installs, it saves the page and every css and js file it lists straight away (not just the files you've opened), so an installed Sunrise works without the internet from the start.
- **"A new version of Sunrise is ready":** an installed Sunrise can stay open for days. Each time you come back to it (and every 30 minutes) it checks the website; a new version shows a note at the top with **Reload** (your drawing is saved first) (`theme.js`).
- **Install screenshots:** the manifest has a wide picture (Home on a computer) and a narrow one (drawing on a phone), shown in Chrome's and Android's install box. `tests\screenshots.ps1` makes them again after a big change to the look.
- **Log in on phones:** a calm band (the sun circle overlapped the heading).
- **Lessons on phones and tablets:** the bubble sits at the bottom (above the tool dock or the menu), not over the drawing; the drawing lesson points at the tool dock, the colour button, + and ⋯ More (11 steps; computers still have 14), and the Help centre counts the steps for your screen.
- **Tidying:** the old phone rules for the editor in `responsive.css` (replaced by `editor.css`) are gone: 131 lines and 23 `!important`.
- **Fixed: answering a call from its notification.** Tapping a call's notification opened the chat, but with no way to answer: Sunrise had only just started and your friends list hadn't arrived, so the call (only friends' calls ring) was ignored. Now it gets the list first (`pickUpCallFromAlert`, calls.js; checked in `two34`).
- **Fixed: typing zoomed the page in on iPhones** (and it stayed zoomed in). Every box you type in is 16px on touch screens (`screens.css`), and iPhones and iPads are asked not to zoom in by themselves (`maximum-scale=1`, only for them: pinch zoom still works there).
- **Closing windows on phones:** pull a window down to close it (a handle at the top shows it; `ask.js`), and the long windows (Account, Keyboard shortcuts, Badges, History, Time-lapse, Palettes) have a ✕ at the top that stays as you scroll.
- **The drawing editor on computers and tablets** (from the design canvas; `css/editor.css`): the tools are a strip down the left (icons, the one you're using lit up), the options (colour, size, opacity, background) are a bar under the top bar, and the old Home tab is gone (the options are always there). Computers: a panel on the right with two tabs, **Layers** (Properties and Layers) and **Chat** (one thing at a time: your chats, or the open chat with Back); a new-message note opens the Chat tab. Tablets: the same top bar as phones (with Insert and Tools), and Layers slide in from the right. The tour points at the new places. Phones are as before.
- **Testing:** the tests moved into the project (`tests`, see [TESTING.md](TESTING.md)), with a much faster runner (the full suite: about 2.5 minutes, was over 10).

## Update: 11 December 2026

**Layers** (the box under the Layers list, for the layer you're drawing on)
- **Opacity:** how see-through the layer is (0–100%).
- **Blend:** Normal, Multiply (good for shadows), Screen (glow) or Overlay. It mixes the layer with what's under it, on screen and in saved pictures (PNG, JPG, PDF, SVG, GIF).
- **Alpha lock:** paint only on what's already drawn on that layer (shading inside a shape without going over the edge). Marked with a small lock in the list.
- **Duplicate** (a copy, just above) and **Merge down** (joins it, with its opacity and blend, onto the drawing layer under it).
- Each drawing layer has a small picture in the list. Undo, saving and drawing together all keep these.

**Ruler and reference picture** (Tools)
- **Ruler:** a straight edge over the drawing. Start a line on it (or near it) and the line follows it perfectly straight, even if your hand wobbles. Drag its middle to move it, drag an end to turn it or make it longer (hold Shift for steps of 15°). It shows its angle and length. It's never in the picture.
- **Reference:** pick a picture from your device. It shows in a little window you can move, resize and make see-through. It's only on your screen: never saved or shared.
- (The grid was already there: Tools → Guides.)

**Welcome tour and What's new** (`js/tour.js`)
- The first time someone sees the apps page, and the first time they open a drawing, a few bubbles point at the main things (Skip, Back, Next; Escape skips). Each account sees each tour once on each device. Account → **Help** → **Show me around** plays it again.
- After an update, a small **What's new** window lists what changed (once). To add news: put new lines at the top of `newsItems` in tour.js and change `newsVersion`. Brand-new people get the tour instead.

**New games**
- **Finish the Drawing** (on your own): a random squiggle appears; turn it into something. Then say what it is and save it to your drawings. "Another squiggle" for a new one.
- **Pass the Picture** (with friends, `js/online/pass.js`): pick a chat; 2 to 8 players. Everyone writes something; it's passed on: the next one draws it, the next one writes what they think the drawing is, and so on (one step for each player, at least 3). 45 seconds to write, 90 to draw (whatever you have is handed in when the time's up). The end shows how each one changed. If someone leaves, the game carries on without them. It uses the chat's game channel like Draw & Guess (no new database update); the two games never mix.

**Offline saving** (`js/online/offline.js`)
- If the internet goes, the drawing is kept on the device (the browser's IndexedDB) and the status says "Offline: kept on this device". A note shows at the bottom. When you're back online, it's saved to your account and taken off the device. If Sunrise was closed while offline, it's saved the next time you log in. (If a friend changed the same drawing meanwhile, the offline copy wins.)

**Report** (update 14, `js/online/report.js`)
- Report a message (hold it down or right-click it → Report), a friend (their ⋮ menu) or a friend request. Pick what's wrong (bullying, rude, spam, pretending to be someone else, something else), add words if you like, and optionally block them too.
- **Only you (the admin) can read reports:** Supabase → Table Editor → `reports`. Each has who reported, who was reported, a copy of the message (kept even if it's unsent), the reason and the words. Tick `handled` when you've dealt with it. Nobody is told, not even the person reported. Up to 10 reports a day each; the same message only once.

**Weekly challenge** (update 14, `js/online/weekly.js`)
- Each week (Monday to Sunday) has a theme (the same for everyone). A card on the home page shows it; Tools → **Weekly challenge** in the editor too.
- **Post** the drawing you're on (a small picture of it is posted; one a week, posting again replaces it), or "Start a drawing for it" from the home page. **Take it out** if you change your mind.
- **Vote** for your favourite of your friends' drawings: one vote a week (press again to take it back, or vote for another). You can't vote for your own.
- Only you and your friends see your drawing. **Last week's results** show the drawing with the most votes first, with a crown; its artist gets the **Weekly winner** badge (13 badges now). Older weeks are deleted.

**Every screen size** (`css/responsive.css`)
- **Phones:** the editor's top buttons become icons and each options row is one line you can scroll sideways. The Properties and Layers panel slides in from the layers button (×  to close), so the drawing gets the whole width. The Chat app shows the list of chats, then the open chat full screen with a **Back** button; its details slide over the chat. On the Draw home page your drawings come first, then the chat.
- **Tablets:** the chat details slide over the chat (they sit beside it on big screens). The editor hides its small logo to keep the buttons on fewer lines.
- Pop-up windows never go off the screen (they scroll inside).

**Later the same day: see-through, dragging off the page, smoother handles, more tools**
- **See-through background:** Home row → **Background**: White, **See-through** (a checkerboard shows where nothing is drawn; PNG, WebP and SVG pictures have no background there) or any **Colour**. JPG and PDF get white behind (they can't be see-through); the home-page picture too. Saved with the drawing; Undo and drawing together keep it (`js/editor/paper.js`).
- **Transparency for items:** select a photo, sticker, shape or text box (or several): Properties → **Transparency** (0–100%). Only the item fades, not its selection box. Saved pictures (and SVG) keep it.
- **Drag off the page to delete:** items can now go past the edge of the page. Drag one right off (not even a corner left on the page): it goes faint with a red outline and "Let go to delete". Let go and it's deleted (Undo brings it back). Partly on the page: it stays. Works for several selected at once.
- **Moving, resizing and turning, like Canva** (`js/editor/items.js`): round corner handles that stay the same size on the screen at any zoom; corners keep the shape (hold Shift to stretch a shape freely); pill-shaped **side handles** stretch a shape wider or taller; the round **turn handle** is under the item and clicks to 0°, 45°, 90°… when it's close (Shift: steps of 15°). A dark label shows the size or angle. While you move, resize or turn, the handles hide (just the purple outline), and the screen updates once per frame, so it's smooth. Pointing at an item shows a faint outline.
- **New tools** (Home row, `js/editor/moretools.js`): **Lasso fill** (K: draw round an area, let go and it's filled with the colour), **Clone** (C: Alt+click, or "Pick where to copy from" on touch screens, then paint to copy that part; a + shows where it copies from), **Lighten** (O) and **Darken** (D) (brush over what's drawn for highlights and shadows; only on what's drawn on that layer). They all respect alpha lock, Undo and drawing together.

**Fixes and game invites (later still)**
- **Ruler:** it couldn't really be moved. It's drawn again as it moves, which threw away the bit you'd pressed (and with it, the drag). Now the drag follows the pointer on the ruler's own layer, which stays.
- **Reactions:** hold the message down (the ☺+ button that showed when you pointed at a message was removed on 15 December 2026).
- **Game invites** (`js/online/invites.js`): "Invite the chat" (Draw & Guess and Pass the Picture, before or after a game) sends a message with a **Join** button: press it and you go straight into the game (a drawing you're on is saved first). It works until the game ends, or the person who invited leaves: then the message changes to "The … game has ended" and the button goes. In a **1-to-1 chat**, your friend also gets a **pop-up** straight away, on any Sunrise screen: Join or Not now (it goes away after a minute; the Join button stays in the chat).
- **Pass the Picture with 2 players:** before, you'd write something, your partner drew it, and then you guessed a drawing of your own words. Now, with just 2 players, Sunrise picks a secret thing for each of you to draw, and you guess each other's drawings. With 3 or more, it's the same as before (nobody ever sees their own chain until the end).

**Safety, picking several, and a QR code (later still)**
- **Reports last 3 days at most**, then they're deleted (an hourly job, and old ones go whenever a new report comes in).
- **Automatic safety blocks** (update 15, `js/online/safety.js`): when **5 different people** report the same person, Sunrise stops them sending messages, friend requests and calls: for **7 days** the first time; if 5 people report them again after that, **until the admin unblocks them**. They can still draw, play on their own and read messages, and a note in their chats says why (and until when). The same person reporting twice counts once; reports from before their last block ended don't count again.
- **The admin** is the first account ever made on Sunrise (the product owner). The admin can't be blocked this way. When someone is blocked, the admin gets a pop-up when they log in and a red number on Account; **Account → Safety** shows who, until when, the reasons, copies of the reported messages, and **Unblock now**. Nobody else can see reports, blocks or alerts (the database checks).
- **Pick several on the canvas:** the **Pick several** button (next to Cursor): tap things to pick them, tap again to un-pick (like Shift+click, for touch screens too). Drag one to move them all; **Delete** says how many ("Delete 3"). **All** picks everything (Ctrl+A).
- **Pick several messages:** the chat's ⋮ menu → **Select messages** (or "Select" on one of your messages): tap your messages to tick them, then **Delete** (they're unsent for everyone). Only your own can be picked. **All mine** ticks all of yours; Cancel stops.
- **Share Sunrise with a QR code** (`js/sharesite.js`): the **Share** button on the apps page (and on the login page, and Account → Help) shows a QR code that opens https://sunriseonline.pages.dev/hello (since December 2026: Sunrise's new home; it was the GitHub address before) when scanned with a phone camera, the link with **Copy link**, **Send the link** (phones), and a **poster to print** (made on the spot, as a picture). The QR code and the poster are made from the address in `js/config.js` (`sunriseHome`), so changing the address there is all it takes.

**Fixed:** a test of Draw & Guess sometimes failed (it read the game from the player who had just left). It was the test, not Sunrise.

## Update: calls everywhere, Stick Brawl, lessons

Some people tried Sunrise and found the features hard to use, even with the short tour. Calls only rang while Sunrise was open, and new messages were easy to miss. This update deals with all of that.

**Lessons and the Help centre** (`js/tour.js`)
- Every part of Sunrise has a tour the first time you open it: the apps page (7 steps), the Draw home page (5), a drawing (the **Drawing lesson**, 14), Chat (7) and Games (4). Each shows how far along you are.
- **"Try it" steps:** the bubble asks you to do the thing (draw a line, pick a colour, change the size, press Undo, open Insert, open Friends...). The spotlight glows green; when you do it, it says "Nice! You did it." and moves on by itself. **Skip this** skips one step; **End tour** stops.
- One tour leads into the next: the apps tour ends with "Open Draw", the home page tour with "pick a card", and then the drawing lesson starts.
- **Help** (a ? button in every app's top bar, **Help** on the apps page, Account → Help → **Lessons and help**, and the keyboard shortcuts window): all 5 lessons to play again (with a tick for ones you've done), 9 answers to "How do I…?", What's new and the keyboard shortcuts. Starting a lesson goes to its part of Sunrise first. (The Drawing lesson asks you to open a drawing, then starts.)

**Calls when Sunrise is closed** (`sw.js`, `js/online/calls.js`, the `send-notifications` function)
- With notifications on (Account → Notifications), a call **rings on the phone or computer even when Sunrise is closed** or in the background, including the lock screen: the device's notification sound and buzzing, again every 4 seconds for up to 40 seconds, like a phone call. It has **Answer** and **Decline** buttons.
  - **Answer** opens Sunrise and connects the call straight away.
  - **Decline** tells the caller "can't talk right now" without opening Sunrise.
  - **Tapping the notification itself** opens Sunrise with the incoming call screen.
  - If the caller hangs up first, the notification changes to **Missed call**.
  - Answering or declining on one device stops the ringing on your other devices.
  - When Sunrise is open in front of you, Sunrise rings by itself instead (no notification).
- **Limits of websites (iPhone especially):** a website can't show the real full-screen phone call screen (that's only for apps from the App Store or Play Store), and it can't choose its own ringtone: it uses the device's notification sound. On **iPhone and iPad**, Sunrise must be added to the Home Screen with notifications on; Apple shows no Answer/Decline buttons and rings once, so tap the notification to see the call. Android, Windows and Mac show the buttons and ring repeatedly. Do Not Disturb / Focus can silence it, like any notification.
- **How it works:** a second webhook sends each new call note to the same `send-notifications` function. For "ring" it sends a call alert (it only lasts 45 seconds, and is marked urgent so phones wake up). "Hangup" before anyone answered becomes Missed call; "answer" and "decline" stop the ringing elsewhere. The Decline button carries a one-off pass the function makes with the webhook secret, which only works for that one call. The calls themselves still go straight between the two devices.
- **Opening Sunrise yourself while a call rings** (or coming back from the home screen): Sunrise looks for a friend's call that's ringing right now (from the last minute) and shows it, so you can still answer. A call you already declined, answered on another device, or that was hung up doesn't come back.
- **Fixed (after the first try):** tapping a call notification opened Sunrise without the call. The notification's link says which call (and Answer), but Sunrise tidied its web address before reading it. Now it reads it first.
- **The incoming call screen** (in Sunrise) now fills the whole screen like a phone: a big picture, the name, "Sunrise voice call…", and big round **Decline** and **Accept** buttons with their names under them.

**Calls keep going on the lock screen and home screen** (`js/online/calls.js`)
- During a call the screen doesn't turn off by itself (a "wake lock"), and the phone is told a call is playing (the "media session"): Android shows it on the lock screen with Hang up and Mute.
- If the phone pauses the microphone, camera or sound anyway while it's locked or Sunrise is in the background, they start again by themselves when you come back (the new microphone is swapped into the call, so nobody has to call again).
- A call that loses its connection while the phone is locked waits up to 45 seconds to come back (10 seconds when Sunrise is on the screen) before it hangs up.
- **Their voice keeps playing when you leave Sunrise:** it always plays in its own invisible sound player, even in video calls (the video picture is muted). Phones pause videos in the background but keep sound going; before, a video call's voice came from the video, so it went quiet. Every few seconds Sunrise also checks the sound is still playing, and starts it again if the phone stopped it.
- **"Alex's microphone is paused":** when the other person's voice stops arriving (their phone paused their microphone, like an iPhone when they leave Sunrise), the call window says so, so it doesn't look like the call broke. It goes away by itself when their voice is back.
- **Limit:** iPhones pause a website's microphone while the screen is locked (only App Store apps can keep it). Pressing the lock button mid-call on an iPhone pauses your voice until you unlock; it then comes back by itself.

**Notifications while you're busy (like watching YouTube)** (`sw.js`, the `send-notifications` function)
- **Fixed:** only the first message from a chat made a sound. Each chat has one notification that new messages replace, and a replaced notification is silent unless it's told otherwise. So if you didn't clear the first one (like while watching a video), the rest arrived silently. Now every new message beeps and buzzes.
- Messages (and "Missed call") are sent as **urgent**, like calls, so a phone that's saving battery shows them straight away instead of later.
- **The phone's own settings still decide**: a video or game mode can hide pop-ups while something plays full screen, and notifications use the **ring/notification volume**, not the media volume YouTube uses. Android: Settings → Apps → Chrome (or Sunrise) → Notifications → the Sunrise site → "Pop on screen" and a sound. iPhone: Settings → Notifications → Sunrise → allow Sounds and Banners; Focus modes can silence it.
- The function must be deployed again for the "urgent" part (SETUP-ONLINE.md, step 6g, part 1).

**Huawei phones and mainland China**
- **Notifications:** on Android, websites' notifications go through Google's service. Huawei phones made since about 2019 don't have Google's services, and Google is blocked in mainland China, so notifications when Sunrise is closed usually can't arrive there. (Older Huawei phones with Google Play, and Honor phones, work like any Android.) Sunrise now says so clearly (`js/online/notify.js`):
  - On a Huawei phone, or a device set to China's time zone, Account → Notifications warns before you try ("Many Huawei phones can't get notifications from websites…"). You can still try.
  - If turning them on fails, it explains why, and that **calls and messages still reach you while Sunrise is open** (it rings and pops up there). It remembers this for next time.
- **Calls:** the "connection helpers" (STUN servers) that tell each browser its address on the internet were only Google's. Now there are backups that aren't Google's: Cloudflare's, and Xiaomi's (`stun.miwifi.com`), which works in mainland China. The browser asks them all at once and skips any it can't reach, so this costs nothing elsewhere. (A call can still fail on networks that block direct connections, like some schools; that would need a paid "TURN" relay server.)
- **Fonts** come from Google Fonts, which is blocked in China: Sunrise then just uses plainer fonts. GitHub Pages and Supabase may be slow there too.

**The call window** (`js/online/calls.js`)
- **Move it:** drag the bar at its top.
- **Resize it:** drag its bottom-right corner (video calls get a bigger video).
- **Shrink it:** the small button at its top right makes it one line (who, the time, mute and hang up). Press it again for the big window.
- Where it is, its size and small-or-big are remembered on that device, and it always stays on the screen.

**New messages while you're elsewhere in Sunrise** (`js/online/msgalert.js`)
- A note slides down at the top with the person's picture, name and message (and a soft ding), wherever you are in Sunrise (drawing, games, the apps page...). Tap it to open the chat: in a drawing or on the Draw home page the chat opens in its panel (your drawing stays open); anywhere else, the Chat app opens. It goes away after 7 seconds. Muted chats don't get one, and neither does the chat you're looking at.
- A red number on the **Apps** buttons (Games, the Draw home page), the drawing's **Home page** button, and the Chat card on the apps page says how many messages you haven't read.
- **Fixed:** a message in the chat that was open was marked as read even when you were somewhere else (like in Games), so it never showed as new. Now it's read only when you can see it, and it's marked read when you come back.

**Draw & Guess: harder and more fun** (`js/online/games.js`)
- **3 guesses each turn:** three dots under the guess box show how many you have left. After 3 wrong guesses you can only chat until the next word. The turn ends when everyone has guessed it or run out of guesses ("Nobody got it!"), or the time is up.
- **Easy, Medium or Hard:** the drawer picks one word of each. Medium words are worth ×1.5 points, Hard ×2 (for the guessers and the drawer). The guessers see "×2 points" on the word line.
- **1 to 5 rounds** (3 to start with).
- **The winner screen** at the end: a trophy, the winner's picture (or "It's a tie!"), their points, and everyone's scores.
- If you've guessed it, you can't type the word to the others either.
- **Phones:** the guess box is now right under the drawing (it was at the very bottom of the page), with a green outline while you can guess.

**Stick Brawl** (new game, `js/online/stickman.js`)
- Stick people fight on floating islands. **2 to 4 players** from one of your chats (with Invite the chat, a Join button and the pop-up, like the other games), or **Practise against Sunrise** on your own.
- **Keys:** A/D or the arrows to run; W, Up or Space to jump (jump again in the air); S or Down to drop through a thin platform (or fall faster); **J** to punch (quick), **K** to kick (slower, much stronger). Phones and tablets get 6 big buttons.
- Each hit adds **damage %** (shown above each player): the more damage, the further you fly. Fall off the island and you're out until the next round (whoever hit you last gets the KO). The game is played in rounds, first to 3 wins (see "The Games redesign" below). The end shows the winner and everyone's KOs. Your wins are counted on the game card.
- 3 islands: Sky Island, Twin Peaks and Night Bridge.
- **Drawing things** (`js/online/stickdraw.js`): draw on the arena with the mouse (or a finger) and Sunrise works out what you drew from its shape:
  - **A straight line → a sword:** you hold your own drawing. Punch (J) swings it: it reaches further (56 instead of 34) and hits harder (10% instead of 7%). It lasts 12 seconds.
  - **A zigzag → lightning:** punch to zap forward (about 420 game pixels, 9%). Once.
  - **A circle → a bomb:** punch to throw it. It explodes when it hits someone, lands, or after about 1.7 seconds (15%, and it throws people far). Once.
  - **A box, drawn in the sky → a falling block:** a wooden crate falls from where you drew it. It hurts whoever it lands on (12%), then it's a platform for 8 seconds. Drawn too low (near the island), Sunrise says to draw it up in the sky.
  - Anything else: "Couldn't tell what that was" with what to try.
  - **Ink:** you need a full ink bar (top left of the arena) to draw. It fills again in 5 seconds, so nobody can draw all the time. Falling off loses what you hold.
  - **How it tells shapes apart:** a closed shape is a box if it has 3 or more corners (sharp turns of more than about 58°, measured a little apart so rounded hand-drawn corners still count), or if it fills more than 86% of the tightest box round it at any angle (so a tilted square still counts); otherwise a circle if it fills 45–86% (a circle fills about 79%). (Fixed: hand-drawn squares, with round corners or tilted, used to come out as bombs.) Checked with 300 made-up hand-drawn squares (all right) and 300 wobbly circles and ovals (about 299 right). An open stroke is a line if its ends are nearly as far apart as its length, a zigzag if it has 2 or more sharp turns (over 65°).
  - **Live games:** your weapon (and your drawing of it), blocks, bombs and lightning are sent to the others. Like punches, each device only works out what happens to its own stick person.
- **Which key does what:** the Controls card (it was a bar under the arena) shows the keys (A D move, W jump, S drop, J punch, K kick) and what to draw. At the start of each game, a yellow bubble over your stick person says "J punch · K kick" (on touch screens: the buttons), and while you hold something it says what J does ("J: swing", "J: zap!", "J: throw").
- **How it works:** each device runs its own stick person and sends where it is about 12 times a second (less when standing still) through the chat's game channel (no database update). When your punch touches someone, their device is told and they fly. 4 players send at most about 48 messages a second, inside the free plan's limit.

**Settings: make Sunrise your own** (`js/settings.js`)
- The Account window has 3 tabs: **Account** (profile picture, notifications, drawing space, badges, email, password), **Settings**, and **Help** (the lessons, "How do I…?", Show me around, What's new, Share Sunrise).
- **Settings** only changes how Sunrise looks and feels, never how anything works (the product owner's rule: "customization, not systems"):
  - **Light or dark:** Light, Dark, or Like my device.
  - **Main colour:** 9 colours or any colour you pick. It changes the buttons, highlights and links, in light and dark mode.
  - **Your messages:** the colour of the messages you send. It follows the main colour unless you pick one.
  - **Chat text size:** Small, Normal, Large or Extra large.
  - **Chat background:** Plain, Dots, Soft colour, Sunset, Night sky or Paper (each has a dark-mode version).
  - **Background:** the colour behind everything (9 colours or any colour). It uses a soft version of the colour (and a very dark one in dark mode), so words stay easy to read.
  - **Font:** Sunrise (Inter), Rounded (Fredoka), Modern (Poppins), Classic (Playfair Display) or My device's. Only Sunrise's own words change; text in drawings keeps its font.
  - **Switches:** message pop-ups, the message sound (calls always ring), and animations (off is calmer).
  - **Back to how Sunrise started** undoes them all (light or dark goes back to "Like my device").
- **Settings follow your account** (update 16): they're kept in your account (the `user_settings` table, which only you can read or change), so they're the same on every device you log in on. Sunrise loads them when you log in, and again when you come back to it after a minute away (in case you changed them on another device). A copy stays on the device, so Sunrise shows your colours straight away, even on the login page. The sun/moon button counts as a setting too. Without update 16 they're just kept on each device.
- **Display name** (Account tab): what everyone sees, 1 to 30 letters (extra spaces are tidied). The username never changes, so friends can still find you. Friends see the new name the next time their chat list updates (it now takes the newest names from it straight away).
- **Names must be different in every file:** the first try at this used `applyLook`, which the drawing editor already had (for items). The editor's one silently replaced it, so the colours didn't change. Now it's `applySettingsLook`.

**The Games redesign** (from the product owner's mockups)
- **Top bar** (Games app): the logo, **Apps**, the game you're in, **Home** (your drawings) / **Games** / **Friends** (Chat → Friends), a **search** box (it narrows the games list; Enter with no game matching looks for a friend with that name), **Share**, **Save Picture** (shows while a game has a drawing to save), then light/dark, Help, your picture (Account) and Log out. On phones it's two rows (light/dark and Help are in Account there).
- **The menu:** a "Pick a game" banner, a card for each game with a picture, labels (With friends or Solo, your best, New), a star to make it a favourite, and **Play**. Beside it, **My Games**: total wins (Draw & Guess and Stick Brawl), games played, friends, your best scores (View all), and your favourite games. All kept on the device (`sunrise-game-stats`, `sunrise-game-favourites`).
- **Every game** has a header card (← Games, the game's picture, its name and a line about it, and chips like the timer, your best, the round), the board in a card, and cards on the right (`gameScreen`, `sideCard`, `statCards`, `gameChip` in games.js). The board's tools are one bar: pen and rubber, 3 sizes, 9 colours, Undo, **Redo** (new) and Clear.
  - **Speed Sketch:** a "Quick!" banner over the board; the prompt card ("Draw… a bird's nest"), Time limit (30/60/90 s), Start, Another prompt, I'm done, Save to my drawings. The header counts your sketches.
  - **Trace It:** the shape you're tracing with your best, **Accuracy** and **Coverage** cards (filled in after Done), and "Choose a shape" tiles.
  - **Memory Draw:** "1 Memorize → 2 Draw" steps over the board with a filling line; the picture also shows small on the right with the seconds; **Similarity** and **Best** cards; Show me, Check my drawing, Show another, Save to my drawings.
  - **Finish the Drawing:** the tools above the board; "Turn this random squiggle into something!", your progress (a tick for each one finished), New squiggle / I'm done, Save, and "Need inspiration?" pictures.
  - **Draw & Guess:** the word banner with its **Category** (Animal, Person, Place, Vehicle, Nature, Food, Idea or Thing: a hint for the guessers); the tools in a column beside the board, colours and sizes under it, the guess box right under the board; on the right: whose turn it is, Players with scores, Chat (with pictures, names, times and a "Correct!" badge) and **Round info**; Invite friends and Start. Redo is shared with the others like Undo.
- **Pass the Picture** (`js/online/pass.js`, `css/pass.css`), for 3 or more players: a banner, "Step N of M" with a bar, the chain as cards joined by arrows (**Write** → **Draw** → **Guess** → **Pass/Next up**), and on the right the players (green dot = still here) and a **Round progress** timeline. While playing you still only see the step before yours. The album shows each chain as cards ("Correct!" when a guess matches the first words, ignoring capitals and a/an/the; "Changed!" when the last one doesn't), with ‹ › to switch chains, and **Start new round** / **Play with friends**. With exactly **2 players it looks and works exactly as before** (the product owner's choice).
- **Stick Brawl** (`js/online/stickman.js`, `css/stick.css`):
  - **Rounds, first to 3 wins:** each round everyone has 1 life (damage still makes you fly further). Last one standing wins the round; after 90 seconds the lowest damage wins it (a tie: nobody). Then "X wins round N!", and the next round starts by itself (everyone back, no damage, ink full, blocks cleared). 3 round wins wins the game.
  - In live games the one who pressed Start decides when a round ends and tells the others (if they leave, the next player does). If that message doesn't come, each device decides after 2.5 seconds, so a game can't get stuck. Every message says which round it's for.
  - **The screen:** a header card (First to 3 wins, Round N, the clock), the arena with score chips, Practice solo / Invite friends / Play again under it; on the right **Players** (damage, wins, a crown for the leader), **Controls** (W jump, A S D move, J punch, K kick, and what to draw) and **Game status** (3 win dots each).
  - **Smoother stick people:** arms and legs bend at elbows and knees; poses blend (standing, running with a lean, jumping, falling, punching, kicking, swinging a sword, getting hit and tumbling, landing); motion lines, hit sparks and a shadow. They're drawn from what each device sends (so the others look as smooth as you).
  - The islands are faceted pastel rocks (lavender, pink, or dusk blue with stars).

**Fixes: Pass the Picture getting stuck, and sounds on iPhone**
- **Pass the Picture could get stuck** after handing in (seen in 1-on-1 games): if one message got lost on the internet (someone's drawing, or "move on"), everyone waited for ever. Now, while you're waiting, Sunrise sends your entry again every 4 seconds; whoever is in charge answers a repeat by sending "move on" again (even after the game has ended, so a player who missed the end still gets the album). A late copy still goes in the album. Tested by losing messages on purpose: the old version got stuck, the new one carries on within a few seconds.
- **Sounds on iPhones and iPads** (`js/sound.js`): they only let a web page make sound after you tap it, and a sound player made later stays silent. Sunrise now has one sound player for all its sounds (the message ding, the call ringtone), switched on by your first tap or key press, and woken again when you come back to Sunrise. The iPhone's silent switch still silences it, like any app. A tap on a voice message or video, or any tap while one plays, leaves it alone: on iPhones, switching it on takes the speaker from the voice message (every voice message played silently the first time, December 2026).
- **iPhones switched Sunrise's notifications off** (no alerts at all, no sound): an iPhone requires every alert a website gets to show something, and switches its alerts off after a few that don't. Sunrise's background helper (`sw.js`) didn't show anything for "stop ringing" (a call answered or declined) or for a call while Sunrise was open. Now every alert shows something on iPhones and iPads (a quiet "Call ended" note).
- **Turning them back on by itself** (`js/online/notify.js`): when you log in or come back to Sunrise, if you turned notifications on for this device but the phone has dropped them, Sunrise turns them on again. If the phone needs a tap for that, a banner at the bottom says "Your phone turned off Sunrise's notifications" with **Turn them on again** (or, if they're blocked, where to allow them).
- **Messages that came while you were away** (the phone locked, or in another app, where Sunrise is paused): coming back shows the note at the top for the newest one ("+N more") with the ding.
- **The sound player** is switched on again with every tap (iPhones switch it off whenever Sunrise goes to the background).
- **Notifications on iPhone's lock screen:** a website can't choose how the lock screen shows them, or their sound (Apple decides). What the phone's owner can set: Settings → Notifications → Sunrise → Allow Notifications, Lock Screen, Banners and **Sounds** on; Settings → Notifications → **Display As → List** (so new ones show in full instead of in a pile at the bottom); no Focus / Do Not Disturb / Scheduled Summary for Sunrise; the silent switch off. The screen lights up for a notification unless the phone is face down or in a Focus.

**Notifications, a slimmer call, and no more Inbox**
- **Notifications** (`js/online/notices.js`): a bell with a red number next to your picture in every top bar (the apps page, Draw, a drawing, Chat, Games). It opens a panel with, newest first:
  - **Calls:** "Missed voice call from Alex" (with **Call back** and **Open chat**), "You called Alex: no answer", "Video call with Alex ended · 12 minutes".
  - **Game invites:** "Alex invited you to play Stick Brawl" with **Join** while the game is on ("…game has ended" after).
  - **Drawings shared with you:** **Accept** (it opens) / **Decline**.
  - **Friend requests:** **See requests**.
  - Not normal chat messages. Kept for 3 days. Opening the panel marks them seen (the red number goes; things waiting for your answer keep counting). The × clears one.
  - Nothing new is stored on the server: calls and game invites are already chat messages ("📞 …", "🎮 …"), so Sunrise reads those from the last 3 days in your chats (`Server.recentNotices`); shared drawings and friend requests come from the server as before. So it's the same on every device. What you've seen and cleared is kept on the device.
- **A call coming in** is a slim bar across the top (their picture, name, "Sunrise voice call…", and round Decline and Accept buttons), not the whole screen.
- **The Inbox on the Draw home page is gone.** Sharing a drawing now also sends your friend a message in your chat: "🎨 Sam wants to draw "Bear" with you!", with **Accept** and **Decline** in the chat while it's waiting. They also get a pop-up (like a message, with Accept and Decline) and it's in their Notifications. Because it's a chat message, it also reaches them as a notification when Sunrise is closed.

**Muting calls, one call bar, and every pop-up in one place**
- **Mute calls from someone:** a friend's ⋮ menu (in the chat or the Friends list) has **Mute calls** / **Unmute calls**, and a call coming in has a small bell button to mute that person straight away (the ringing stops). Their calls then don't ring or pop up for you: they hear "didn't answer" after a while, and it's in your Notifications as "Missed voice call from Alex (muted)". The list is part of your settings, so it follows your account (update 16), and the `send-notifications` function checks it before ringing your phone or sending "Missed call" (deploy the function again: SETUP-ONLINE.md step 6g, part 1).
- **One call bar:** calling someone and someone calling you look the same: the slim bar across the top with their picture and name ("Calling…" with Hang up, or "Sunrise voice call…" with Decline and Accept). Once it connects, it's the call window you can move, resize and shrink. (The old full-screen look is gone.)
- **Every pop-up in the same place and style** as the share invite: a white card at the top middle (the game invite, "the call ended", the safety alert, "your phone turned off Sunrise's notifications").
- **The Account window is the same width on every tab** (Account, Settings, Help): wide on computers and iPads, with Account and Settings in two columns. (A first try made only the Settings tab wider, so the window changed size when you switched tabs: the product owner rightly said no.)
- **Every window has one of three sizes** (`css/responsive.css`, loaded last), instead of each having its own width (there were about 12 different ones):
  - **Small, 440px** (questions and short forms): Sunrise's own question box, Clear, Delete drawing, Move drawings, New group, Send to a chat, Adjust colours, Share, Share Sunrise, Report.
  - **Medium, 620px** (lists and options): Save picture, Page size, History, What's new, Badges, Keyboard shortcuts, Palettes, Safety alerts.
  - **Large, 900px** (lots in them): Account, Help, the weekly challenge, Time-lapse, Photos.
  - Every window: never wider than the screen (12px gap each side), never taller (it scrolls inside), the same rounded corners, border and shadow. **Phones:** every window is nearly the full width (8px gap), with a little less padding.
  - A test opens every window on a computer-sized screen and checks its width (`steps38`); screenshots checked computer, iPad and phone sizes.

**Sharing:** pressing **Accept** on a shared drawing in the Inbox now opens it straight away.

**For testing:** `run1.ps1 -names steps33` (lessons, Help, Stick Brawl practice) and `two34` (Draw & Guess, Stick Brawl with 2 players, the message note, shared drawings, calls from a notification, the call window).

## The apps page

- **You have to log in first** (product owner's choice). Opening Sunrise (or index.html, which just sends you to hello.html) shows a short loading screen, then the **log in / sign up** page if you're not logged in.
- After logging in you land on the **apps page**: **🌅 Sunrise** with three big cards, **🎨 Draw**, **💬 Chat** and **🎮 Games**, and your picture, ⚙ Account and Log out at the top.
- **Draw** opens the drawing app, exactly as before. **Chat** opens **Sunrise Chat**: the same chat as in Draw, but full screen (chat list on the left, messages on the right). Everything works the same: friends, groups, photos, videos, unsend, edit, typing, mute, online dots.
- Both apps have a **⌂ Apps** button, and their logo ("🎨 Sunrise" or "💬 Sunrise Chat") also goes back to the apps page. Switching is instant (no reload), so chats stay connected.
- The address remembers which app you're in (`hello.html?app=draw`, `?app=chat` or `?app=games`), so refreshing keeps you there. Logging out (and back in) starts again from the apps page.

## Saving space

(10 December 2026.) A drawing's pictures (each layer, photos and stickers, animation frames, its versions and the small picture for the home page) are kept as **files** in a private storage area ("drawing-files"), in a folder for each drawing, instead of as text inside the database. Only a short name for each one stays in the database. Nothing changes for anyone using Sunrise. (The code is in `js/online/files.js`.)

- **Files, not text:** text in the database is a third bigger, and database space is the expensive kind (Pro: 8 GB database, but 100 GB of files).
- **Empty layers** aren't saved at all, and the **empty edges** round a drawing are cut off (and put back when it's opened). On a test sketch the layer went from 36,910 bytes (as text) to 4,883 (87% less).
- **Kept once:** a file is named after what's in it, so a photo that's in the drawing and all 10 versions, or a background that's the same in 20 animation frames, is only stored once. A version now takes about 1,200 characters in the database.
- **WebP or PNG:** layers are saved as WebP when the browser can do it without changing a single pixel (checked once, when Sunrise starts), otherwise PNG. Chrome and Edge change the soft edges of strokes very slightly in WebP (by up to 2 out of 255, a little more every time it's saved), so they use PNG, which is always exact. (WebP would have been about 30% smaller again.)
- **Tidying:** when you leave a drawing (at most once an hour), files nothing uses any more (older copies of a layer you changed) are deleted, if they're over 30 minutes old (so a friend drawing with you never loses one they just added). Deleting a drawing, or your account, deletes its files.
- **Old drawings** move over by themselves the next time they're changed and saved. Old versions stay as they were until newer ones replace them.
- **Without update 12** (or if something goes wrong with the files), drawings are saved the old way, inside the database, so nothing is ever lost.
- **Up to 200 MB each** (update 13): everything in the drawings you own counts (their layers, photos, frames and versions, even what friends drawing with you add). The home page and Account → Drawing space show a meter ("45 MB of 200 MB used"; orange from 85%). When it's full, a drawing isn't saved and says "your drawing space is full"; deleting drawings makes room. One drawing can have up to 100 MB.
- **Photos** are saved as WebP (about a third smaller than JPG, and it looks the same: photos already lose a tiny bit of detail as JPG), at most 1280 pixels across. Photos with see-through parts stay PNG. The small pictures for the home page and versions are WebP too. (Browsers that can't make WebP use JPG.)
- **Animations**: up to 24 frames, and versions of an animation keep only the frame you were on.

## The Games app

Small drawing games (product owner's choice: drawing games only, no board games). Each game has its own drawing board (800 × 600, always white) with 10 colours (white is a rubber), 3 sizes, Undo and Clear. Your best scores are kept on that device and show on the game cards. (The code is in `js/online/games.js` and `css/games.css`.)

- **🎨 Draw & Guess** (with friends): pick one of your chats; everyone in it who opens Draw & Guess and picks the same chat is in the room (Invite the chat sends a message telling them). (Since the later update: 3 guesses each turn, Easy/Medium/Hard words, up to 5 rounds and a winner screen: see [Update: calls everywhere, Stick Brawl, lessons](#update-calls-everywhere-stick-brawl-lessons).) Anyone can **Start** (1, 2 or 3 rounds; 2 to 10 players: an 11th is told the game is full, so a full game stays inside the free plan's live-message limit). Everyone takes turns to draw: the drawer picks one of 3 words (15 seconds, or the first one is picked), then has 80 seconds. The others see the drawing live and blanks for the word (a letter is given away halfway), and type guesses. Wrong guesses and chat show for everyone; a right guess only says who got it (so it doesn't give it away), and the drawer can't type the word. Points: 50 + up to 100 for guessing fast, and 25 to the drawer for each person who guesses. The turn ends when everyone has guessed or the time runs out, then the word is shown. At the end: the scores and 🏆 the winner, and Play again. If the drawer leaves, the turn ends; with only one person left, the game ends.
- **⏱️ Speed Sketch**: a prompt (from the daily challenge list) and 30, 60 or 90 seconds. 3, 2, 1, Go! When the time's up (or "I'm done") the board stops. **Save to my drawings** opens it in Draw as a new drawing called "Speed sketch: …" (it counts for your streak).
- **✏️ Trace It**: a faint shape (12 to choose from: circle, star, heart, spiral, house, lightning, wave, fish, tree, sun, smiley, flower). Trace it, press Done: a score out of 100 (how much of the shape you went over, and how much of your ink was on it), up to 3 stars, and your best for that shape. The shape shows in green on top.
- **🧠 Memory Draw**: a shape shows for 5 seconds (Easy) or 3 (Hard), then disappears. Draw it from memory, press Done: it's scored like Trace It, but your drawing is first stretched to the shape's size and place (so only the shape matters).

- Both apps are the same page (hello.html) using the same chat code (`js/online/chat.js`), so the chat code is shared, not copied: a fix or new chat feature reaches both apps. One account for both.
- **Loading screen:** a short sunrise "Loading…" screen shows while Sunrise checks if you're logged in, so the log-in screen never flashes up when you already are.

## The basics

|                  |                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **App name**     | **Sunrise** (decided, 15 November 2026; it was called Drawlab before). A few hidden names inside still say "drawlab" (like the pretend `@drawlab.invalid` emails), because changing them would break existing accounts and saved data. Nobody sees them. |
| **Who it's for** | **TO DECIDE.** For example: kids, students, or anyone who wants to sketch quickly.                                                           |
| **Purpose**      | **TO DECIDE.** Fill in: "My app lets **_ draw _** so that \_\_\_."                                                                           |
| **Runs on**      | A web browser, with nothing to install. The page is `hello.html`, with its look in `css/` and its code in `js/` (see [How the files are organised](#how-the-files-are-organised)). It needs the internet: accounts, drawings, friends and chats are saved online (Supabase). The website is on GitHub Pages. |
| **Devices**      | Phone, iPad, laptop and PC (decided)                                                                                                         |

## Expected behaviour (decided)

- **On start up:** the log-in screen shows (or the home page, if you were
  still logged in). When you open a drawing, the Home tab is open (and its
  button is bold), so the tools, colours and size are ready straight away.

- **If the pointer leaves the canvas:** the line stops. If the pointer comes
  back while still pressed, the line stays stopped. You have to press again to
  draw. This works the same for a mouse, a finger and a stylus.
- **On phones and iPads:**
  - The page fits the screen, and the toolbar wraps onto more lines.
  - Corner handles, the rotate handle and the panel bars are bigger, so they're easy to grab with a finger.
  - A 🗑 Delete button does the job of the Delete key.
  - Lines join when you start drawing near a line's end, because fingers can't hover to show the blue dot.
  - A second finger is ignored while the first one is drawing.
  - Holding still for a straight line ignores small finger wobbles.
  - On small screens, the left and bottom panels start small.

## Version 1: must-have features

Status: ✅ built, ⚠️ partly built, ❌ not built yet

| Feature                  | Why it matters                                               | Status                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Drawing canvas           | Gives users a space to create artwork                        | ✅ Fills the space between the panels and grows with the window. It never shrinks, so no part of a drawing is ever lost.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Basic brush              | Lets users draw freehand                                     | ✅ Works with a mouse, a finger or a stylus. A single tap or click leaves a dot.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Colour palette           | Lets users express ideas with different colours              | ✅ Colour picker plus 4 quick colours (black, red, blue, green)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Brush-size control       | Thin lines for detail, thick lines for colouring large areas | ✅ Slider from 1 to 40 (starts at 5), plus Thin (2), Medium (10) and Thick (30) buttons. A preview dot shows the exact size. Also sets the Eraser size and the outline of new shapes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Eraser                   | Fixes one part of a drawing                                  | ✅ A separate tool (Home → Tool: Eraser). It truly removes drawing (the pixels become empty), not paints over it. It doesn't change your colour, so going back to Brush keeps the colour you picked. Erases brush drawing only. Text and shapes are separate objects, so they're removed with Delete instead (see Design decisions).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Undo                     | Takes back a mistake                                         | ✅ "↶ Undo" button and Ctrl+Z. Undoes drawing, text, shapes, moving, resizing, rotating, colours, fonts, Delete and Clear. There's no limit on steps (they're kept until the page is closed or refreshed).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Clear canvas             | Starts a new picture                                         | ✅ One **Clear** button (top bar, right after Undo), with a red outline. It asks "Do you want to clear your whole drawing?" with **Clear it** and **Keep drawing**. After clearing, the canvas is completely blank (drawing, text and shapes), and the colour, size and tool stay the same. It can be undone.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Save as PNG              | Keeps the artwork after the browser closes                   | ✅ "Save Picture" opens an **Export panel** in the middle of the screen, with a preview of the picture, the picture type, and **Discard** and **Export** buttons. Export downloads the drawing, with text and shapes. Discard (or Escape) closes it without saving. The types are **PNG** (the default, sharpest), **JPG** (smaller file), **WebP** (smallest file), **PDF** (for printing) or **SVG** (shapes and text stay sharp at any size). The name is like `drawlab-2026-11-15-1430.png` (year, month, day, hour and minute), ending in `.png`, `.jpg`, `.webp`, `.pdf` or `.svg`. It's the full size of the canvas you can see, with a solid white background (even where nothing was drawn or the eraser was used). A "Saved!" message shows under the button for 2 seconds. The drawing on screen doesn't change. |
| Clear toolbar and layout | Makes the app easy to understand                             | ⚠️ The top panel (⌂ Home page, the drawing's name, Home and Insert tabs, Undo, Clear, Delete, Share, Save Picture) works and wraps on small screens. The left panel is the **Properties** panel. The bottom panel is the chat. Both side panels can be resized by dragging. The **Tools** tab does nothing yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Extra features already built

These aren't on the must-have list.

**TO DECIDE:** keep them in version 1, or count them as bonus features?

**Drawing helpers**

- **Straight lines:** hold still for 2 seconds while drawing, and the line turns straight. Keep holding to aim it.
- **Joining lines:** start a line near the end of another line, and it joins on. With a mouse, a blue dot shows where it will join.
- **Tool switch:** Home has three tools: Cursor (select and edit things), Brush (draw) and Eraser (rub out drawing). Picking a colour while the Eraser is on switches back to the Brush.
- **Keyboard shortcuts:** B = Brush, E = Eraser, V = Cursor, Ctrl+S = Save Picture (Cmd+S on a Mac), Ctrl+Z = Undo, Delete = delete the selected item. They don't work while you're typing, so typing "b" in a text box still types a "b". Hover over the tool buttons to see them.

**Text (Insert tab)**

- Text boxes: click to place one, type, and click it again later to edit.
- Text size setting.

**Shapes (Insert tab)**

- Rectangle, circle, triangle, line, arrow line, star, arrow, speech bubble and polygon. They use the brush colour and size.
- Polygons have a **Sides** box in Properties (3 to 12, starting at 6).
- Arrow lines have an arrow head that grows with the line's thickness. Like lines, they have no Fill.

**Photos and stickers (Insert tab)**

- **🖼 Photo:** pick a picture from your computer, phone or tablet. It goes in the middle of the canvas. Big photos are shrunk to at most 1600 pixels across, so they don't fill up the browser's storage.
- **Drag and drop a photo:** drag a picture from another website (in another tab or window) or a picture file from your computer straight onto the canvas. A blue dashed outline shows where it will go, and the photo's middle lands where you let go. Some websites don't allow their pictures to be copied; then Sunrise says so, and you can save the picture first and drag the saved file in.
- **😀 Stickers:** 42 emoji stickers. Pick one, then click the canvas. Each sticker is turned into a picture, so it looks the same in saved pictures.
- Photos and stickers can be moved, resized (they keep their shape), rotated and deleted like shapes.
- **Filters** (Properties panel): Brightness (0 to 200%), Contrast (0 to 200%) and Blur (0 to 20), plus Reset filters. Saved pictures include the filters.

**Sharing: drawing together with friends**

- **📤 Share** (top bar, and on each drawing on the home page) opens the Share panel. Tick friends and press **Share**. Only friends can be picked, and only the owner can share a drawing.
- They get it in the **📥 Inbox** at the top of their home page ("Sam wants to draw 'My card' with you"), with **✔ Accept** and **Decline**. It shows up straight away, with a red number.
- After they accept, the drawing is in their My drawings, marked "Shared by Sam".
- **Everyone edits at once** (product owner's choice). Brush drawing, erasing, text boxes, shapes, photos, stickers, moving, resizing, deleting and the drawing's name all show up for everyone a moment later.
- **Who's editing:** a small sign next to the drawing's name shows the profile pictures of everyone else who has it open, like "Alex is editing".
- The Share panel shows who it's shared with: "✓ Shared" or "⏳ Waiting for them". The owner can **Stop sharing** with someone.
- Friends it's shared with can **Leave** it (on the home page, or in the Share panel). Only the owner can **Delete** it, which deletes it for everyone.
- The old `.drawlab` project files are gone (product owner's choice).

**Properties panel (left panel)**

- Shows the options for the selected text box, shape or line. With nothing selected, it shows a hint.
- **Colour** (text, shapes and lines): 12 colour squares, a colour wheel and R/G/B sliders. The heading says what it changes: "Text colour", "Outline colour" or "Line colour".
- **Thickness** (a slider): shapes and lines go from 1 to 40 (the outline). Text goes from 0 (normal) to 10 (very thick).
- **Show outline** (shapes, not lines): untick to hide a shape's outline.
- **Box outline** (text boxes only): a border round the text box, with Show outline, a colour and a thickness (1 to 20). It starts hidden. Picking a colour or thickness turns it on.
- **Fill** (text boxes and shapes, not lines): a colour inside. It starts empty. Picking a colour turns it on, and unticking Fill makes it empty again.
- **Size** (type a number): W and H for shapes and lines, Text size (8 to 300) for text boxes. The item grows or shrinks around its middle.
- **Rotation** (type a number): for example, type 90 and the item turns to 90°. The box keeps up when you rotate with the round handle.
- **Font** (text boxes only): 8 fonts. It's at the bottom of the panel, because the font list is long.
- The panel shows the selected item's own thickness, size and angle, and they update while you drag the handles.
- For text: highlight some letters to change just those, or change the whole box when nothing is highlighted. This works for Colour, Font and Thickness.
- On small screens, the panel opens up wider when you select something.

**Editing tools (Phase 2)**

- **↷ Redo** (next to Undo, or Ctrl+Y / Ctrl+Shift+Z) brings back what you undid. A new change clears it.
- **Copy, paste, duplicate:** 📋 Copy, 📄 Paste and ⧉ Duplicate in Properties, or Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+D. Each paste lands 20px further along. Copied items can be pasted into another drawing too. Pasting a picture you copied somewhere else (like a screenshot) adds it as a photo.
- **🪣 Paint bucket** (G): fills the area you click on the layer you're drawing on, up to the lines around it, in your colour and opacity.
- **💧 Colour picker** (I): click anything on the canvas to take its colour, then you're back on the Brush.
- **Opacity** (next to Size): makes the brush and the paint bucket see-through. A see-through line doesn't get darker where it crosses itself.
- **Select several:** Shift+click items, Shift+drag a box on empty space, or Ctrl+A for everything. Then drag them together, nudge them with the arrow keys (Shift = 10px), copy, duplicate or delete them all at once. Properties says how many are selected.
- **Text: B / I / U** in Properties: bold, italic and underline, for highlighted words or the whole box. Saved pictures (including SVG) keep them.
- Text alignment was left out: text boxes are one line, exactly as wide as the words, so there's nothing to line up.

**Phase 3 tools**

- **Tools tab** (it was empty before): **Brush** type, **Smoothing**, **Pen pressure**, **Mirror** and **Snap guides**.
- **Brushes** (18, in three groups in the Brush list):
  - **Drawing:** 🖊 Pen (the normal one), ✏ Pencil (thin and grainy), ✒ Ink pen (thinner when you draw fast, thicker when slow: good for outlines), 🟦 Marker (wide, square ends), 🖋 Calligraphy (slanted nib), 🟨 Highlighter (wide and see-through), 🪨 Charcoal (rough and dusty; go over it again for darker) and 🖍 Crayon (waxy, with little gaps where the paper shows).
  - **Painting:** 🖌 Paintbrush (bristle streaks in lighter and darker shades of your colour; on a long stroke the bristles run dry one by one), Wet paint (soft, juicy paint that blends with the colours already on the layer: it picks them up and smears them along, then slowly goes back to your colour), 🧹 Dry brush (a brush with not much ink: long dry streaks and broken edges), ✍ Rough ink (a bold ink brush stroke: solid, with rough edges and a streaky tail; the end thins out when you let go), 💧 Watercolour (a soft, see-through wash with blurry edges that gets darker where strokes overlap) and 💨 Airbrush (soft spray).
  - **Fun:** 💡 Neon (a glowing tube with a bright white middle), 🌈 Rainbow (the colour changes as you draw; the colour box isn't used), ✨ Sparkles (stars in your colour and gold) and ⋯ Dots (a dotted line).
  - Crayon and Charcoal use a "paper grain" that stays fixed to the page, like real paper. All of them work with mirror, smoothing, opacity, pen pressure, Undo and drawing together with friends.
  - Picked from the brushes artists use most in apps like Procreate (pencil, ink, round paint brush, airbrush, charcoal), plus fun ones.
- **Smoothing** (0 to 10, starts at 2): evens out shaky lines; the line follows a little behind the mouse, and finishes where you let go.
- **Pen pressure:** with a stylus (Apple Pencil, Surface Pen…), pressing harder draws thicker. A mouse always draws at the normal size.
- **Mirror:** ↔ left and right, ↕ top and bottom, or ✚ all four ways, across the middle of the drawing (a dashed line shows it). Works for the brush and the eraser.
- **Snap guides:** when you drag an item, its edges and middle snap to the middle and edges of the drawing and of other items, with a pink line. Hold **Alt** to place it freely.
- **🔗 Group / ⛓ Ungroup** (Properties, with 2 or more selected): clicking one grouped item selects the whole group, so they move together. Copies of a group are a new group.
- **🔒 Lock / 🔓 Unlock:** a locked item can be selected but not moved, resized, nudged or deleted. The Layers list shows 🔒 and 🔗.
- **Gradient fill** (Properties → Fill): tick **Gradient to** and pick a second colour; the fill fades from top to bottom. Works for shapes and text boxes, on screen and in saved pictures (including SVG).
- **Enhance** (Properties, or Edit photo → Enhance): makes a photo look better in one click: the light is stretched (darkest becomes black, brightest white, which also fixes a yellow or blue tint), a too-dark photo is lifted, a gentle extra contrast and "clarity" (contrast between neighbouring areas) make it pop, colours get livelier (dull ones most) and edges are sharpened at the size the photo is shown on the canvas (so it's visible even when a big photo is shown small). Strong edges are boosted less, so there are no bright halos. It starts at Enhance 80 and Sharpen 50; change them with the sliders, and hold **Hold to compare** to see the original. Apply is one Undo step, and the photo keeps its size. (The code is in `js/editor/enhance.js`.)
- **✂ Crop / 🪄 Remove background** (Properties, for photos and stickers): opens **Edit photo**. Crop: drag the box or its corners. Remove background: click the background and similar colours joined to that spot become see-through (click more spots for more; the slider sets how alike colours must be). Works best on plain backgrounds. Apply keeps the photo's width.

**Phase 4: working together and history**

- **Live cursors:** when friends are drawing with you, you see their pointer as a coloured arrow with their name, and they see yours. Each person always has the same colour. A cursor hides when the pointer leaves the canvas, after 5 seconds without moving, or when they leave the drawing.
- **📌 Comment** (Insert tab): click it, then click a spot on the drawing and type a note (up to 500 letters). It shows as a numbered pin in the writer's colour, and friends drawing with you see it straight away. Click a pin to read who wrote it and when. You can delete your own comments; the drawing's owner can delete any. Untick **Comments** to hide the pins. Pins are never part of the drawing or saved pictures, and stay the same size when you zoom. Up to 100 comments per drawing.
- **🕘 Version history** (Tools tab): a version is saved by itself after every 50 changes you make (strokes, shapes, fills, frames…), and when you leave a drawing you changed. Fast drawing: it waits until a minute has passed since the last one (the server only takes one a minute). **💾 Save a version now** makes one straight away. The list shows a little picture, when and who. **↺ Restore** goes back to it (for friends drawing with you too), and Undo takes the restore back. The server keeps the newest 5 for each drawing, and the last one of each of the 3 days before those (at most one a minute; update 13: it used to be the newest 10). Friends it's shared with can see and restore them.
- **🎬 Time-lapse** (Tools tab): a small picture is taken after every change (yours and friends') since you opened the drawing. Press ▶ Play to watch it being made (Slow / Normal / Fast), or **⬇ Save video** to download it as a `.webm` video. It's only kept until you leave the drawing or refresh (nothing is stored on the server).

**New canvas size** (Blank canvas on the home page)

- Blank canvas asks how big: **Fit my screen** (fills the space, like before), Square 1080 × 1080, Landscape (HD) 1920 × 1080, Portrait (phone) 1080 × 1920, A4 portrait 1240 × 1754, A4 landscape 1754 × 1240, or type your own width and height (50 to 4000 pixels).
- A fixed size is a page, like the Vertical templates: Save Picture is exactly that size, and big pages zoom out to fit.

**Turn and flip the view** (buttons by the zoom, or R / Shift+R / F)

- Turn the view 15° at a time, or flip it left to right (a well-known trick for spotting mistakes). Only how you see it changes: the drawing, saved pictures and what friends see stay the same. The angle shows by the zoom; press it (or 0) to put it straight. Drawing, dragging, resizing and dropping photos all land in the right place on a turned or flipped view.

**Smudge (S) and Blur (U)** (Home tab, next to Curve)

- Smudge drags the paint along, like a finger in wet paint. Blur softens what's under it (go over it again for more). Opacity sets how strong. They work on the layer you're drawing on, with mirror, as one Undo step.

**Gradient fill** (paint bucket → Gradient to)

- Tick **Gradient to** and pick a second colour. Press in an area and drag the way the gradient should go (a dotted line shows it); let go to fill it from your colour to the second one. A click with no drag goes top to bottom.

**Recent colours and palettes** (Home tab, after the quick colours)

- The last 10 colours you drew or filled with show as round swatches. **Palettes** has ready-made sets (Sunrise, Pastel, Bright, Skin tones, Nature, Greys), and **Save my recent colours as a palette** keeps your own (with your account, so they're on every device, after update 8; before that, in this browser).

**Guides** (Tools tab)

- Small grid, Grid, Big grid, Thirds or Centre lines over the drawing, to line things up. They're only on the screen, never in saved pictures.

**Your drawings: duplicate, folders, search** (home page)

- **Duplicate** makes a copy (with its photos) called "Copy of …".
- **Folder**: put a drawing in one of your folders, a **New folder…**, or take it out. Tabs above your drawings (All, each folder, Shared with me) show just those. Folders are yours: putting a friend's shared drawing in a folder doesn't move it for them. (Needs update 8.)
- The **search** box finds drawings by name as you type.

**Chat: send a drawing, reactions, replies**

- **Send to a chat** (in the Save Picture and Share windows): pick a chat, and a picture of the drawing is sent as a photo.
- Hold down (or right-click) **any** message: react with 👍 ❤️ 😂 😮 😢 🎉, or **Reply**. Reactions show under the message (click one to add or take back yours); everyone in the chat sees them straight away. A reply shows a small quote of the message it answers (click it to go there). Your own messages still have Edit and Unsend. (Needs update 8.)

**Dark mode, install as an app, shortcuts**

- **Dark mode**: the moon/sun button (apps page, home page, Chat, and the Tools tab). It follows your device until you pick, and remembers your choice. The drawing paper stays white.
- **Install**: Sunrise can go on a home screen and open full screen, like an app. Chrome, Edge and Android show an **Install** button on the apps page; on iPhone/iPad it's Share → Add to Home Screen. Once opened from the website, it keeps a copy of its files (sw.js), so it opens quickly and even starts offline (but drawings, friends and chat need the internet).
- **Shortcuts**: press **?** (or Tools → Shortcuts) for every keyboard shortcut, and how to install Sunrise.

**Select part of the drawing** (Home tab → Select, or press **L**)

- Draw a loop round part of the drawing: that part lifts off the layer (with a dotted box). Drag it to move it, pull a corner to resize, drag the round handle to turn it. The bar under it has **Flip**, **Stamp a copy** (leave a copy behind and keep moving), **Delete**, **Cancel** and **Done**.
- **Enter** puts it down, **Esc** puts it back where it was, **Delete** removes it, the arrow keys nudge it. Picking another tool puts it down too. The whole move is one Undo step. It works on the layer you're drawing on, on a turned or flipped view too. (The code is in `js/editor/select.js`.)

**Adjust colours** (Layers → the sliders button)

- Change the **hue** (shift every colour round the colour wheel), **saturation**, **brightness** and **contrast** of the whole layer you're drawing on. It shows straight away as you slide; **Apply** changes it for real (one Undo step), **Cancel** or Esc leaves it as it was. (The code is in `js/editor/adjust.js`.)

**More fonts and text effects** (select a text box: Properties → Effects)

- 10 new fonts at the top of the font list: Poppins, Pacifico, Bebas Neue, Caveat, Lobster, Permanent Marker, Press Start 2P, Playfair Display, Dancing Script and Fredoka (from Google Fonts; without the internet a similar font is used).
- **Outline** (colour and width) and **Shadow** (colour), and **Curve**: from −100 (a smile) to 100 (an arch), the letters go round a circle. While you type, the text goes straight so it's easy to edit. Save Picture, SVG and Undo keep it all. (The code is in `js/editor/textfx.js`.)

**Animation** (Tools → Animation)

- A bar of frames appears under the drawing. **＋** adds an empty frame after this one; the copy button adds a copy of this frame (to change a little). Click a frame to draw on it. ‹ › move a frame earlier or later; the bin deletes it (down to one frame, it's a normal drawing again).
- **Onion skin**: the frame before shows faintly in red and the frame after in green, so you can draw the next step in the right place.
- **Play** shows the frames one after another at 2 to 24 frames a second (touch the drawing to stop). **GIF** saves a moving picture (up to 640 pixels across, so the file stays small); **Video** saves an .mp4 or .webm (at least 3 seconds long: short animations play a few times).
- Each frame has its own drawing on every layer. Text, shapes, photos and stickers are the same in every frame (like a background). Changing frame is an Undo step. The frames save with the drawing. Up to 24 frames (to save space; older animations with more still open). Version history keeps only the frame you were on: restoring a version puts that picture back into the frame you're on, and the other frames stay as they are. (The code is in `js/editor/animate.js` and `js/editor/gif.js`.)

**Search your messages** (Chat → the magnifying glass tab)

- Type a word: every message with it, in all your chats (from the last 7 days), with the word highlighted and who sent it. Click one to open the chat at that message.

**Voice messages** (Chat → the microphone next to the paperclip)

- Press the microphone to record (a red timer shows), press it again to send, or the bin to throw it away. Up to 2 minutes (2 MB). The friend gets a player in the chat; the chat list says "Voice message". Like photos and videos, it's deleted from the server once everyone has it. (Needs update 9.)
- The player plays it as a plain sound file (WAV, made in the browser when it shows: `playableVoice` in `chat.js`). An iPhone's recording says it's 0 seconds long, so iPhones played every voice message silently the first time; Chrome's and Edge's don't say their length. The file sent and kept stays the original (December 2026).

**Notifications** (Account → Notifications)

- **Turn on** for each device: you get an alert for new messages, even when Sunrise is closed (not for muted chats, or from someone you blocked). Tapping it opens that chat. **Turn off** stops them; logging out stops them on that device too. Up to 5 devices each.
- On iPhone and iPad it only works once Sunrise is added to the Home Screen (Share → Add to Home Screen) and opened from there (iOS 16.4 or newer).
- It needs update 9 and the server part (step 6 in [SETUP-ONLINE.md](SETUP-ONLINE.md)). Until then, Account says notifications aren't set up yet. (The code is in `js/online/notify.js`, `sw.js` and `supabase/functions/send-notifications/`.)

**The chat's new look** (9 December 2026, from the product owner's picture)

- In the Chat app: three columns. On the left, the tabs (**Chats**, **Groups**, **Friends**, **Search**) as tiles, then your list; in the middle, the open chat; on the right, its **details** (ⓘ shows or hides them; Sunrise remembers).
- Each chat in the list has its picture (a group gets its first emoji or letter on a soft colour), when the last message was ("10:24 am", "Yesterday", "Mon"), the last message and how many you haven't read.
- The open chat's top line has its picture, its name and "Group chat · 5 members" (or Online / Offline), and round buttons (calls, details, ⋮).
- Messages: a "Today" / "Yesterday" divider, the sender's picture, name and time in groups (only once when they send several in a row), your messages on the right in lilac. Reactions are little pills, with a ☺+ button to add one.
- "Alex is typing…" has three dots. The message box has 📎 (photo or video), 🖼 (photo), 🙂 (emoji), 🎤 (voice) and a round send button.
- The same chat is used under the drawing and on the Draw home page, smaller. Everything that worked before still works the same (all the old tests pass).

**Groups tab, and search boxes**

- **Groups** shows only your groups. The search box above the list finds a chat by its name; the Friends tab has one to find a friend.

**Emoji picker** (🙂 in the message box)

- Click emoji to add them where you're typing (it stays open for more). The ones you use most come first. Esc or clicking somewhere else closes it.

**Details panel** (Chat app, on a wide screen)

- The chat's picture and name; for a group, its **description** (anyone in the group can add or change it, up to 300 letters), the **members** (click a friend to message them) and for a 1-to-1 chat, their @username.
- **Shared files**: the photos, videos and voice messages from the last 7 days, with Download.
- **Quick actions**: Add members (groups), Nickname (1-to-1), Mute, Notification settings, and **Group drawing** / **Draw together**: starts a new drawing, shares it with your friends in the chat, and says so in the chat (they accept it from their 📥 Inbox).

**Voice and video calls** (📞 and 🎥 at the top of a 1-to-1 chat with a friend)

- The friend sees who's calling with **Answer** and **Decline** (and hears a ring). In a call: mute, camera on/off and hang up; in a video call their video is big and yours is small in the corner.
- Afterwards the chat says "📞 Voice call · 3 min", or "📞 Missed voice call" (so a missed call also sends a notification).
- The call goes straight between the two browsers (it never goes through the server and isn't recorded). Only friends can call each other, only in their 1-to-1 chat (not in groups). (The code is in `js/online/calls.js`.)

**Changing keyboard shortcuts** (press **?**)

- Click a key in the list, then press the new one (Esc: keep it, Backspace: no key). If another tool had that key, it loses it, and Sunrise says so. **Reset keys** goes back to the usual ones. They're kept on that device. The buttons' tips show your keys ("Brush (K)").
- New: **[** and **]** make the brush smaller and bigger.

**Daily challenge, streaks and badges** (on the Draw home page)

- **Today's challenge**: something to draw (the same for everyone, it changes at midnight). **Start drawing** opens a new drawing called "Challenge: …".
- **Streak**: how many days in a row you've drawn (a day counts when you change a drawing, not just open it). It waits for you until the end of the day.
- **12 badges**: First drawing, On fire (3 days in a row), A whole week, Unstoppable (30 days), Challenge accepted, Challenge champion (10), Fifty days, Animator, Team player (draw together), Let's talk (a call), Chatty (100 messages) and Friendly (5 friends). A "New badge!" pops up when you earn one. See them all from the home page or Account → Badges. Only you can see your badges and days.

**Curve tool** (Home tab, or press **P**), like Photoshop's Curvature Pen

- Click to add points: the line bends smoothly through every point. Drag a point to move it. **Backspace** takes the last point away.
- **Double-click**, **Enter** or **Finish** draws it; click the **first point** again to close the shape; **Esc** or **Cancel** throws it away. Switching tool draws a half-made curve (so it isn't lost).
- While you work, a preview shows the curve and where the next click would take it. It's drawn with your brush, colour, size and mirror, as one Undo step. (The code is in `js/editor/curve.js`.)

**The line keeps up with the mouse**

- Smoothing makes the line trail a little behind the mouse (that's how it evens out shakes). Now it catches up by itself, about 60 times a second, even when you stop moving, so it's never left behind.
- Fast moves use every position the browser recorded (not just the last one), so quick lines and curves follow the mouse exactly instead of cutting corners.

**Perfect shapes** (Tools tab, on to start with)

- Draw a shape and **hold still for 2 seconds** (the same as for straight lines). Sunrise works out what you meant and redraws it perfectly, with your brush:
  - nearly straight: a **straight line** (the end still follows the mouse, as before)
  - a loop back to where you started: a perfect **circle**, or an **oval** if it's clearly stretched
  - a loop with 3 or 4 corners: a **triangle**, or a **rectangle/square** (level sides if they were nearly level)
  - part of a circle: a perfect **arc**
  - any other curve: the **same curve, smooth** (the wobbles are gone)
- After it changes, moving does nothing until you let go. It's one Undo step, and works with mirror and every brush. The eraser only makes straight lines.
- Holding still at the end of a loop never makes it vanish: if the straight line would be much shorter than what you drew (like a circle, which ends where it started), your drawing is kept as it is.
- Untick **Perfect shapes** to go back to straight lines only. (The code is in `js/editor/perfect.js`.)
**Drawing layers and the Layers list** (left panel, always shown)

- Everything on the canvas is in **one stack**: drawing layers (✏), photos, stickers, shapes and text. The **Layers** list shows it with the front at the top.
- **＋ New layer** adds an empty drawing layer above the one you're drawing on. Click a ✏ layer to draw on it (it's highlighted). Each layer has ▲ ▼ (move), 👁 (hide/show), ✏ (rename) and 🗑 (delete, when there's more than one).
- **Drag to reorder:** drag any row up (in front) or down (behind); a line shows where it will go. **Shift+click** (or Ctrl+click) items in the list to select several, then drag one of them and they all move together, keeping their order. Things selected on the canvas are highlighted in the list too. Undo puts it back. (A tiny wobble still counts as a click.)
- **Drawing over pictures:** send a photo to the back and your drawing goes over it; move it forward past a drawing layer and it covers that drawing.
- The eraser only rubs out the layer you're drawing on. Hidden layers aren't in saved pictures. Undo, saving, exporting (PNG, JPG, PDF, SVG…) and drawing together with friends all keep the layers and their order.
- The white paper is behind every layer. Drawings made before layers open as one layer.

**Layers (Properties panel)**

- Select any item: the **Layer** section says where it is, like "Layer 2 of 5 (1 = at the back)".
- Type how many layers to move, then press **▲ Forward** or **▼ Backward**.
- **⏫ To front** puts it in front of everything; **⏬ To back** puts it behind every other item (the brush drawing is always at the very back).
- Undo works, saved pictures keep the order, and friends drawing with you see it.

**Zoom**

- The **− 100% +** buttons float in the bottom-right corner of the canvas. Press the % to fit the page on screen (or go back to 100%).
- **Ctrl + mouse wheel** zooms where the mouse is (pinching a laptop touchpad works too). On phones and iPads, **pinch with two fingers** to zoom and move.
- **Drag the page** (Cursor tool): when there's more to see (zoomed in, or a tall page), press on an empty part of the canvas or the background round the page and drag. The pointer is a ✋ hand. Pressing on an item still moves the item. On phones, drag with one finger (Cursor tool) or two fingers (any tool).
- 25% to 400% (a vertical page can zoom out further, to fit). Scroll bars show when there's more to see. Drawing, moving, resizing and dropping photos all land in the right place at any zoom.

**Working with text boxes and shapes (Cursor tool)**

- Click to select. Only the selected item shows its blue border and handles.
- Drag to move.
- Pull a corner to resize. Text gets bigger, and shapes stretch.
- Drag the round handle to rotate. A label next to the pointer shows the angle in degrees while you rotate. On a laptop or PC, hold Shift to snap to 15° steps.
- Delete the selected item with the 🗑 Delete button, or the Delete or Backspace key.

**Layout**

- Properties panel on the left, and the chat in the bottom panel. Drag the bar next to each one to make it bigger or smaller.

## Accounts and the home page

**Accounts:** see [Online accounts, friends and chat](#online-accounts-friends-and-chat).

**Home page**

- **Vertical pages:** two templates with a fixed portrait page: **Vertical (phone)** (1080 × 1920, like a phone story) and **Vertical (A4)** (1240 × 1754, like A4 paper). The page shows in the middle of the canvas area with a soft background round it, zoomed to fit. Saved pictures are exactly that page. The page size is saved with the drawing.
- **Start something new:** 7 templates: Blank canvas, Birthday card, Poster, Comic strip, Certificate, Thank-you note and Mind map. Templates are made of normal text boxes, shapes and stickers, so everything in them can be changed. They fit any screen size.
- **My drawings:** every drawing in your account, newest first, with a small picture, its name and when it was last changed. Each one has **Open**, **Rename**, **📤 Share** and **Delete** (Delete asks first). Drawings friends shared with you say "Shared by (name)" and have **Leave** instead of Delete.
- **Up to 20 drawings each** (product owner's choice). "My drawings" shows how many you have, like "(12 of 20)". At 20, pressing a template says "You can have up to 20 drawings. Delete one to make a new one." Drawings friends shared with you don't count. The server checks this too.
- **Chat on the home page:** the chat panel (💬 Chats and 👥 Friends) is on the left of the home page too. It's the same panel as the editor's bottom panel, so an open chat stays open when you go between them. On phones it's above your drawings.
- **📥 Inbox** (only shows when there's something in it): drawings friends want to share with you.
- Your **profile picture** shows at the top, next to "Hi, (your name)".

**In the editor**

- **⌂ Home page** (top left) saves and goes back to the home page.
- The drawing's **name** is next to it. Type to rename it.
- **Saving is automatic.** A moment after every change, the drawing is saved to your account. "Saving…" and then "Saved" shows next to the name.
- Undo starts fresh each time you open a drawing.

## Online accounts, friends and chat

**Accounts (decided: online, with Supabase)**

- **Sign up** asks for a username and a password (twice). **No email needed** (product owner's choice). Usernames are 3 to 20 letters, numbers, - or \_, and friends find you by it. "Sam" and "sam" are the same username. Passwords need at least 8 characters.
- **Log in** with your username and password, on any computer, phone or tablet. A wrong username or password gives the same message, so nobody can find out who has an account.
- **Adding an email is optional**, in **⚙ Account**. Nobody else can see it. Once you've added one, you log in with your email instead of your username, and **Forgot your password?** can email you a link to choose a new one. Without an email, a forgotten password can't be reset, so the account is lost.
- You stay logged in after a refresh, until you press **Log out**.
- **⚙ Account** (home page): choose a **profile picture** (or remove it), add or change your email, change your password, or delete your account and everything in it (you type your username to be sure).
- **📦 Move drawings from this computer** (home page) only shows if this browser still has old "this browser only" accounts. Log in to the old account there, and its drawings are copied online, then removed from this computer.

**Friends (👥 Friends tab in the bottom panel)**

- Type a friend's username and press **Send request**. They see it in their Friends tab (with a red number) and press **✔ Accept** or **Decline**. If they had already asked you, you become friends straight away.
- Each friend has a **⋮** button (three dots, one above the other). Pressing it opens a small panel next to it with **💬 Message**, **✏ Nickname**, **🔕 Mute**, **Unfriend** and **🚫 Block**. Requests you sent have **Cancel request**.
- **🔕 Mute** (friends and groups): a muted chat never gets a red number, and shows 🔕. Press it again to unmute. Only you see that you muted it.
- **✏ Nickname:** your own private name for a friend. It shows instead of their name everywhere (chats, friends, "is editing"), but only for you.
- **🚫 Block:** you stop being friends, and they can't message you or send you friend requests (to them it looks like your username doesn't exist). Blocked people are listed under **Blocked**, with **Unblock**.
- **Online dots:** a **green** dot on a friend's picture means they have Sunrise open right now; **grey** means they don't. They show in the friends list, the chat list and at the top of a 1-to-1 chat. Sunrise tells the server "I'm here" every minute while it's showing; after 2 minutes without that, you show as offline (closing Sunrise or logging out tries to make it grey straight away). **Only friends** can see if you're online.
- Everyone has a **profile picture** (or the first letter of their name on a colour, if they haven't picked one).

**Chat (💬 Chats tab in the bottom panel)**

- Your chats are on the left, newest first, with the last message. A chat with unread messages has a **red circle with how many** (not for muted chats), and the 💬 Chats tab shows the total. Each chat has a **⋮** menu too.
- **Sent / Delivered / Read** shows under your newest message: Sent = it's on the server, Delivered = their device got it, Read = they opened the chat. In groups it can say "Read by 2" until everyone has read it.
- **"Alex is typing…"** (or "is editing…") shows just above the message box while someone in the open chat is typing. You never see it for yourself.
- **Hold down** your own message (or right-click it on a computer) for **✏ Edit** and **Unsend**. Edit puts the words back in the message box (with a yellow "Editing your message · Cancel" bar); press Enter to save. Edited messages say **Edited** under them, for everyone. Photos and videos can be unsent, not edited.
- **1-to-1 chats:** ⋮ → 💬 Message next to a friend. The ⋮ at the top of the chat has **✏ Nickname**, **🔕 Mute**, **Unfriend**, **🚫 Block** and **🗑 Delete chat**.
- **Group chats:** press **＋ New group**, give it a name and tick some friends. In a group you can add more of your friends (**＋ Add a friend…**), and its ⋮ has **🔕 Mute** and **Leave group**. Each message shows who sent it, with their picture. The person who made the group also has **🗑 Delete group** in the ⋮.
- Type a message and press Enter or **Send**. Messages show up for everyone straight away. Messages can be up to 2000 characters.
- **Photos and videos:** press **📎**, or drag a photo or video into the chat (from your computer, or a picture from a website). Photos are shrunk to 1 MB or less (at most 1280 pixels across, saved as JPG). Videos can be MP4, WebM or MOV, up to 5 MB. Each person can send up to 50 MB of photos and videos a week. Click a photo to open it full size; videos play in the chat.
- **Photos and videos are deleted from the server once everyone in the chat has them** (product owner's choice, like WhatsApp). Each person's browser keeps its own copy, so they still show. On another device, or after clearing browser data, they show as "no longer available". If someone never opens the chat, the file is deleted after 7 days anyway.
- **Messages are deleted after 7 days** (product owner's choice), with their photos and videos. Each chat shows a small reminder at the top. The server keeps only the last week of messages.
- **Unsend** (hold down your message): deletes the message (and its photo or video) for everyone.
- **Deleting a chat deletes everything in it** (messages, photos and videos) for everyone in it. 1-to-1 chats: either person can delete. Groups: only the person who made it.
- **When the last person leaves a group,** the group is deleted with all its messages, photos and videos.
- **Up to 10 chats each** (product owner's choice), 1-to-1 chats and groups together. The chat list shows "3 of 10 chats". At 10, New group and messaging a new friend say "You can have up to 10 chats. Delete or leave one first." You also can't put a friend who already has 10 into a new chat ("Alex already has 10 chats."). The server checks this too.
- Only friends can be put in chats. If you unfriend or block someone, neither of you can send messages in your 1-to-1 chat any more.

**How it's kept safe**

- Passwords are handled by Supabase, which keeps them scrambled (bcrypt). Sunrise never stores them.
- The database checks every read and write against the rules in [supabase/setup.sql](../supabase/setup.sql) ("Row Level Security"). For example: only you can see your drawings; only people in a chat can read it; you can only send messages as yourself; only the person asked can accept a friend request. Changing Sunrise's code in a browser can't get round these, because the database does the checking.
- Emails are private: other people only see your username.
- Messages and names are always shown as plain text, so nobody can send something that runs code on your computer.
- Whether you're online is private: only your friends can find out (the time you were last seen can't be read by anyone directly).
- Spam limits: at most 10 messages in 10 seconds, and 30 friend requests an hour.
- Chat messages are kept on the server for 7 days, then deleted for good (a job on the server runs every hour, and a rule hides them the moment they turn 7 days old).
- Chat photos and videos are only kept on the server until everyone in the chat has received them. The server checks the limits itself (1 MB photos, 5 MB videos, 50 MB a week each, and at most 5 files uploaded but not sent yet), so changing Sunrise's code can't get round them.
- Chat photos and videos are kept in a private storage area. Only the people in that chat can see them, and the links to them stop working after an hour.
- Drawing together uses private channels: only people the drawing is shared with (who accepted) can join, listen or send changes.
- Changes from friends are checked before they're shown (for example, pictures must really be pictures, and text boxes only keep text and styles).
- The Supabase helper file is checked with a fingerprint ("integrity"), so a changed copy won't run.
- Notifications: a device's address is only added through a server function, and only its owner can see or remove it. The alerts are sent by a server function using a private key that's only in Supabase's secrets (never in Sunrise's code or on GitHub). It only runs when the database webhook gives it a secret password, it reads the message again from the database (so it can't be tricked into announcing a fake one), and it only sends to the real notification services of browsers (Google, Mozilla, Apple, Microsoft). The alert itself is encrypted so only that device can read it.
- Calls: the browsers swap a few short notes through the database to find each other (never the call itself). Only friends, in their 1-to-1 chat, can send them; only the two people can read them; at most 5 rings a minute; they're deleted after 2 minutes.
- Streaks and badges: only you can see your drawing days and badges. Days can only be added for today (through a server function), and the messages-sent count is kept by the server.
- Games: Draw & Guess uses a private live channel for the chat ("game:<chat>"): only people in that chat can join, listen or send. Nothing about a game is kept on the server.
- Drawing files: only people who can edit a drawing can see, add or delete its files. Someone invited (who hasn't said yes yet) can only see its small picture, for their Inbox. A drawing's files can be up to 100 MB, and each file up to 15 MB (photos, PNG, WebP or GIF only).
- These rules were tested on a real Postgres database (310 checks, all passing, including reports and the weekly challenge), and the website was tested with two Sunrise windows side by side (49 checks, all passing; calls: 44 checks with a real video call between two windows).

## Saved for version 2

**TO DECIDE.** Some ideas to choose from:

- A paint bucket (fill an area with colour)
- Redo (the opposite of Undo)
- Lines that can slope either way (right now a line always goes bottom-left to top-right)
- Layers, so you can put a shape behind or in front of other things
- Sending a drawing in the chat
- Seeing who's online, and "typing…" in chats
- Showing where each friend's pointer is while drawing together
- Filters for the brush drawing, not just photos and stickers
- More templates, and template previews that show the real design

## Version 1 is finished when

**TO DECIDE.** A suggestion to start from:

- [ ] Every must-have feature above is ✅
- [x] Undo works for brush strokes, text and shapes
- [ ] A new user can work out every button without being told
- [ ] It works on a phone, an iPad, a laptop and a PC (see the device tests)
- [ ] One app name is used everywhere

## Device tests

So far these have only been checked on a PC, with automatic tests and a
phone-sized window. They still need to be done on real devices.

**How to open the app on a phone or iPad:** on the PC, open a terminal in the
`learn web` folder and run `python -m http.server 8000`. Then, on a phone or
iPad on the same Wi-Fi, open `http://192.168.3.5:8000/hello.html` (that's this
PC's address on the network, so it may change).

Tick each test on each device: Phone, iPad, Laptop, PC.

**The newest things (December 2026): check these first.** The automatic
tests can't check how these feel on a real phone or iPad:

- [ ] **Notch and home bar:** Home, Chat, Games and the drawing editor: nothing under the notch, the camera hole or the home bar (iPhone added to the home screen, and in Safari).
- [ ] **Keyboard:** typing a message, a comment on a feed post, a status line, a group name: the box stays above the keyboard, and the page doesn't stay zoomed in afterwards.
- [ ] **Holding things down:** hold a button: its quick info shows and it isn't pressed. Hold a message: the menu opens (no text selection or "copy" pop-up). Hold a drawing on the Home page: picking starts (no "save image" menu).
- [ ] **Paint bucket:** fill a colouring page with a finger: every part fills right up to the lines.
- [ ] **Steady lines:** draw a circle with a finger at 0, then at 6: 6 is smoother. Close Sunrise and open it again: it's still 6.
- [ ] **Full screen games:** Draw & Guess and Stick Brawl full screen on a phone and an iPad, both ways round (portrait and landscape).
- [ ] **Rematch:** finish a game of Draw & Guess with someone on another device: Rematch on either one starts a new game for both.
- [ ] **Quiet hours:** turn them on with times around now. Close Sunrise. Have a friend send a message: the alert comes with no sound or buzz. Have them call: no ringing. Turn quiet hours off: sounds again.
- [ ] **Calls:** answer from the lock screen; the call keeps going with the screen off.
- [ ] **Photos:** tap a photo in a chat: it opens big; Save keeps it on the phone (Photos or Files).
- [ ] **Save all my drawings:** the zip file downloads (iPhone: it goes to Files), and the pictures open.
- [ ] **Feed:** post a drawing; a friend sees it, gives it a heart and comments; the pictures look sharp.
- [ ] **Recently deleted:** delete a drawing, find it in Recently deleted, restore it.

**Leaving the canvas**

- [ ] Draw a line and slide off the edge of the canvas while still pressing. The line stops at the edge.
- [ ] Keep pressing and come back onto the canvas. No new line appears.
- [ ] Lift or let go, then press again on the canvas. Drawing works normally.
- [ ] Draw off the edge into the top panel and the left panel. The line stops at the edge both times.

**Drawing**

- [ ] A quick tap or click leaves a dot.
- [ ] Freehand lines follow your finger, mouse or stylus with no gaps.
- [ ] Change the colour and size, then draw. The new colour and size are used.
- [ ] The size starts at 5. The slider goes from 1 to 40, and the number and preview dot change as you slide.
- [ ] Press Thin, Medium and Thick. The slider jumps to 2, 10 and 30, and the pressed button goes bold.
- [ ] Draw a thin line, switch to Thick and draw again. The new line is thick, and the old line stays thin.
- [ ] Change the size. The colour doesn't change. Change the colour. The size doesn't change.
- [ ] Pick a colour (like red), switch to Eraser and rub out part of a line, then switch back to Brush. You draw in red again.
- [ ] While the Eraser is on, add a shape or text box. It uses your colour, not white.
- [ ] While the Eraser is on, pick a colour. The tool switches back to Brush.
- [ ] Erase part of a line, then Undo (with the Eraser still on). The erased part comes back.
- [ ] Erase part of a drawing, then Save Picture. The erased spots are white in the saved PNG, not see-through or black.
- [ ] Hold still for 2 seconds while drawing. The line goes straight. Move to aim it, then let go.
- [ ] Start a new line near the end of an old one. They join.
- [ ] Phone/iPad: draw with one finger, then touch the canvas with a second finger. No extra line appears.

**Layout**

- [ ] Open or refresh the app. The Home tab is already open and its button is bold. Press Home to close it, and Insert to switch.
- [ ] Phone (upright): every toolbar button can be seen, with nothing cut off on the right.
- [ ] Phone/iPad: turn the device sideways and back. The canvas fills the space, and the drawing is still there.
- [ ] Drag both panel bars in and out. The drawing is never cut off.
- [ ] Phone: the page doesn't zoom when you double-tap a button.

**Text and shapes**

- [ ] Add a text box. The keyboard appears on phone and iPad, and you can type.
- [ ] Add a shape, then drag it, resize it from a corner and rotate it with the round handle.
- [ ] While rotating, a label shows the angle (like 90°) and disappears when you let go. Phone/iPad: your finger doesn't cover it.

**Properties panel**

- [ ] With nothing selected, the panel says "Select a text box, shape or line to change it."
- [ ] Select a shape or line. Colour shows, but Font doesn't. Pick a colour. The shape changes.
- [ ] Select a text box. Colour and Font both show. Pick a colour and a font. The whole box changes.
- [ ] Click into a text box, highlight a few letters, then pick a colour and a font. Only those letters change.
- [ ] Use the colour wheel and the R/G/B sliders on a selected item. The colour changes as you move them.
- [ ] Select a shape or line. The Thickness slider shows its current thickness. Slide it. The outline changes as you slide, and the brush Size in Home doesn't change.
- [ ] Select a text box and slide Thickness up and back to 0. The whole box gets thicker, then back to normal.
- [ ] Highlight a few letters and slide Thickness. Only those letters get thicker.
- [ ] Select a shape. Type a new W and H. The shape changes size and stays in the same place.
- [ ] Select a text box. Type a new Text size. The text gets bigger or smaller.
- [ ] Select anything and type 90 in Rotation. It turns to 90°. Type 0 and it goes back.
- [ ] Rotate or resize with the handles. The Rotation and Size numbers update as you drag.
- [ ] Select a rectangle, circle or triangle. Pick a Fill colour. The inside fills in. Untick Fill. It's empty again.
- [ ] Untick Show outline on a shape with a fill. Only the fill shows. Tick it again. The outline comes back.
- [ ] Select a line. There's no Fill and no Show outline (a line is just its outline).
- [ ] Select a text box. Pick a Box outline colour. A border appears round the box. Slide its thickness. The border gets thicker. Untick Show outline. The border goes.
- [ ] Pick a Fill colour for a text box. The box fills in behind the text.
- [ ] Select a different item, then go back. The panel shows each item's own outline and fill.
- [ ] Change an outline or fill, then Undo. It goes back.
- [ ] Save Picture keeps the fills and outlines (and hidden outlines stay hidden).
- [ ] Change a thickness, size or rotation in the panel, then Undo. It goes back.
- [ ] Save Picture keeps thick text, thick outlines, sizes and rotations.
- [ ] Click an empty part of the canvas. The panel goes back to the hint.
- [ ] Home still has the brush Colour, Quick colours and Size, and no Font or Text Colour.
- [ ] Phone: select something. The Properties panel opens up wide enough to use.
- [ ] Select an item and press 🗑 Delete. It's removed. On a laptop or PC, also try the Delete key.

**Undo and saving**

- [ ] Undo removes the last thing you did, several times in a row.
- [ ] Make more than 50 changes, then keep pressing Undo. You can go all the way back to how the drawing was when you opened it.- [ ] Save Picture downloads a PNG that looks like the screen (with text and shapes).
- [ ] The file is named like `drawlab-2026-11-15-1430.png`, with today's date and the time you saved.
- [ ] Press Save Picture. A panel opens in the middle with a preview of your drawing (with text and shapes), the file name, its size, and Picture type.
- [ ] Press Discard. The panel closes and nothing is downloaded. Laptop/PC: try Escape too.
- [ ] Change Picture type in the panel. The preview, file name and file size change to match.
- [ ] Press Export. The picture downloads, the panel closes, and "Saved!" shows.
- [ ] Open the panel again. It remembers the type you picked last time.
- [ ] Phone: the panel fits on the screen, and the preview shrinks to fit.
- [ ] In the panel, pick JPG, then export. The file ends in `.jpg` and opens normally. Do the same for WebP (`.webp`).
- [ ] The JPG and WebP files are smaller than the PNG, and their background is white too (not black).
- [ ] Open the saved PNG. The background is solid white everywhere: where nothing was drawn and where you erased.
- [ ] The saved picture is the same size as the canvas on screen (nothing squashed or cut off).
- [ ] "Saved!" shows under the Save Picture button and disappears after about 2 seconds.
- [ ] After saving, the drawing on screen hasn't changed, and a selected item is still selected.
- [ ] Phone/iPad: Save Picture downloads the picture (it may ask where to put it, or show it in Downloads or Files).

**Accounts and the home page**

- [ ] Open the app. The log-in screen shows. Press Sign up: it asks for a username and password only (no email). Make an account. Sunrise opens on the home page, saying "Hi, (your name)".
- [ ] Sign up with two different passwords. It says they don't match. Sign up with a username that's taken. It says so.
- [ ] Log out, then log in with the wrong password. It says "Wrong username or password". Log in properly. Your drawings are still there.
- [ ] Refresh the page. You're still logged in, on the home page.
- [ ] Log in on a different device (like your phone, using the GitHub Pages address). The same drawings are there. Change one on the phone, then open it on the PC: the change is there.
- [ ] ⚙ Account → Add email. It says to click the link in the email. Click it. Log out. Logging in with the username now says to use your email. Log in with the email.
- [ ] Forgot your password? Type that email. An email arrives, and its link lets you choose a new password. Log in with the new one.
- [ ] Try to add an email another account already uses. It says another account already uses it.
- [ ] ⚙ Account: change your password. Log out, then log in with the new one.
- [ ] On the PC where you made old "this browser only" accounts: 📦 Move drawings from this computer shows. Move them with the old username and password. They appear in My drawings, and the 📦 button goes away.
- [ ] Turn off the Wi-Fi and draw. It says "Not saved yet. Trying again soon…". Turn the Wi-Fi back on: it says "Saved" again.
- [ ] Press each template. Each one opens in the editor, fits the canvas, and everything in it can be moved and changed.
- [ ] Draw something, wait for "Saved", press ⌂ Home page. The drawing is in My drawings with a small picture of it.
- [ ] Rename a drawing (on the home page, and by typing in the name box in the editor). Delete one: it asks first, and Keep it doesn't delete.
- [ ] Close the browser completely, open the app again. Everything is still there.
- [ ] Make a second account. It can't see the first account's drawings.
- [ ] ⚙ Account → Delete account: it needs your username typed. After deleting, you can't log in, and your friends' lists no longer show you.

**Friends and chat** (you need two accounts, on two devices or two different browsers)

- [ ] Account A: 👥 Friends → type B's username → Send request. It shows under "Waiting for them to accept".
- [ ] Account B: a red 1 appears on 👥 Friends straight away. Press ✔ Accept. Both now show each other under "Your friends".
- [ ] Send a request to a username that doesn't exist. It says nobody has it.
- [ ] A: press 💬 Message next to B. Type a message and press Enter. B sees it appear straight away, with a ● and a red number on 💬 Chats until B opens the chat.
- [ ] Send a message like `<b>hi</b>`. It shows exactly like that, not in bold.
- [ ] Make a group with ＋ New group (a name, and tick some friends). Everyone ticked sees it. Messages show who sent them. Add another friend with ＋ Add a friend…. Press Leave group: it disappears for you, and the others still have it.
- [ ] Remove a friend. Neither of you can send messages in your 1-to-1 chat any more.
- [ ] Phone: drag the bar above the bottom panel up to make the chat bigger. Typing a message doesn't zoom the page.
- [ ] Press B, E or V while typing a message. It types the letter (it doesn't change the tool).

**Photos, stickers, shapes and filters**

- [ ] Insert → 🖼 Photo. Pick a photo. It appears in the middle, and can be moved, resized (it keeps its shape), rotated and deleted. Phone/iPad: you can pick from your photos or take one.
- [ ] Open a website with pictures (like Wikipedia) in a second window next to Sunrise. Drag a picture onto the canvas. A blue dashed outline appears while dragging, and the photo lands where you let go. Move, resize, rotate and delete it. Undo removes it.
- [ ] Drag a picture file from File Explorer onto the canvas. Same result.
- [ ] Drag a picture from Google Images or another big site. Either it appears, or Sunrise explains that the website won't allow it.
- [ ] Drop a picture next to the canvas (on a panel). The browser does not leave Sunrise.
- [ ] Insert → 😀 Stickers. Pick one and click the canvas. It appears there.
- [ ] Select a photo or sticker. Properties shows Size, Rotation and Filters (no Colour or Font). Move Brightness, Contrast and Blur, then Reset filters.
- [ ] Add an arrow line, star, arrow, speech bubble and polygon. Change the polygon's Sides. Fill the star and the speech bubble.
- [ ] Save Picture with photos, filters, stickers and the new shapes. The saved picture matches the screen.

**Export types and shortcuts**

- [ ] Save Picture → PDF. Open it. The page is your picture. Print preview looks right.
- [ ] Save Picture → SVG. Open it in a browser and zoom in a lot. Shapes and text stay sharp (brush drawing and photos go blurry, which is expected).
- [ ] Laptop/PC: press B, E and V. The tool changes to Brush, Eraser and Cursor. Type "bev" in a text box: the letters are typed and the tool doesn't change.
- [ ] Laptop/PC: press Ctrl+S (Cmd+S on a Mac). The Export panel opens, not the browser's "Save page".

**Sharing and drawing together** (two accounts that are friends, on two devices)

- [ ] A: open a drawing, press 📤 Share, tick B, press Share. It says "⏳ Waiting for them".
- [ ] B: on the home page, 📥 Inbox appears straight away with a red 1. Press ✔ Accept. The drawing is in My drawings, saying "Shared by A".
- [ ] Both open it. Each sees the other's picture and "(name) is editing" next to the drawing's name.
- [ ] A draws with the brush. B sees it a moment later. B erases part of it. A sees that.
- [ ] A adds a text box, a shape, a photo and a sticker. B sees them all. B moves, resizes, rotates and deletes them. A sees that.
- [ ] A renames the drawing. B sees the new name.
- [ ] Both draw at the same time in different places. Both drawings end up on both screens.
- [ ] B presses Undo after A changed something. A's change is not undone.
- [ ] B leaves the drawing: A's "is editing" sign goes away.
- [ ] B: on the home page, the shared drawing has Leave (not Delete). Leave it. It's gone from B's drawings, but still in A's.
- [ ] A: Share panel → Stop sharing. B can't open it any more.
- [ ] A deletes a shared drawing. It's gone for B too.
- [ ] "My drawings" shows "(N of 20)". With 20 drawings, pressing a template shows a red message and doesn't open a new drawing. Delete one, and you can make a new one again.
- [ ] Decline a share from the inbox. It goes away and isn't in My drawings.

**Profile pictures, nicknames, blocking**

- [ ] ⚙ Account → Choose picture. Pick a photo. It shows (as a circle) in the Account panel, at the top of the home page, and to your friends in their friends list, chats and the "is editing" sign. Remove it: the first letter of your name shows instead.
- [ ] ✏ Nickname for a friend. It shows everywhere for you, but your friend's own screen still shows their real name.
- [ ] 🚫 Block a friend. You're not friends any more, they're under Blocked, and your 1-to-1 chat says you can't send messages. On their side, sending you a friend request says nobody has that username. Unblock: they can send requests again.

**Chat photos, videos and deleting**

- [ ] Press 📎 and send a photo. It shows in the chat for both people. Click it: it opens full size. Once your friend has seen it, it's gone from Supabase → Storage → chat-files, but still shows for both of you.
- [ ] Log in on another device and open that chat. The old photo says "no longer available".
- [ ] Send a big photo (like a phone camera photo). It's shrunk and sent. Try a video over 5 MB: it says it's too big.
- [ ] Drag a photo from your computer into the chat, and a picture from a website. Both send.
- [ ] Send an MP4 video under 5 MB (from a phone too). It plays in the chat.
- [ ] Every chat says "🕒 Messages are deleted after 7 days" at the top. In Supabase → Integrations (or Database) → Cron, the job "drawlab-delete-old-messages" is listed, running every hour.
- [ ] Friends tab: ⋮ next to a friend opens a panel with Message, Nickname, Mute, Unfriend, Block. Clicking somewhere else closes it.
- [ ] B sends A 3 messages while A is in another chat. A's chat list shows a red 3, and the Chats tab shows 3. ⋮ → Mute: the red number goes, 🔕 shows. Unmute: it comes back. Open the chat: it goes.
- [ ] A sends a message. Under it: Sent, then Delivered (B's device got it), then Read (B opened the chat). Only A's newest message shows this.
- [ ] A types: B sees "(A's name) is typing…" above the box. A doesn't. A deletes the words: it goes away.
- [ ] Phone: hold your finger on your own message for half a second. Edit and Unsend appear. Computer: right-click it. Nothing appears for other people's messages.
- [ ] Edit a message: B sees "… is editing…", then the new words with "Edited" under them. Escape or Cancel stops editing.
- [ ] Home page: the chat is on the left. Open a chat, then open a drawing: the same chat is in the bottom panel. Go back home: it's on the left again. Phone: the chat is above your drawings.
- [ ] Two friends with Sunrise open: each sees a green dot on the other's picture (friends list and chats). One closes Sunrise or logs out: within about 2 minutes, the other sees a grey dot. Someone who isn't your friend never shows a dot.
- [ ] The chat list shows "N of 10 chats". With 10 chats, New group and 💬 Message (to a friend you haven't chatted with) say you can have up to 10. Leave or delete one, and it works again. Try to start a chat with a friend who has 10: it says they already have 10.
- [ ] Layers: make 3 overlapping shapes. Select the bottom one: "Layer 1 of 3". Type 2 and press ▲ Forward: it's on top. ⏬ To back and ⏫ To front work. Undo puts it back. Save Picture keeps the order.
- [ ] Zoom: − and + change the % and everything gets smaller or bigger together. Draw and drag at 200%: they land where you point. Press the %: back to 100%. Ctrl + mouse wheel zooms where the mouse is. Phone/iPad: pinch with two fingers.
- [ ] Cursor tool, zoomed in: the pointer is a ✋ over empty canvas. Drag it: the page moves with you. Dragging a shape still moves the shape. At 100% on a normal drawing there's no hand (nothing more to see).
- [ ] Vertical (phone) and Vertical (A4): a white portrait page in the middle. Draw at the bottom of it, add shapes and a photo. Save Picture: the picture is exactly the page (1080 × 1920 or 1240 × 1754 at Normal). Go home and open it again: still a page.
- [ ] Export: Graphic shows Normal / High / Best. The pixel size in the panel doubles at High and triples at Best. Text and shapes look much sharper at High than at Normal.
- [ ] Open Sunrise while logged out: loading screen, then log in / sign up (no apps page). Log in: the apps page. Draw opens the drawing app; Chat opens Sunrise Chat full screen. ⌂ Apps and the logo go back. Refresh while in Chat: still in Chat, with no login flash. Log out: back to log in; logging in again shows the apps page.
- [ ] Layers: add a photo and press ⏬ To back. Draw over it: the line is over the photo. Press ⏫ To front: the photo covers the line. ＋ New layer, draw on it, hide it with 👁, rename it, move it with ▲ ▼, delete it. The eraser only rubs out the picked layer. Save Picture matches the screen. Open the drawing again: the layers are still there.
- [ ] Redo: undo something, press ↷ Redo or Ctrl+Y: it's back. Draw something new: Redo goes grey.
- [ ] Copy/paste: select a shape, Ctrl+C, Ctrl+V twice (two copies, further along each time), Ctrl+D. Copy a screenshot (Windows+Shift+S) and press Ctrl+V on the canvas: it's added as a photo.
- [ ] Draw a closed shape with the brush, pick 🪣 and click inside: it fills up to the lines only. Try 50% opacity.
- [ ] 💧: click a photo: the colour box takes its colour, and the Brush is picked again.
- [ ] Opacity 50%: a line is see-through, and doesn't get darker where it crosses itself.
- [ ] Shift+click two shapes: both blue, Properties says 2 selected. Drag one: both move. Arrow keys nudge both. Shift+drag a box over shapes: they're selected. Ctrl+A, then Delete.
- [ ] Text: B, I, U on a whole box, and on highlighted words. Save Picture keeps them. Open the drawing again: still there.
- [ ] Tools tab: try every brush. Smoothing 10: draw a wobbly line, it comes out smooth. With a stylus, press harder: thicker.
- [ ] Blank canvas: the New canvas window shows 6 sizes. Pick Landscape (HD): a 1920 × 1080 page; Save Picture is 1920 × 1080. Type 800 × 600: an 800 × 600 page. Type 10: it says 50 to 4000.
- [ ] Curve tool (P): click 4 points, drag one, press Enter: a smooth curve through them. Click the first point to close a shape. Esc throws one away. Works with a finger (Finish / Cancel).
- [ ] Smoothing 10: draw fast and stop (keep holding): the line catches up to the pointer.
- [ ] Put in a dull or dark photo, select it, press Enhance: it's clearer and more colourful straight away. Hold to compare shows the original. Apply, then Undo: back to the original.
- [ ] Turn the view (R or the buttons) and flip it (F): draw, drag a shape and drop a photo; they land under the pointer. Save Picture isn't turned. 0 puts it straight.
- [ ] Smudge a stripe of colour into an empty area; Blur a hard edge (go over it a few times).
- [ ] Paint bucket → Gradient to: drag across a closed shape; it fills from one colour to the other.
- [ ] Draw with a few colours: they appear as recent swatches. Palettes → Save my recent colours as a palette. Log in on another device: it's there (after update 8).
- [ ] Tools → Guides → Grid / Thirds: lines over the drawing, not in Save Picture.
- [ ] Home page: Duplicate a drawing; put it in a New folder; the folder tab shows just it; search by name; take it out.
- [ ] Save Picture → Send to a chat: the friend gets the picture. Hold a message: react 👍 (the friend sees it), Reply (they see the quote).
- [ ] Dark mode button: everything goes dark except the drawing paper. Refresh: still dark.
- [ ] On the GitHub Pages site (not a double-clicked file): Chrome/Edge shows Install on the apps page; iPhone: Share → Add to Home Screen. Open it from the home screen: full screen, with the sunrise icon. Turn off Wi-Fi and open it: it still starts.
- [ ] Press ?: the shortcuts page.
- [ ] Perfect shapes: draw a wobbly circle and hold still for 2 seconds: it becomes a perfect circle. Try an oval, a square, a triangle, a curved arc and a wavy line. Untick Perfect shapes in Tools: holding still only makes straight lines again. Phone/iPad: hold your finger still.
- [ ] Wet paint: paint stripes of red, yellow and blue with the Pen, then drag Wet paint (white) across them: the colours smear along with it. Wet blue over orange makes a muddy mix where they meet.
- [ ] New brushes: draw with each one. Ink pen: draw fast then slow, the line gets thinner then thicker. Paintbrush: a long line shows streaks that fade out. Dry brush and Rough ink: they look like real ink brush strokes (rough edges, dry streaks), and the end of a Rough ink line gets thinner when you let go. Watercolour: go over a line again, it gets darker. Neon on a dark photo or dark background looks like a glowing sign. Rainbow ignores the colour box. Phone/iPad: drawing with Paintbrush still feels smooth on a long line.
- [ ] Mirror ↔ / ↕ / ✚: draw on one side, it's copied across the dashed line(s).
- [ ] Drag a shape near the middle of the page: it snaps there with a pink line. Hold Alt: no snapping.
- [ ] Select 2 shapes, 🔗 Group: clicking one selects both, dragging moves both. ⛓ Ungroup.
- [ ] 🔒 Lock a shape: it can't be dragged, resized or deleted. 🔓 Unlock.
- [ ] Select (L): draw a loop round part of a drawing, drag it somewhere else, press Enter. Undo puts it back. Try a corner (bigger), the round handle (turn), Flip, Stamp a copy and Delete. Phone/iPad: with a finger.
- [ ] Layers → sliders: move Hue: the layer changes colour as you slide. Apply, then Undo. Try Cancel.
- [ ] Text box → Effects: Outline, Shadow, Curve 70 and −70. Click in to type: it goes straight; click out: curved again. Save Picture and SVG look the same. Try a new font (like Pacifico).
- [ ] Tools → Animation: draw a ball, ＋ copy frame, move the ball a little, repeat 4 times. Onion skin shows the frames before and after. Play. Save a GIF and a Video; both play (try the video on an iPhone too). Open the drawing again: the frames are still there.
- [ ] Chat → search: type a word from an old message; click the result: the chat opens there.
- [ ] Chat → microphone: say something, press it again: the friend can play it. Try the bin. Phone and iPad too (allow the microphone).
- [ ] After step 6 in SETUP-ONLINE.md: Account → Notifications → Turn on (allow it). Close Sunrise; the friend sends a message: an alert pops up. Tap it: Sunrise opens that chat. Mute the chat: no alert. Turn off: no alerts. iPhone: add to Home Screen first.
- [ ] Fill a shape, tick Gradient to and pick a second colour: it fades top to bottom. Save Picture keeps it.
- [ ] Photo → ✂ Crop / 🪄 Remove background: click a plain background, it disappears; drag the crop box; Apply.
- [ ] Two friends in the same shared drawing: each sees the other's arrow and name moving over the canvas. Move off the canvas: it goes.
- [ ] 📌 Comment, click a spot, type a note: a numbered pin appears for both. The friend clicks it: they see your name, the time and the note, but no Delete. The owner can delete anyone's. Untick Comments: pins hide. Save Picture: no pins in it.
- [ ] 🕘 Version history → 💾 Save a version now: it's listed with a little picture. Clear the drawing, then ↺ Restore: it's back, for the friend too. Undo takes it back. Leave the drawing and open it again: a new version is listed.
- [ ] Chat app on a computer: tiles at the top left, details on the right. Groups tab shows only groups; the search boxes find chats and friends; 🙂 adds emoji; holding a message adds a reaction.
- [ ] A group's details → Add a description: a friend sees it. Group drawing: the friends get it in their 📥 Inbox, and the chat says so.
- [ ] 📞 Voice call between two devices on the same Wi-Fi, then on different networks (Wi-Fi and phone data): the other device rings, Answer, you hear each other, mute works, hang up ends it for both, the chat says "📞 Voice call · 1 min".
- [ ] 🎥 Video call: both see each other; camera off hides yours. Decline: the caller is told, the chat says "Missed video call".
- [ ] Press ?, click Brush's key and press K: K picks the Brush, B doesn't. Reset keys. [ and ] change the brush size.
- [ ] Draw home page: Today's challenge → Start drawing → draw a line: a "New badge!" pops up, the streak says 1 day. Account → Badges shows them.
- [ ] Apps page → Games. Speed Sketch: Start, draw, Save to my drawings opens it in Draw. Trace It: a neat trace gets 3 stars. Memory Draw: the picture goes after 5 seconds.
- [ ] Draw & Guess on two devices (one a phone), both picking the same chat: Start, the drawer picks a word, the other sees the drawing live and guesses it, scores match, Game over shows the winner.
- [ ] 🎬 Time-lapse after drawing a few lines: ▶ Play shows it being drawn. ⬇ Save video downloads a .webm that plays (try Chrome/Edge and an iPhone).
- [ ] New look: log in page (computer: picture on the left, form in the middle of the right half; tablet: thinner picture; phone: picture banner on top, form below; a short window scrolls to the whole form), apps page, home page (chat on the left), editor. Click the "sunrise." logo in the editor: the drawing is saved and you're on the apps page.
- [ ] Unsend a message and a photo. They disappear for both people.
- [ ] Delete a 1-to-1 chat. It's gone for both people, with all its messages and photos.
- [ ] Make a group. Others don't have 🗑 Delete group; the maker does. Delete it: gone for everyone.
- [ ] Make another group. Everyone leaves. After the last person leaves, it's gone (check in Supabase → Table Editor → chats).

**Clear**

- [ ] The Clear button is right after Undo in the top bar (always visible), with a red outline, the same size as the other buttons. Pressing it always asks first.
- [ ] Press Clear. A box asks "Do you want to clear your whole drawing?" with Clear it and Keep drawing. Nothing else can be pressed until you answer.
- [ ] Press Keep drawing. The box closes and nothing is cleared. Laptop/PC: try Escape too.
- [ ] Pick a colour, size and tool, then press Clear and Clear it. The drawing, text and shapes all go, and the colour, size and tool are the same as before.
- [ ] Press Undo after clearing. Everything comes back.

## Design decisions

- **Icons, not emoji, in the app itself.** Buttons, badges, the streak, the
  games (cards, shapes, clocks, stars, the Draw & Guess feed) all use the
  line icons in `js/icons.js`, so they look the same on every device.
  Emoji stay only where they *are* the content: stickers, the emoji picker,
  message reactions and what people type. The messages Sunrise sends for
  you (calls, "I started a drawing", game invites) still start with an
  emoji (so notifications read well), but the chat shows it as an icon.
- **No browser pop-ups.** The browser's own `prompt`, `confirm` and `alert`
  boxes look plain and out of place, so Sunrise asks with its own panel
  (`js/ask.js`): `askText` (a box to type in, with the old name ready to
  change), `askYesNo` ("are you sure?") and `tellUser` (a message with OK).
  It follows light and dark mode. Enter = OK, Escape or clicking outside =
  Cancel. For deleting or leaving things the button is red and Cancel is
  picked first, so pressing Enter by accident is safe. OK is greyed out while
  a name box is empty. Comments and group descriptions get a bigger box
  (Ctrl+Enter to post).
- **The eraser only erases the brush drawing.** Text boxes and shapes are
  separate objects that sit on top of the drawing. To remove one, select it and
  press Delete. This is how most apps with separate objects work, like
  PowerPoint, Google Slides and Canva.
- **The canvas never gets smaller.** When a panel or the window takes up more
  room, the part of the canvas that doesn't fit is hidden, not cut off. Making
  the space bigger again brings it back. Save Picture saves only the part you
  can see.
- **A line stops when the pointer leaves the canvas** and doesn't start again
  until you press again (see Expected behaviour).

- **The Eraser is a separate tool, not a colour.** It doesn't change the colour
  you picked, so switching back to Brush brings your colour back.
- **The Eraser truly removes drawing.** It cuts the drawing away so those
  pixels are empty, instead of painting white over them. The drawing sits on a
  see-through layer with a white background behind it, and Save Picture adds
  that white background to the saved PNG.

- **Brush size: a slider plus three preset buttons**, because it's
  straightforward for the user and keeps the app simple. Smallest 1, largest
  40, default 5. A preview dot shows the current size. Changing the size only
  affects new lines, and size and colour never change each other.

- **The left panel is the Properties panel.** When a text box, shape or line
  is selected, its options (Colour, and Font for text) are shown there. They
  moved out of Home. The brush Colour, Quick colours and Size stay in Home,
  because they're for drawing, which works with nothing selected.
- **Thickness, Size and Rotation are in the Properties panel.**
  - Thickness is a slider for everything. For shapes and lines it's the outline (1 to 40). For text it's 0 to 10.
  - Text thickness is made by drawing an outline round each letter in the same colour, so it works with every font. (Normal and Bold buttons were tried first, but a slider was wanted.)
  - Size and Rotation are number boxes, so you can type exact values like 90°.
  - Font comes last in the panel, because its list is long.
- **Outline and Fill are in the Properties panel.**
  - A shape's outline uses the big Colour section and the Thickness slider, plus a Show outline tick box.
  - A text box's Colour and Thickness are for its letters, so its box outline has its own colour, thickness and Show outline in a "Box outline" section.
  - Fill works the same for text boxes and shapes.
  - Lines get no Fill and no Show outline, because a line is only an outline.
  - New text boxes start with no outline and no fill, and new shapes start with an outline and no fill, so nothing changes until you ask for it.

- **Clear asks first.** Clearing wipes all your work, so a box asks "Do you
  want to clear your whole drawing?" with **Clear it** and **Keep drawing**.
  Keep drawing is picked first, so pressing Enter by accident is safe. The
  Clear button has a red outline (same size as other buttons) and sits right
  after Undo in the top bar (moved there 15 November 2026, product owner's
  choice; it used to be at the end of the Home row, away from Undo). Because
  it's next to Undo now, the "are you sure?" box matters even more. The old "New Drawing" button
  next to Save was removed, so there's only one Clear button. Clearing keeps
  the colour, size and tool.

- **Saving opens an Export panel first**, in case Save Picture was pressed by
  accident. It has a preview (the real file, so JPG's slight blur shows), the
  file name, the picture size and the file size, the Picture type, and two
  buttons: **Discard** (red, close without saving) and **Export** (green, save). Export is
  picked first, so pressing Enter saves. Discard and Escape do the same thing.
  The picture type moved from the top bar into this panel.
- **You choose the picture type when saving.** PNG is the default, because it
  keeps every pixel exactly, so lines and text stay crisp. JPG and WebP make
  smaller files, but blur sharp edges a little (saved at 92% quality). If a
  browser can't make WebP pictures (like older Safari), WebP isn't shown in
  the list.
  - The file name is `drawlab-YEAR-MONTH-DAY-HOURMINUTE` plus `.png`, `.jpg` or `.webp`, so saves sort
    in date order and never overwrite each other (unless you save twice in
    the same minute, when the browser adds a number like `(1)`).
  - The background is always solid white. This matters most for JPG, which
    can't be see-through, so empty spots would otherwise come out black.
  - "Saved!" shows for 2 seconds after saving.
  - "Full size" means the whole canvas area you can see, with one picture
    pixel for each screen pixel. If a panel is covering part of a bigger
    canvas, that hidden part isn't saved (see "The canvas never gets
    smaller").

- **Accounts are online, with Supabase** (product owner's choice, replacing
  the earlier "kept in the browser" accounts). Supabase gives free logins, a
  database, and live updates for chat, with no server program to write or look
  after, so Sunrise stays a plain website (no server code of our own). The safety rules live in the database
  ([supabase/setup.sql](../supabase/setup.sql)), not in the page, because anyone
  can change the page's code in their own browser.
- **The website is on Cloudflare Pages, and still on GitHub Pages**
  (product owner's choice, December 2026): Cloudflare Pages
  (sunriseonline.pages.dev) is the home for new users; GitHub Pages keeps
  working for existing ones. Both are free, use the Learn-web repository, and
  update by themselves after every push.
- **Email is optional** (product owner's choice). Supabase needs an email for
  every account, so an account without one gets a pretend one made from its
  username, like `sam@drawlab.invalid`. `.invalid` is reserved: it can never
  be a real email, so nobody else can own it or get mail for it. Adding a real
  email swaps the pretend one for it, so after that you log in with the email.
  Emails are never shown to anyone else.
- **Confirm email is off** (needed for accounts without an email), and so is
  **Secure email change** (the pretend email can't confirm anything). When you
  add a real email, Supabase emails it a link, and the email only changes once
  you click it. That proves the email is really yours.
- **Chats can be 1-to-1 or groups** (product owner's choice). Only friends can
  be put in a chat, so strangers can't message you.
- **Old browser accounts can be moved online** (product owner's choice). It
  asks for the old password, so on a shared computer nobody can move someone
  else's drawings into their own account.
- **Photos are only sent to the server when they change.** The drawing saves
  after every change, and photos are big, so this keeps saving quick.
- **Saves happen in order**, one after another, so an older save can never
  finish after a newer one and undo it.
- **Sharing is with friends, through an inbox** (product owner's choice). Project
  files were removed. Only the owner can share, and only with friends.
- **Everyone edits at once** (product owner's choice). Each change is sent as
  "what's different": the items that changed, and a small picture of the part of
  the brush drawing that changed. If two people change the very same thing at
  the same moment, the last change wins. Changes that arrive while you're
  drawing or dragging wait until you let go.
- **Undo only undoes your own work.** After a friend's change, Undo starts again
  from there, so it can never undo something they did.
- **Chat photos and videos are deleted once delivered** (product owner's choice).
  The server only passes them along: when everyone in the chat has
  downloaded a file (each browser says "got it"), it's deleted. Each browser
  keeps its own copy (in IndexedDB). This keeps the 1 GB of free storage from
  filling up. The catch: other devices can't see old photos.
- **Size limits** (product owner's choice): photos 1 MB, videos 5 MB, 50 MB a
  week per person.
- **Export quality ("Graphic")** (product owner's choice): Normal (same size as the screen), **High** (2× sharper, the default) and Best (3× sharper). High and Best draw everything again at that size, so text, shapes and photos come out crisp. The brush drawing is made of dots, so it gets bigger but not sharper. PDFs print the same size whatever you pick, just sharper; SVG is sharp anyway.
- **Zoom works on a "stage"**: the canvas and every item sit on one box that's scaled up or down, so they always zoom together. Mouse movements are divided by the zoom, so dragging and drawing land in the right place.
- **Sunrise theme** (product owner's choice): warm sunrise colours (coral, orange, peach, gold) with a soft, rounded, modern look (inspired by apps like Canva, but our own design). Only colours, corners, shadows and the font changed; **nothing moved**. Borders kept their thickness, so every panel is exactly where it was. All the colours are in one list at the top of `css/base.css` (the `--sr-...` names; `css/studio-theme.css` changes them for the redesign), so the theme can be tuned in one place. The colours you draw with aren't affected.
- **Up to 10 chats each** (product owner's choice). It counts every chat
  you're in, so it's checked for everyone being added, not just the person
  making the chat.
- **Up to 20 drawings each** (product owner's choice), so the 500 MB free
  database can't fill up. Drawings are kept on the server until deleted (so
  they open on every device); this limit keeps that safe.
- **Chat photos and videos are kept in Supabase Storage** while they wait to
  be delivered, not in the database, because videos are big. Each chat has its own private folder, so deleting a
  chat can delete all its files.
- **Chat messages are deleted after 7 days** (product owner's choice), instead
  of being kept for ever. Most chat apps keep messages on the server (so they
  show on every device); keeping only the last week is a middle ground for
  privacy. Supabase doesn't let the database delete stored files, so old
  photos and videos are deleted by Sunrise itself, once a day, when someone
  logs in.
- **"Sunrise Studio" look (6 December 2026):** a lighter purple-and-peach theme,
  Inter font, white panels, a "sunrise." logo, and welcome text on the log in
  and home pages. The log in page adjusts to any screen size (two columns on
  computers and tablets, a banner and the form on phones). It's in `css/studio-theme.css`. Places stay the same as before (product owner's
  rule): the home page chat is still on the left, and above your drawings on
  phones. The "sunrise." logo in the editor saves and goes back to the apps page.
- **Icons, not emoji** (product owner's choice, 6 December 2026): every button,
  tab, menu and list uses line icons from Lucide (lucide.dev, free, ISC
  licence), like professional apps. They're copied into `js/icons.js` (only
  the 75 we use), so Sunrise doesn't depend on another website. They take
  the colour of the text, so they suit every button. Dropdown lists (Brush,
  Mirror) are plain words, because a dropdown can't show pictures. Stickers
  are still emoji: they're pictures you put in a drawing, not buttons.
  The logo's sun is drawn into the page, so it shows on the loading screen.
- **Drawing speed** (6 December 2026, after some brushes lagged): measured
  first, then fixed. Every brush now keeps up with the screen (about 60
  pictures a second), and letting go takes about 40 ms instead of up to 2.7
  seconds. How:
  - Paintbrush, Dry brush and Rough ink only redraw the end of the line: the
    rest is frozen into a picture (`drawWhole` in canvas.js), and they redraw
    at most once per screen refresh.
  - Neon and Watercolour add their glow once, when you let go, instead of
    blurring every little piece (while drawing, the browser shows the glow
    cheaply). Only the part you painted is blurred.
  - Mouse positions closer together than a tenth of the brush size are
    skipped (too small to see).
  - Crayon and Charcoal reuse their grain pattern instead of making it again
    for every little piece.
  - The "before this line" photo (for straight lines and Perfect shapes) is a
    quick copy, not a read of every pixel.
  - When nobody else is in the drawing, Sunrise doesn't work out what to send
    to friends (it starts again from the saved drawing when someone joins).
- **Folders are each person's own** (a small `drawing_folders` table), so
  filing a friend's shared drawing doesn't move it for them.
- **Palettes are private**: they're read and saved through two small server
  functions, not a column other people could read.
- **Reactions are a fixed set of six** (👍 ❤️ 😂 😮 😢 🎉), checked by the
  database, and friends are told about changes through the chat's private
  live channel (only members can join it).
- **The offline copy only keeps Sunrise's own files**, never account data.
  The page is always fetched fresh first (so updates show), and the other
  files are saved by version (`?v=`), so a new version is fetched once.
- **Dark mode never changes the drawing**: only Sunrise around it.
- **Comments are a separate list, not part of the drawing**, so they never end
  up in saved pictures, Undo or Clear, and deleting the drawing deletes them.
- **Version history keeps the newest 5 versions, and the last one of each of
  the 3 days before** (product owner's choice, 10 December 2026; it was the
  newest 10), at most one a minute, made every 50 changes and when you leave.
  Versions share pictures with the drawing, but a layer that changed is a new
  file, so keeping fewer saves space.
- **The time-lapse is only kept while the drawing is open** (product owner's
  choice), so it costs no server space. Its pictures are small JPGs.
- **Live cursors are sent about 12 times a second** over the drawing's private
  live channel, and never saved.
- **Profile pictures are tiny** (128 × 128 pixels), so they load fast everywhere.
- **Every change saves automatically**, so there's no Save button to forget.
  Undo's snapshots are what get saved.
- **Templates are made of normal items** (text boxes, shapes and stickers), so
  everything can be edited. Their places are shares of the canvas, so they fit
  any screen.
- **Stickers are emoji turned into pictures.** Every device has emoji built in
  (free, nothing to download). Making them pictures keeps them looking the same
  in saved pictures.
- **PDF holds the picture as a JPG**, sized to print the same size as it shows
  on screen. That keeps the PDF code small. Text in the PDF can't be selected.
- **SVG keeps shapes and text as shapes and text**, so they stay sharp at any
  size. The brush drawing, photos and stickers are made of dots, so they go in
  as pictures.

## Known issues

- The **Tools** tab button does nothing.
- The Properties Colour controls don't show the selected item's current colour yet. They show the last colour you picked.
- After you erase a line, its ends are still remembered, so it can still join
  onto a new line (and the blue dot can still appear there).
- Shift to snap rotation only works with a keyboard, so phones and iPads can't snap.
- The file is still called `hello.html`. It could be renamed to match the app.
  (If you do, change the Site URL and Redirect URLs in Supabase too.)
- "⌂ Home page" and the "Home" tab have similar names. **TO DECIDE:** rename
  one (for example, the tab could become "Draw")?
- The template cards show an emoji, not a small picture of the real design.
- If the same drawing is open on two devices at once, whichever saves last
  wins, and the other device's changes are lost. (Fixing this is part of
  "editing together live" in version 2.)
- Sunrise needs the internet. Without it you can keep drawing, but nothing is
  saved until the internet is back (it keeps trying every 10 seconds). Closing
  the page while offline loses the unsaved changes.
- Chats only show the newest 100 messages.
- Free Supabase projects pause after a week of nobody using them (see
  [SETUP-ONLINE.md](SETUP-ONLINE.md)).
- Supabase's built-in email sender only sends a few emails an hour, so if lots
  of people ask for a new password at once, some might have to wait.
- Accounts without an email can't get a new password if they forget it.
- The online dot can take up to about 2 minutes to turn grey (if Sunrise
  closes without saying goodbye, like when a phone goes to sleep), and up to
  30 seconds to update on your screen.
- When drawing together, if two people change the very same item at the same
  moment, one change wins and the other is lost. Two people drawing with the
  brush in the same spot at the same moment can also overwrite each other's
  strokes there.
- After a friend changes the drawing, Undo can't go back past their change.
- A very big change (like a huge photo, or Clear on a big canvas) is too big to
  send live, so it's saved first, and the others load the saved drawing. That
  takes a few seconds.
- If you delete your account, photos and videos you sent stay in the storage
  (their messages are deleted, so nobody can see them). They can be cleaned
  up in Supabase → Storage.
- Free Supabase storage is 1 GB in total for chat photos and videos (it only
  holds files that haven't been delivered yet).
- Old chat photos and videos only show on the device that received them. On a
  new device, or after clearing browser data, they say "no longer available".
- A photo or video in a group stays on the server until everyone in the group
  has opened the chat (at most 7 days).
- Old chat photos and videos are only deleted when someone in that chat logs
  in (at most once a day), so they can stay in storage a little longer than 7
  days. Nobody can see them after 7 days, because their messages are gone.
- Filters only work on photos and stickers, not on the brush drawing.
- Dragging pictures from websites only works when the website allows copying its pictures. Many do (like Wikipedia); some don't. Dragging only works with a mouse on a computer, not on phones or iPads.
- Saved picture file names don't use the drawing's name yet.
- Turning the view can hide the corners of a big page until you zoom out (the view turns round the middle of the page).
- Smudge and Blur only work on the layer you're drawing on (not photos, stickers or text). Blur is softer in older Safari (before 2024).
- Enhance can't add detail that isn't in the photo: a tiny, very blurry photo gets clearer but not sharp. Very big photos can take a second or two when you press Apply.
- Gradient fill uses two colours, in a straight line (no round gradients).
- Folders, palettes on every device, replies and reactions need update 8. Before it's run: no folders, palettes stay in this browser, and replies/reactions say the server needs updating.
- The offline copy only works on the real website (GitHub Pages), not on a hello.html opened by double-clicking. Offline, you can open Sunrise, but saving, friends and chat wait for the internet.
- Wet paint only mixes with paint on the layer you're drawing on (not photos, stickers or other layers). It reads that layer once as you press down, which can take a moment on a very big page.
- A very big Watercolour stroke across a large page can still pause for about a tenth of a second when you let go (its soft edges are blurred then). Making the Undo picture takes about 30 ms on a 1920 × 1080 page.
- Perfect shapes only knows circles, ovals, triangles, 4-sided shapes, arcs, straight lines and curves. Stars, hearts and other shapes become smooth curves instead. A very squashed oval can sometimes be taken for a 4-sided shape.
- The Paintbrush, Dry brush and Rough ink draw their whole line again each time you move, so on a slow phone a very long line with them might feel a little slow. Lift and start a new line if it does. Neon glows best on dark colours (on white paper the glow is soft).
- Comments and version history need `supabase/updates/update-7-comments-history.sql`. Comments can only be added once the drawing has saved once (a few seconds after starting it).
- Comments are written in a simple pop-up box, and can't be edited (delete and write it again).
- Versions older than the ones kept (the newest 5, and one from each of the 3 days before) are deleted for good.
- Select only lifts from the layer you're drawing on (not photos, stickers, text or other layers).
- Animation frames are for the brush drawing only: text, shapes, photos and stickers are the same in every frame. Every frame is saved as a picture of every layer, so a big page with lots of frames makes a big drawing (the server allows 30 MB a drawing). While a friend is drawing with you, frames can't be changed (everyone stays on the same frame). Videos are recorded in real time, so saving one takes as long as it plays (at least 3 seconds). GIFs can only have 256 colours, so smooth colour fades can look a bit stripy.
- The new fonts need the internet the first time (then the browser keeps them).
- Voice messages need update 9. Some older browsers can't record sound; iPhones record .m4a, which some older computers can't play.
- Notifications can't be fully tested on your own computer: they need the real website (https), update 9, the Edge Function and the webhook (step 6 in SETUP-ONLINE.md). A device that's off for over an hour misses the alert (the message is still in the chat). Browsers always show the alert, even when Sunrise is open on that chat.
- The chat's new look, calls and badges need update 10 for group descriptions, calls, streaks and badges (until then those parts are hidden or say the server needs updating).
- Calls are 1-to-1 only (not groups). They connect straight between the two browsers using free "STUN" servers. On some networks (some schools and offices, some phone networks) a direct connection is blocked and the call can't connect (Sunrise says so). Fixing that needs a paid relay ("TURN") server. If Sunrise is closed, a call isn't heard: the "Missed call" message (and its notification) tells you.
- Changed keyboard shortcuts are kept on that device only (not your account).
- Drawing files: if Sunrise is closed in the middle of deleting a drawing (or an account), some of its files can be left behind in storage (they take space but nobody can see them). Opening a drawing downloads its pictures one file each (it's quick, but a drawing with many layers and frames makes many small downloads).
- Draw & Guess needs update 11 (until then it says it can't join). Everyone in the chat who opens the same game is in the same room (one game per chat at a time, up to 10 people; the drawing is sent about 7 times a second, so a full game uses about 60 of the free plan's 100 live messages a second). Someone who joins in the middle can guess from the next turn, but only draws in the next game. Points are worked out on each device; someone who changes Sunrise's code could cheat (it's a game between friends). Best scores in the Games app are kept on that device.
- Badges for an animation, drawing together and calls are noticed when they happen (on that device). Someone could give themselves a badge by changing Sunrise's code; it only affects their own badges.
- The time-lapse starts again when you refresh or leave the drawing. Saved videos are `.webm`, which some older iPhones and Macs can't play. Very long sessions keep every other picture, so the video stays a sensible length.

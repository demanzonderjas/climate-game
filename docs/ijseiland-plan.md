# IJseiland: plan to rebuild it at Boereneiland level

## Why

Boereneiland has its own engine (`FarmEngine`, ~3,850 lines), a 2800×2250 map made of real
places, and ten chores that build on each other. Stadseiland has the same map size, living
traffic (`traffic.ts`) and jobs that belong to the town. IJseiland has none of this: the default
map, no system of its own, and five loose jobs (sort, slide, blankets, a good/bad quiz, a lever).
Only the blankets are about ice.

There are also mistakes in the facts:

- Noor talks about **penguins**. The island is Arctic (polar bear, walrus, reindeer, snowy owl,
  puffin), and penguins only live in the south. Remove them.
- "If the ice melts, the sea rises" is only true for **ice on land**. Sea ice that melts doesn't
  raise the sea. That difference becomes one of the island's lessons.
- The lab quiz (car bad, bike good) could be on any island.

## What a 6–10-year-old should take away

All of it should be something they **see happen** on the island, never only read:

1. **Warmer air melts the ice.** The warmth comes from burning oil, gas and coal. The station's own
   diesel generator is the example close by.
2. **Animals need the sea ice.** Polar bears hunt seals from the floes and walruses rest on them.
   Sea ice shrinks in summer and comes back in winter, but less each year.
3. **White sends sunlight back, dark soaks it up.** Snow keeps itself cold. Dark water and soot
   warm up and melt more, so melting speeds itself up.
4. **Ice on land raises the sea, ice in the sea doesn't** (the ice-cube-in-a-glass test). That is
   the link to the coasts of the other islands.
5. **Scientists measure it.** Stakes in the glacier show how much ice is gone, and ice cores hold
   air from long ago.
6. **The real fix is less warmth.** Covering a glacier with blankets helps only a little, so the game
   doesn't teach it (the blanket job was dropped). Making less warmth is what the station's power and
   the other islands are about.

As on the other islands, the island itself heals as you do the right things. That's the game's
simplification, but it never claims a child can refreeze the Arctic by hand.

## The map (2800 × 2250, like Stad and Boer)

```
            glacier (land ice): measuring stakes, ice-core spot, glacier tongue
     wind ridge                                         snowy owl cliff
     (turbines, panels)     research station
                            (Noor, lab, freezer,         the bay: sea ice floes,
     generator shed          the board)                  seals, polar bear
                                                          walrus beach
     fox dens      melt pools / soot field
     kennel (Olaf, sled dogs)      shop                   harbour (ship at the quay)
                               pier
```

- Snow, ground and pools use the theme's sick/healthy colours, as now. On top of that the
  **melt pools** really grow and shrink with health, and soot lies as dark patches the child
  can clean.
- The sea in the bay is drawn by the engine with the floes on it, not as a prop.

## The engine: `IceEngine` (`src/world/ice.ts`)

Set up like `FarmEngine`: `class IceEngine extends IsleEngine`, a `def.ice: IceDef` with the
places, and an `IceSave` in `st.ice`. `src/world/islands.ts` (`makeEngine`) picks it the same way it picks `FarmEngine`,
and its screens are in `IceScreens.tsx`. Jobs use `kind: 'ice'` with an `IceTask`, like `FarmJob`.

### Systems that run by themselves

1. **Sea ice.** A list of floes in the bay, each with a size from 0 to 1. Each floe's size heads
   towards a target set by island health, and shrinks a little in the afternoon sun and grows at
   night (it uses the existing weather and time of day). Big floes can be walked on (they're added
   to the walkable areas). Seals lie on them. The bear walks from floe to floe; when they're too
   small it ends up on land by the village, and the walruses crowd together on the beach. Cracks
   and pieces breaking off are drawn on the canvas.
2. **Light and dark.** The melt pools and soot patches each have a darkness. While the sun shines,
   dark spots grow slowly and white ones stay put. The child sees light bouncing off snow and
   sinking into dark spots in the drawing, not as text.
3. **Station power.** Supply (diesel, then wind and sun) against demand (heating, lab, radio,
   freezer). Diesel means smoke puffs (reuse the farm's `Puff`) and noise. Wind turbine output
   follows the existing weather. If there's too little power, the freezer warms up, which matters
   for the ice cores.
4. **The sled.** You drive it like the tractor, through the same engine hooks (`riding`, `speed`,
   `inertia`, `drawRider`). There is no shared `vehicle.ts`: almost all of the tractor's code is
   about its wheels, steering wheel and front/back views, which a sled doesn't have. The dogs run
   in pairs in front, on a rope, bobbing as they run.

## The jobs, in order (`IceTask`)

| # | Task | What the child does | Count | What they learn |
|---|---|---|---|---|
| 1 | `sled` | Meet Olaf at the kennel on the north-east coast. Drag a harness onto each dog, then ride the sled trail to the camp: the sled run (`SledRun.tsx`), a side-view game where you steer the team round trees, ice blocks and reindeer and jump rocks, stumps, foxes and meltwater (more meltwater the warmer the island), and grab fish to go faster. The trail is drawn on the snow; after the job the run can be ridden again from the kennel (best time, +1 point for a better one) | 4 dogs | How to get around the big map; no fuel needed |
| 2 | `power` | The station runs on diesel (smoke, noise). Carry turbine parts and panels up the ridge and put them up by dragging, connect them (reuse the `cables` puzzle), then switch the generator off | 3 turbines + panels | Burning fuel warms the earth; wind and sun don't |
| 3 | `measure` | Sled to 5 stakes on the glacier. At each one a small screen asks how many stripes stick out of the ice (counting). Take the numbers back and they appear on **the board** in the station: a bar for each year, getting shorter | 5 stakes | Scientists measure, and the ice gets thinner every year |
| 4 | `core` | Drill an ice core (turn by dragging, like the mill). Carry it to the freezer before it melts; that only works if the power from job 2 is on. In the lab, look at the bubbles: air from long ago | 3 cores | The ice remembers what the air was like |
| 5 | `white` | The blanket test in the experiment hut: a heap of ice cubes under a black blanket and one under a white blanket, under a heat lamp (predict, then lift the blankets). Then cause and effect at the shore-power post (draw matching lines). The ship at the quay plugs into shore power (carry the cable), then sweep the soot off four patches | 7 (test, lines, ship, 4 patches) | White sends sunlight back, dark warms up |
| 6 | `glass` | The ice-cube test in the hut, then a little map (glacier or floe?). Label the ice cave's wall, ending at the meltwater stream. Spot the six differences between then and now on the photo board | 4 (2 rounds, cave, photo board) | Land ice raises the sea, sea ice doesn't |
| 7 | ~~`blanket`~~ | *Dropped (decided 2 December 2026).* It could teach "cover the ice and it's saved". Its lesson, white sends sunlight back, is job 5's | – | – |
| 8 | `floes` | The sea ice is back. Catch the young animals in a game of tag (they run from you) and bring each to its mother, who walks about like every animal; then the pup trots behind her. Already built (sort job with `catch`, mothers as animals). The hunting bear goes out onto the floes again | 6 young | Animals need the ice |
| 9 | `skate` (`schaatsen`) | *A job again (decided 3 December 2026), and the lake stays open at all times.* The start post by the lake opens `LakeIce` the first time (drill a hole, lower the stick till its hook clicks under the ice, read the thickness, the 10 cm rule; +1 point). After that the lake is a rink and the post opens the skating race: a first win on a track earns 2 points, a better best time 1. The job counts the ice measured and a race won; done before the job comes up, it counts at once | 2 (measure, win a race) | Natural ice needs real cold; that's getting rarer |
| 10 | `report` (`rapport`) | Fill in Noor's logbook at the measuring board (`Logbook`: fill in the blanks, one line per thing learned). Carry it to the new radio post by the station, then tune in to Stadseiland, Boereneiland and the Koraalzee (`Radio`): each islander answers with what their island does, and how that helps the ice too. Replaces the old `lab` job (a house-style pick puzzle) | 3 (logbook, radio, 3 islands) | What you did adds up; everything is connected |

Nine jobs now that the blankets are gone; Boereneiland has ten. The current `sort`, `slide`, `pick` and `switch`
jobs are dropped. The animals from `sort` come back in job 8, and the lever is replaced by job 2.

## Doing things that help the climate

Besides measuring and learning, the child should do things on the island that really help. Most of the
jobs above already are such things; two more fit the research camp:

- **Clean power for the camp** (job 2): diesel out, wind and sun in.
- **The ship on shore power** (job 5): it stops running its engine at the quay.
- **Soot off the snow** (job 5): white snow stays cold longer.
- **The dog sled itself** (job 1): getting around without fuel.
- *New:* **keep the heat in.** The station leaks heat: find the draughts, close doors, fit insulation,
  and put on a thick sweater instead of turning the heater up. Its power use shows on the meter from job 2.
- *New:* **the camp's rubbish goes home.** Nothing is burned or left on the ice: sort the camp's
  waste into containers for the ship (as real polar stations do).

Where these two new jobs fit in the order is decided when steps 2 and 4 are built.

## The skating race (job 9, and playable again afterwards)

A race game of our own on the frozen lake, with the kind of fun kart racers have: boosts, things
to pick up, and close races. Our own items and look, nothing taken from an existing game.

**Opponents**, each with their own way of skating, and one race each, harder every time:

- **Arctic fox:** light and nimble, takes corners tightly, but slow on the straights.
- **Seal:** slides on its belly, very fast on straight lines, wide in the corners.
- **Polar bear:** the final. Strong and steady, and wipes others aside when it bumps them.

**How it plays**

- Seen from above like the rest of the game, the camera following you. 3 laps on a track marked
  with flags on the lake.
- Steering: drag your finger or mouse in the direction you want to go (or the arrow keys). The kid
  skates by itself and speeds up like the animals: you only steer and use items (space bar or
  Enter uses the item). Tapping in rhythm to push off was tried and dropped (2 December 2026).
- **Boost lanes:** strips of smooth, black ice that give a burst of speed.
- **Things to pick up** (one at a time, use with a button):
  - *Snowflake:* a short boost.
  - *Snowball:* roll it ahead; whoever it hits spins for a moment.
  - *Cold wind:* a gust from behind, so you glide faster for a few seconds.
  - *Fish:* throw it onto the track; the bear or seal that passes stops to eat it.
- **Thin ice:** where the ice is thin it cracks, with dark water around it, and you sink in briefly
  and lose speed. **How healthy the island is decides how much thin ice there is**, so the race is
  easier the colder you made the island. That ties the race to everything else you did.
- **Slipstream:** skate close behind someone to go faster.
- **Close races for every child:** opponents who are far ahead slow down a little, and ones far
  behind speed up, so a 6-year-old can still win and a 10-year-old has a fight. Losing just means
  "try again", with Olaf encouraging you.

**Afterwards:** a cup in your room or the Animal Book, and racing again whenever you like from a
starting post at the lake. Beating your best time gives a few climate points.

**The fact behind it:** the Netherlands used to skate on natural ice every winter. The big tour on
natural ice, the Elfstedentocht, hasn't been held since 1997 because the winters have become too
warm. Noor or Olaf tells this as a short story before the first race.

**Build:** its own module (`race.ts` for the logic, `Race.tsx` as a full-screen panel on its own
canvas), so it doesn't make `IceEngine` bigger. Art: the kid on skates (doll poses for pushing off
and gliding), the three animals skating, flags, the track, the start-finish line, the four pick-up
items, a cracking-ice spot and a cup.

## Build your own snowman (open at all times, like the lake)

Added 2 December 2026. A heap of snow by the pier opens `BuildSnowman.tsx`:

1. **Roll three balls.** Drag a snowball through the snow: the further it rolls, the bigger it gets, and it
   leaves its track. A dashed ring on the pile shows where it lands and how big it is there. Let it go on the
   pile. (Tap fallback: a tap on the ball makes it grow, a tap on the ring stacks it.)
2. **Dress it.** Drag things from the tray onto the snowman, as many as you like: coal, a carrot nose,
   branches, mittens, a top hat, a woolly hat, a bucket, a scarf, a pine cone, a broom. The wool comes in
   four colours. Each thing takes the size of the ball it lands on; a hat sits down on the head, a scarf
   goes round the nearest neck (its back half behind the ball above), arms and noses mirror on the right
   side. Drag a thing off to take it away.
3. **It stands on the island.** "Klaar!" puts the snowman where the heap was (saved in `st.ice.snowman`);
   tap it to change it. The first one earns a climate point, and it is in the Doe-boek.

**The climate link:** when it thaws (rain or heat, the weather of a warm island) the snowman sags into a
puddle and drips, more the less healthy the island is; when it freezes it stands up again. The first time
you see it sag you are told why.

**Art as building blocks:** only six drawings were generated (nose, branch, top hat, woolly hat, scarf,
mitten). The rest is made in `generate.mjs` from pictures that existed: the snowball, coal from the grey
stone (`dark`), the bucket upside down (`turn`), and the wool in three more colours (`hue`). All are cut
tight (`trim`), so the game knows their size. The geometry both the screen and the engine use is in
`snowmanKit.ts`.

## New screens (React, like `Compost.tsx` and `Melken.tsx`)

- `StakeRead.tsx`: the stake up close, counting the stripes.
- `IceCore.tsx`: turning the drill, then looking at the bubbles.
- `Albedo.tsx`: the blanket test, two heaps of ice cubes under a black and a white blanket (predict, then test). Rebuilt on 2 December 2026: the first version with flat cloth circles was unclear to the user.
- `LakeIce.tsx`: measuring the lake ice in four numbered steps: drill, measure (the hook clicks out under the ice by itself), read, is it safe? Redrawn as one SVG picture after the user found the first version unclear.
- `Logbook.tsx`: Noor's logbook, fill in the blanks (job 10).
- `Radio.tsx`: the radio post, tune the dial to each island and send the report (job 10).
- `Race.tsx` (+ `raceLogic.ts`, `raceMap.ts`, `race.css`): the skating race, built in its own session.
- `Glass.tsx`: the ice-cube test, then the map round.
- `Board.tsx`: the station board that fills with your measurements (jobs 3 and 9).
- `Match.tsx`: cause and effect, drawing lines (job 5).
- `IceCave.tsx`: label the picture of the ice cave's wall (job 6).
- `ThenNow.tsx`: spot the difference, the bay long ago and now (job 6).
- `BuildSnowman.tsx` (+ `snowmanKit.ts`): build your own snowman (see above).
- `sciDrag.ts`: the drag-or-tap helper and the timer these screens share.

### Kinds of learning games

The user asked (2 December 2026) for real learning games in the spirit of the puzzel.org generators, and
for *new* kinds rather than the house games (word search, quiz, true/false, crossword, word mix, groups,
order, memory). Used on IJseiland so far: counting (`StakeRead`), a sorting puzzle (`Board`), predict
then test (`Albedo`, `Glass`), matching lines (`Match`), label the picture (`IceCave`), spot the difference
(`ThenNow`), measure and read a scale (`LakeIce`), fill in the blanks (`Logbook`). Not used yet: a
timeline (the ice core's layers by age), hangman-style guess the word, a connect wall, a maze (the
meltwater's way to the sea), a jigsaw of the before-and-after photo.

## Art (Gemini, `scripts/art/manifest.mjs`)

**Already there and reusable:** `station`, `labtent`, `generator`, `meetpaal`, `ijsschots`, `wind`,
`paneel`, `doek`, `zeehond`, `polarbear` (+ moods), `poolvos`, `vrachtschip`.

**To make:** sled (with a separate runner and body, like the tractor), a sled dog in a few poses
and with a harness, a small wind turbine for snow, a snowy solar panel, an ice drill, an ice core,
a freezer, a glacier and glacier tongue, a soot patch, a broom, a glass of water (empty and
with ice), a white cloth, young animals (seal pup, bear cub, fox cub), a fox den, a snow den, a
kennel, the station board, and a shore-power plug and cable.

Following the existing rules: illustrations, no emoji; everything you place can be dragged.

## Saves

As with Boereneiland: a save without `st.ice` gets the new jobs fresh (`freshJob`), so old
progress on the current five jobs doesn't break anything. The animals you already met stay met.

## Texts

Everything new in `nl-isles.ts` and `en-isles.ts` at the same time, and `check-texts.ts` must
pass. Rewrite Noor's and Olaf's lines: no penguins, sea rise only for land ice, and lines that
match the jobs (Olaf about the dogs and the sled, Noor about measuring and the station).

## Build order (playable after every step, checked in the browser)

1. *Done.* **Map and engine shell.** New `ijs.ts` geography at 2800×2250, an `IceEngine` that does nothing
   yet, the save migration, and the sea ice system with the bear and seals. `check-isles.ts`
   understands `kind: 'ice'`.
2. **Sled and power.** *Done.* Jobs 1 and 2, the diesel's smoke and the camp's power meter. The old
   lever job is gone; saves from before start the jobs afresh (save version 2).
3. **Measuring.** *Done.* Jobs 3 (`meten`) and 4 (`boorkern`), `StakeRead`, `IceCore`, `Board` (a puzzle:
   each stake melted 1 to 5 stripes; match the notes to how much went down). The station's old craft job
   is now a prop with its true-or-false room. Saves from before keep the sled and the power (save version 3).
   Not done: the freezer is not tied to the camp's power yet.
4. **Light and dark, and the glass, with three new places.** *Done.* (decided 2 December 2026: the island needed
   more places to go and more to do).
   - **De haven** (the harbour, south-east coast): a container ship at a shore-power post. Its funnel smoke
     leaves soot on the snow.
   - **De proefhut** (the experiment hut, by the camp): the lab benches for both tests.
   - **De ijsgrot** (the ice cave in the glacier tongue): walk in and tap to discover year layers, a stone
     the ice carried, old air bubbles, why thick ice is blue, and meltwater that drips and runs more the
     warmer the island is. Finding everything is worth a climate point.
   - Job 5 `white`: the cloth test in the hut (predict, then watch: black soaks up the lamp's light, white
     sends it back), the ship onto shore power (carry the cable), then sweep the soot off four patches.
     It carries what the old blanket job taught (white sends sunlight back).
   - Job 6 `glass`: the ice-cube test in the hut (one cube floating, one on a stone; mark the water line,
     predict, watch), then a second round on a little map: which ice raises the sea, the glacier or the
     floes?
   - *Done.* Built with new kinds of learning game: cause-and-effect lines at the shore-power post (before
     the cable), labelling the ice cave's wall (the meltwater stream counts for `glass`), and a then-and-now
     spot-the-difference on a photo board by the station (counts for `glass` too). The cave and the photo
     board open once the glass job is reached. Save version 5 moves the young animals' progress, which
     sat where `white` is now.
5. **Animals.** *Closed (decided 2 December 2026).* Job 7 was dropped and job 8 (`floes`) was already built;
   nothing more is planned here.
6. **The skating race.** *Done.* `raceLogic.ts`, `raceMap.ts` and `Race.tsx` (built in a session of its own),
   wired into `IceEngine`: the start post by the lake opens `LakeIce` first; once measured, the lake is drawn as
   a rink with flags and the post opens the race. Save version 6 adds `lakeOk`, `won` and `best`. At first a
   job (`schaatsen`); save version 8 took it off the checklist, and save version 9 put it back (3 December 2026),
   before the report. The lake stays open at all times, also before and after the job.
7. **Ending.** *Done.* Job 10 `rapport`: the logbook at the board, carried to the new radio post (`radio` spot,
   art `radiopost` and `logboek`), and the report sent to the three other islands. Finishing it finishes the
   island (the usual finish card). Save version 7 replaced the `lab` job with it; version 8 dropped the skating
   job and version 9 brought it back, so the report is the ninth job again.
8. **Polish.** All texts in nl and en, balance the counts (there is no cap on play time: longer is welcome, decided 2 December 2026), screen sizes from phone to desktop, and a full play-through in the browser. Done for now (2 December 2026). Every screen was checked on a phone held upright (375×812) and on its side (812×375), on a tablet (768×1024) and on desktop. The fixes:
   - The ice-cave labels at the edge grow inwards.
   - Then/now leaves room for the button.
   - The power names scale with each machine.
   - The measuring board is bigger on an upright tablet.
   - On a phone on its side: the radio's speaker and dial sit side by side, the done button moves into the header, and the cave, blanket test, ice core, power and match screens size by height.
   
   The dev bot (`window.__bot.play(n)`) now solves the science screens itself and plays IJseiland from the first job to the end (all 8 jobs, island at 100%).

## Decided

- **Dog sled**, not a snowmobile.
- **A research camp** with Noor and Olaf is the heart of the island, not a village. The scientific
  activities (measuring, ice cores, the light/dark and glass tests, the board) all start from there,
  so the camp gets room for more lab spots later.
- **No blanket job.** Its lesson (white sends sunlight back) goes into step 4's light-and-dark job.

## Still to decide


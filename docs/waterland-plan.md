# Waterland: plan for a new island about living with water and heat

Working name **Waterland**, id `water`. Written 2 December 2026. Built the same day: see the build order at the end.

## Why

Every island so far is about *stopping* the warming: clean power, less traffic, other food, less
waste. None is about what the warming already does, or about getting ready for it. In the English
texts the words flood, dike and drought do not appear at all. IJseiland explains that the sea rises,
but the child never sees what that means for people, and never does anything about it.

That is the biggest hole in the game. It also fits a game that starts in Dutch: dikes, polders and
"room for the river" are things Dutch children see around them.

The island also fills two smaller holes: the difference between weather and climate, and saving water.

## What a 6–10-year-old should take away

As on IJseiland, all of it is something they **see happen**, never only read:

1. **We do two things.** We make the earth warm up less (the other islands), and we get ready for
   what is already changing (this island). Both are needed.
2. **Warm air holds more water.** So the rain comes in fewer, heavier showers, with longer dry spells
   in between. Too much water and too little water are the same story.
3. **Weather is today, climate is many years.** One hot day says nothing; many more hot days than
   grandpa counted does.
4. **Stone can't drink.** Rain runs off paving into the street, and paving gets hot. Soil and plants
   soak water up like a sponge and keep the air cool.
5. **Give water room.** A higher dike is not always the answer. A river that can spread out over a
   floodplain stays lower in town.
6. **Dunes and dikes need care.** Plants hold the sand, sheep keep the grass on a dike firm, and
   someone has to check for holes.
7. **Save water for dry days.** Catch rain in barrels and ponds, keep the marsh wet, and don't waste
   drinking water.
8. **In a heatwave: shade, water, and look after each other.**
9. **Getting ready has limits.** A dike can't grow forever. That is why the other islands matter.

### How this island heals (different from the others)

On the other islands a healthy island gets better weather. Here that would teach the wrong thing:
getting ready does not stop the storm. So on Waterland **the storms and hot days keep coming, but
they stop doing harm**. Island health means how well the island copes. The same downpour that
floods the square at the start runs into the gardens and the wadi at the end.

## The map (2800 × 2250, like Stad, Boer and IJs)

```
     sea ── beach ── dunes (marram grass, sand fences)          tide gate
                                                               (where river meets sea)
     weather station        the polder: low fields, ditches,
     (Sami)                 weirs, the old pumping mill          marsh (peat, reeds)

     town on the river bend: paved square, school yard,
     three gardens, opa Koos's house                 dike watch house (Jet)
                                                     the sea/river dike, sheep
     ═══ river ═══ floodplain, side-channel site, the mound ═══════════
                         shop      pier
```

- The town lies lower than the river and the sea. A height pole on an islet in the canal below the square shows it: you can only get there by punt.
- Ditches run through the polder as a network, the way streets do on Stadseiland.
- River, ditches, puddles and the sea are drawn by the engine, because their levels change.

## The engine: `WaterEngine` (`src/world/waterland.ts`)

Set up like `FarmEngine` and `IceEngine`: `class WaterEngine extends IsleEngine`, a
`def.water: WaterDef` with the places, a `WaterSave` in `st.water`, and jobs of `kind: 'water'`
with a `WaterTask`.

### Systems that run by themselves

1. **Water levels.** The river, the sea and the ditches each have a level, driven by the existing
   weather: rain and storm raise the river and fill the ditches, storm raises the sea, heat lowers
   the ditches. Each low place has a limit. Above it, water spreads over the ground as a growing
   puddle (drawn on the canvas, and you wade slowly through it). Every job raises a limit or takes
   water away, so the child sees the same shower do less each time.
2. **Test weather.** A job can call up a shower, a high river or a hot spell when it is finished
   ("Here comes the rain. Let's see!"), so the child does not have to wait for the weather to turn.
3. **Heat.** Every surface has a temperature: paving and dark roofs hot, grass and shade cool, water
   coolest. The **heat goggles** (a tool from the weather station) show it in colours. On hot days
   people and animals walk to the nearest shade, so planted trees visibly get used.
4. **Stored water.** Barrels, the pond, the wadi and the marsh fill when it rains and empty in dry
   spells. Gardens and fields dry out and crack when nothing is stored, and you water them from
   what you saved.
5. **The punter.** A flat boat you push along the waterways with a pole. It keeps to the middle of
   its waterway and has its own `move` (see step 2 of the build order); `riding`, `speed` and
   `drawRider` are the usual hooks. No fuel.

## The jobs, in order (`WaterTask`)

| # | Task | What the child does | Count | What they learn |
|---|---|---|---|---|
| 1 | `punter` | Meet Jet at the dike watch house. Put on the life jacket, take the pole, punt along the ditch to the islet below the square. At the **height pole** on it measure yourself against the marks: where is the sea at high tide? Above your head | 3 (jacket, punt, pole) | This land lies lower than the sea; the dike is why it is dry |
| 2 | `weer` | At Sami's weather station: empty and read the rain gauge, read the thermometer. Then open grandpa's weather diary: build two picture charts (hot days then and now, big showers then and now) by dragging suns and clouds onto the years | 4 (2 readings, 2 charts) | Weather and climate; fewer but heavier showers, more hot days |
| 3 | `spons` | Pour test in the school yard: a watering can over tiles, grass and a planted bed. Predict where the puddle stays, then watch. Then lift the tiles in the square and three gardens (crowbar, wheelbarrow to the tile container), plant the open soil (each new round of plants first fills the crate with the **flower sudoku**, its size set by the player's age), and dig the wadi. Each garden starts with the **garden planner** | 1 test + 4 places + wadi | Stone can't drink; soil is a sponge |
| 4 | `regen` | Catch the rain. At three houses the roof water runs into the drain: lay the gutters so it runs into a barrel and the overflow into the garden (**gutter run**). Roll sedum mats onto the bike shed roof. In the next dry spell, water the gardens from your barrels | 3 houses + roof + watering | Save rain for dry days |
| 5 | `dijk` | Walk the dike with Jet's checklist and find five weak spots: a mole hill, a crack, a wet patch, a bare patch, a hole. Fill each with clay. Bring the sheep onto the dike. Then raise the low stretch: **build the dike** in cross-section and test it with a wave | 5 spots + sheep + 1 build | A dike needs care, and must grow as the sea rises |
| 6 | `rivier` | At the water board's **sand table**: three river models (narrow between high dikes, with a floodplain, with a side channel). Predict which keeps the town driest, then pour. Outside: dig the side channel in eight stretches, lead the sheep in the floodplain to the mound, open the inlet. Then the high river comes | 1 table + 8 stretches + sheep + inlet | Room for water works better than only higher walls |
| 7 | `duin` | The dunes are trampled bare and blow away. Fan test: a bare sand heap and one with grass, which blows away? Plant marram grass over the whole bare slope, set sand fences, close the short cuts so one path is left. Then the **tide gate**: read the tide gauge and Sami's forecast and close the gate in time | 1 test + slope + fences + gate | Dunes are dikes made by plants; the sea reaches further than before |
| 8 | `hitte` | A hot day. Take the heat goggles to six places (square, under a tree, pond, dark roof, green roof, slide) and colour the **heat map** from what you measured. Plant five shade trees on the school route, hang the shade sail over the playground, put out water bowls for animals. Then help opa Koos through the day (**cool day**) | 6 places + map + 5 trees + sail + opa | Stone towns are hotter; shade, green and water cool; look after each other |
| 9 | `droogte` | A dry summer: low ditches, cracked fields, the marsh sinks. Set the **weirs** so every field keeps water. Plant reeds in the marsh and close its drain so it stays wet. At home: the **water tank** sums | weirs + marsh + sums | Hold water where it falls; wet marsh keeps water and carbon; use less |
| 10 | `springen` | Fierljeppen (the pole-jump game below) as a job: jump the trench, then the ditch, where you climb yourself. The game stays open at all times; courses won before the job comes up count at once | 2 courses | Ditches carry water away; the better the island copes, the narrower they are |
| 11 | `oefening` | The big storm drill. Sami's forecast: storm, high river and high tide together. Make the **storm plan** on the map: gate shut, weirs open, pump on (it runs on the mill and solar panels), sheep on the mound, sandbags at the lowest doors, the bell for the neighbours. Then the storm plays out and every measure does its work | plan + storm | Everything you built works together. And: a dike can't grow forever |

Ten jobs, like Boereneiland.

## Kinds of learning games

All new kinds, not the house games, and mostly not the IJseiland kinds either:

- **Read a scale against yourself** (`HeightPole`): count the marks from your head to the sea.
- **Read instruments, build a picture chart** (`WeatherBook`): millimetres and degrees, then one
  picture per day.
- **Predict, then test** three times with different material: pouring (`Sponge`), blowing
  (`WindSand`), a flood wave (`SandTable`).
- **Garden planner** (`GardenPlan`): a grid of tiles. Keep a path to the door and the shed, swap the
  rest for plants until the rain meter is full. A puzzle with a rule to keep.
- **Gutter run** (`GutterRun`): place sloping gutter pieces so the water runs to the barrel. Water
  only flows downhill.
- **Colour a map from a key** (`HeatMap`): match what you measured to the colours of the legend.
- **A day on the clock** (`CoolDay`): put the right action at the right time of day (curtains shut
  at noon, windows open at night, a drink every hour).
- **Build and test** (`DikeBuild`): sand core, clay coat, grass on top; a wide foot. Too steep or in
  the wrong order and the test wave washes it away.
- **Read two things and decide** (`TideGate`): the gauge and the forecast together.
- **Level puzzle** (`Weirs`): three connected ditches; set the weir heights so no field is dry and
  none floods.
- **Sums in litres** (`WaterBudget`): a day's tank; a shower costs so many litres a minute. Choose
  what fits. Grows with the child like the market sums.
- **Plan on a height map** (`StormPlan`): six sandbags, and the colours show which doors lie lowest.

## The pole-jump game (open at all times, and job 10 `springen`)

Jumping ditches with a long pole, a real sport in Friesland (*fierljeppen*). A post by the widest
ditch opens it.

- Run up by tapping **Ren** (faster taps, faster run, a higher jump onto the pole), plant the pole
  with the separate **Stok** button on the take-off board, climb while it swings over (the Ren button
  becomes **Klim**), and let go on the far bank. Stok before the board: the pole sticks in the grass
  and you run into the ditch. The easiest ditch climbs by itself for the youngest.
- Wider ditches and more of them in a row as you win. Miss and you land in the water with a splash
  and try again.
- **Tied to the island:** on a sick island the banks are mud and the ditches run high and wide; on a
  healthy one the banks are firm. The better the island copes, the easier the jump.
- A first clear of each ditch earns 2 climate points, a longer best jump 1.

## People and animals

- **Jet**, the dike watcher: the dike, the river, the storm plan.
- **Sami**, at the weather station: measuring, forecasts, the heat goggles.
- **Opa Koos**: the weather diary, and the neighbour you look after in the heat.
- Animals that come back: stork (floodplain), otter (side channel), godwit (wet meadow), spoonbill
  (marsh), dragonfly (wadi), sheep (dike). They arrive where the child made the place for them.
  Added later: grey heron (polder ditch), lapwing (polder field), coot (islet pond), kingfisher
  (canal willow), beaver (marsh willows), avocet (floodplain), at 20/40/58/72/78/92 % island health.
- Oma's stall sells plants of wet land: reed, yellow iris, marsh marigold, snake's head fritillary,
  pollard willow. All drawn rooted in the ground.

## Art (Gemini, `scripts/art/manifest.mjs`)

**Reusable:** `schaap`, `tree`, `house`, `school`, `paneel`, `wind`, the weather icons, `thermometer`.

**To make:** punter and pole, life jacket, height pole, rain gauge, weather hut, heat goggles, paving
tiles and a tile container, crowbar, wheelbarrow, rain barrel, gutter pieces, sedum mat, wadi, dike watch
house, clay heap, the dike in cross-section, sand table, digger's spade, the mound, inlet gate, tide
gate, tide gauge, marram grass, sand fence, shade sail, water bowl, weir, pumping mill, sandbag, bell,
the vault pole, the five animals, the three people, the five shop plants, a map picture `map-water`,
and sick and healthy versions of the square and the gardens.

## Where it comes in the row

Suggested: **after IJseiland, before Koraalzee**. IJseiland ends with "ice on land raises the sea";
Waterland answers "and then what?".

What changes: the islands are found by their place in the row (`ISLES[at - 1]`, a seed's `isle`
number, `SHOPS`), so the Koraalzee moves from place 4 to 5 and its seeds and shop get new numbers.
No children play the game yet, so no save migration is needed; only a test save that stands on the
Koraalzee has to be moved or started again. The IJseiland radio (`RADIO_ISLES`) gets a fourth island
to call, with Jet answering.

## Texts and saves

Everything in `nl-isles.ts` and `en-isles.ts` at the same time; `check-texts.ts` and `check-isles.ts`
must pass (the latter learns `kind: 'water'`). A new island needs no migration of its own.

## Build order (playable after every step, checked in the browser)

1. **Map and engine shell.** Geography, `WaterEngine`, the water levels with puddles that grow and
   shrink, test weather, the island in the row and on the sea map.
   **Done (2026-12-02).** What is there: the island (`isles/water.ts`) with river, bridge, dike,
   ditches with planks, polder fields, dunes, marsh, village, Jet, Sami and opa Koos, five animals;
   `waterland.ts` and `waterGeo.ts`; river, ditch, sea, rain and dryness levels that follow the
   weather; seven low places that fill and drain (and shrink as their job gets done); wading with a
   one-time hint per kind of water; the gauge by the bridge; texts in Dutch and English; twelve
   pictures; Waterland as island 4 of 5 on the sea map and on the IJseiland radio; `check-isles`
   knows rivers and ditches. Test weather is the row of weather buttons in the debug screen.
   **Not yet (at that step; all of it came in the steps below):** the ten jobs are listed, with
   their texts, but none can be done (only jumped to in the debug screen); no shop plants of its
   own; no sheep; the square has no tiles to lift yet.
2. **Punter and weather.** Jobs 1 and 2, the height pole, the weather station.
   **Done (2026-12-02).** What is there:
   - **Job 1.** The life jacket from the rack at the dike watch house is real clothing: an `over`
     layer of the doll (`kid.mjs` OVERS, `look.over`), worn everywhere on Waterland and nowhere else.
     The ride to the square, and the height pole screen (`HeightPole.tsx`): two generated pictures
     of the same street (dry, and with the dike gone), you count the stripes by tapping the pole,
     then see the sea line above your head and the street flooded.
   - **Job 2.** The rain gauge and the thermometer (`Meter.tsx`, in a painted weather meadow) and
     opa Koos's weather diary (`WeatherBook.tsx`, a painted open book): two picture charts, drag or
     tap each drawing to its row, then say which summer had more.
   - **Waterways.** The punt goes on a network (`WaterDef.canal.ditches`): the dike canal from the
     mill to the dike watch house, the Poldervaart north to the weather station and the Moerasvaart
     north to the marsh, each ending in a pool with a landing stage (`pools`, `stages`). Steering
     across the canal near a side branch turns into it; a tap anywhere sails round the corners to
     the nearest water, steps out and walks on. On a north-south waterway the punt is drawn from
     above (`punter-op`).
   - **Drawbridges.** Every crossing over a waterway of the punt lifts with the lever beside it
     (pulled from the punt) and comes down by itself. A closed bridge stops the punt and the
     button then offers the lever. Four so far: three over the dike canal, one over the Poldervaart.
   - **From the boat.** Branches drift into the waterways (`drift`, eight places). From the punt you
     fish them out; while they lie there the puddles drain at half speed, and all eight out gives
     two climate points. Every storm blows them back in. Open at all times, not a job step.
   **Not yet:** signposts at the corners; the dev bot does not steer the punt (it is set down where
   the ride ends); nothing to carry by boat (sandbags
   for the dike job would fit); only one thing to do from the boat.
3. **The sponge town.** Jobs 3 and 4, stored water, the garden planner and the gutter run.
   **Done (2026-12-02).** How it is built: every job from here on is a feature of its own beside
   `waterland.ts` (`src/world/water/<job>.ts`, with its map data, texts, screens, styles and
   pictures beside it; the engine has it as `engine.<job>`, see `water/feature.ts` for its hooks;
   `water/Screens.tsx` shows the screens). Since 2026-12-04; before that each job was a class
   extending the one before. What is there:
   - **Job 3 (spons).** Lift the tiles with the crowbar, wheel them to the tile container, put plants in
     the open soil, dig the wadi with the spade; a test shower shows the puddles staying away. Screens:
     the pour test (three glass trays: tiles, grass, plants) and the garden planner (drag plants
     onto tiles, keep a way to the door and the shed).
   - **Job 4 (regen).** A gutter to the rain barrel at three houses, sedum mats on the roof of the
     bike shed, the rain fills the barrels, then you water the dry gardens from them. Screen: the
     gutter run (drag gutters on the wall so the water reaches the barrel and the overflow reaches
     the garden).
4. **Dike and river.** Jobs 5 and 6, the sheep, the sand table, the side channel.
   **Done (2026-12-02).**
   - **Job 5 (dijk).** Jet's list, find the five weak spots and close them with clay, bring the
     sheep to the dike, build the low part higher. Screen: build the dike in layers (sand, clay,
     grass, narrower or wider) and test it with a wave.
   - **Job 6 (rivier).** Dig the side channel by hand in eight stretches, take the sheep to the
     mound, open the inlet. Screen: the sand table (three rivers, put your flag by the one that
     keeps the village driest, then watch).
5. **Coast.** Job 7, the dunes and the tide gate.
   **Done (2026-12-02).** Plant marram grass on the bare dunes, set up sand fences, close the short
   cuts with a sign, read the gauge and the forecast at the sea gate, look at the gauge in the
   storm. Screens: the wind test (a fan on two heaps of sand) and the sea gate (Sami's forecast,
   the red line, open or shut).
6. **Heat and drought.** Jobs 8 and 9, the heat system and the goggles, the weirs.
   **Done (2026-12-02).**
   - **Job 8 (hitte).** Sami's heat goggles colour the island by how hot each surface is (worked
     out from what lies there: stone, roofs, grass, shade, water). Measure six places, plant shade
     trees, hang the shade sail, put out drinking bowls. Screens: the heat map (drag the colour of
     the key to each place) and opa Koos's hot day (drag each picture to the right time, then the
     glasses of water).
   - **Job 9 (droogte).** Set the weirs in the polder's ditches, plant reeds in the marsh, close
     the marsh's drain, do the sums at Sami's water tank. Screens: the weirs (drag each weir up
     until the roots stand in water) and the water tank (sums with litres, day by day).
7. **The storm drill.** Job 10 and the finish.
   **Done (2026-12-02).** Screen: the storm plan (the island from above in height colours; gate,
   weirs, pump, bell, six sandbags to drag to the three lowest doors, the sheep to the mound), with
   a test that shows what floods and names one fault at a time. Then ring the bell, the storm
   comes, look at three places, back to Jet. It uses what the earlier jobs built.
8. **The pole-jump game**, in its own module like the skating race.
   **Done (2026-12-02).** `water/JumpGame.tsx` and `jumpLogic.ts`: five courses from the trench to
   the wide canal, run, plant, climb, let go; the ditches are narrower and the banks firmer as the
   island gets healthier; a golden clog for a dry round. Open at all times from the rack on the
   north polder ditch, not a job step.
9. **Polish.** Texts in both languages, screen sizes from phone to desktop, the dev bot playing the
   island from first job to last.
   **Done (2026-12-02).** Checked: `tsc`, `check-isles` and `check-texts` (nothing about Waterland);
   the dev bot plays the island from job 1 to the finish (219 presses, health 100, no hints, no
   getting stuck); all thirteen screens looked at on desktop, phone upright and phone on its side,
   in Dutch and English; the storm plan and the hot day played by hand with the mouse; the pole
   jump played at real speed (misses, the help cue, clean jumps, the widest course). Five shop
   plants of Waterland in Oma's shop: reed, yellow iris, marsh marigold, fritillary, pollard willow.
   The tools of a finished job are put away by themselves, the heat goggles go back to Sami.
   **Not checked:** real touch on a device; the sounds by ear; a tablet size; a whole run walked
   by hand (the walking was the dev bot's).
   **Open points, seen but left:**
   - The tide gate is one rising door on the learning screen and two swinging doors in the world.
   - The world's gauge has no numbers; the screen's has.
   - The side channel beats the plain wide river by only one stripe on the sand table.
   - The square stays 47 degrees after the trees are planted (the stone is still stone; the shade
     beside it is cool).
   - The raised dike is a plain lighter hump in the world.
   - The watering can goes back to the barrel by itself; flowers stay fresh in cracked earth.
   - The square is crowded: height pole, beds, diary table, heat map board, bridge lever.
   - The pole-jump rack stands on the north polder ditch, not on the widest ditch.

## Still to decide

- **The name.** Waterland, Dijkeiland or Polderland.
- **Place in the row.** After IJseiland (suggested; it costs nothing while nobody plays yet) or at
  the end, where the story link with IJseiland is weaker.
- **How scary the flood is.** Suggested: water in the street up to the ankles, never a house under
  water and nobody in danger. The storm drill is exciting, not frightening.
- **The digger.** The side channel is dug by hand in eight stretches. A small electric digger to
  drive would be more fun, and one more vehicle to build.

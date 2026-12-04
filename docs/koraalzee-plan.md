# Koraalzee: plan to rebuild it around the sea itself

Written 2 December 2026. Revised 4 December 2026 with what Boereneiland, IJseiland and Waterland
taught (see the next section); the user approved the revision and building started the same day. The user's direction: the island should cover
everything to do with **pollution of the sea** and with **what climate change does to the sea**.

## What changed on 4 December 2026

The first version of this plan came before most of the lessons of the last three islands.

- **Played early.** Waterland was built in nine steps in one day, and most of the user's useful
  feedback came only once they played it. Here the build **stops after steps 1 and 2** until the user
  has played them.
- **One layer per job from the start**, as Waterland ended up: `src/world/reef/<job>.ts` with its map
  data, texts, screens and styles beside it, stacked into `ReefEngine` by `reef/index.ts`. Not one big
  file like `farm.ts`.
- **The rules that came later:** mask, fins and the air tank are **clothing** on the doll (like the
  life jacket), not held tools; the sieve and probe are held things you put down; every intro is
  a `tip()` above the goal; pointing follows the picture; every action has a sound; counting and sums
  grow with the player's age (like the flower sudoku); every learning screen starts from a generated
  scene.
- **Nothing that repeats Waterland.** The wave tank is gone (Waterland has the sand table and the dike
  wave). Mangroves stay for what only they teach: young fish in the roots and carbon in the mud.
- **Fewer predict-then-test screens.** The sour-sea test moves into the `warm` job in Lani's lab; the
  separate `zuur` job is gone.
- **The canoe has its own work:** towing nets and mooring at buoys to dive. It does not fish things
  out of the water (that is Waterland's punt). Diving is a layer of its own: darker, slower, an air
  meter.
- **Diving at the coral is the heart of the island** (the user, 4 December 2026: "I would also like
  something with diving, in relation to the koraal"). Under a dive buoy you go down into the **dive
  view**: the reef from the side, under water, where you swim with the finger among the coral heads,
  with an air meter and bubbles. The first dive comes in job 1; the nets (job 2), the nursery (job 7),
  the seagrass (job 8) and the final count (job 11) all happen in the same dive view, so the reef the
  child sees there changes with everything they do.
- **Jellyfish or bag?** is a job from the start (the first stretch), and open at all times.
- **No day and night.** The turtle job darkens its own beach while it runs.
- **The ending of the whole game.** The Koraalzee is the last island: the final count, then the
  islanders of every island meet on the beach.
- **Art as building blocks:** pale, white and overgrown coral derived from `koraal` in the pipeline;
  fish, nursery pieces and hatchlings from a few sheets.

## Why

The Koraalzee is now where IJseiland was before its rebuild: the small default map, no system of its
own, and five loose jobs (cut nets, sort beach litter, a route puzzle, an order puzzle, a lever).

It is also almost only about plastic. Plastic is pollution, not climate change, and children mix the
two up easily. The one climate fact, that warm water turns coral white, is only said by Lani and in
the quiz. The child never sees it happen and no job is about it.

Things to put right in the texts:

- The intro says everything is grey and murky because of the plastic and the coral together. Keep
  the two causes apart: **dirt** (plastic, dirty water) and **warmth** (white coral).
- The pipe job ends with "Clean water matters most for the reef". The biggest danger to reefs is the
  warm sea. Clean water helps a reef cope; say that.
- "A bottle stays in the sea for 450 years" (and 600 for a net) are rough guesses, and the plastic
  does not go away then either: it breaks into crumbs. Say "hundreds of years, and then it is still
  there, in tiny pieces".
- The finish calls the child a climate hero for cleaning up plastic. After the rebuild that is earned.

## What a 6–10-year-old should take away

### Pollution

1. **Most plastic in the sea comes from land**, down drains and rivers. Stopping it there beats
   picking it up on the beach for ever.
2. **Plastic never goes away, it only gets smaller.** The crumbs end up in animals, and travel up
   from small fish to big ones.
3. **Lost fishing nets keep on catching.**
4. **What goes down the drain ends up in the sea.** Dirty water feeds green algae that smother the
   coral. Sand and plants can clean water.

### The sea and the climate

5. **The sea soaks up most of the extra warmth.** Coral is an animal with tiny plants living inside
   it, which give it colour and food. When the water is too warm for too long, it throws them out and
   turns white. White coral is hungry, not dead yet: it recovers if the sea cools in time.
6. **The sea also swallows part of the CO2 from the air.** That makes the water a little sourer, and
   animals that build a shell have a harder time.
7. **The sea rises** (IJseiland's ice). The beach gets narrower and turtle nests end up under water.
8. **Warm sand changes the turtles.** The warmth of the nest decides whether a boy or a girl hatches;
   hot sand gives almost only girls.
9. **Mangroves and seagrass help three times over:** they break the waves, they are the nursery for
   young fish, and they store a lot of carbon in their mud.
10. **The real fix for the warm sea is less warming.** A clean reef copes better and people can help
    it grow back, but nobody can cool the sea by hand.

### How the island stays honest

The child cannot cool the sea on this island, so the game should not pretend. Suggested: **the
buoy's temperature follows the health of the other islands** (Kanjereiland, Stad, Boer, IJs), with a
floor so the island can always be finished. Lani says so: "The sea is cooler than last year. That is
what you did on the other islands." On the Koraalzee itself the child takes away everything else
that makes the reef ill, and helps it grow back.

## The map (2800 × 2250, like the other big islands)

```
          open sea: the drifting plastic, the reef edge (deep dive)

   mangrove creek          the lagoon and reef (a third of the map,           seagrass
   (river mouth,            you swim in it): buoys, coral gardens,            meadow
    the boom)               the nursery tables in the shallows

   village: drain,         dive school · Lani's reef lab · boathouse (Kai)    rocky point,
   reed filter, street                                                         tide pools
   lamps
   harbour: net depot,     turtle beach (nests, the tide line)       shop
   the scales                              pier
```

- The lagoon and the sea are drawn by the engine: the water's colour (murky green to clear blue),
  the coral below the surface, drifting plastic, the tide line on the beach.
- The dive school and the beach hut keep their house-game rooms, as the station did on IJseiland.

## The engine: `ReefEngine` (`src/world/reef.ts`)

Like `FarmEngine` and `IceEngine`: `class ReefEngine extends IsleEngine`, `def.reef: ReefDef`, a
`ReefSave` in `st.reef`, jobs of `kind: 'reef'` with a `ReefTask`.

### Systems that run by themselves

1. **Swimming and diving.** Walk off the beach and you swim: slower, with a snorkel, the coral
   visible below you. Deep spots need the tank from the dive school and have an air meter; come up in
   time. This is the island's own way of moving, as the tractor and the sled are elsewhere.
2. **The canoe.** An outrigger canoe you paddle, on the same hooks as the sled (`riding`, `speed`,
   `inertia`, `drawRider`). You tie it to a mooring buoy; an anchor would break coral.
3. **Warm water and coral.** Every coral head has a state: coloured, pale, white, overgrown. The
   buoy temperature rises in `heat` weather and falls again. Coral pales when the water stays above
   its line and gets its colour back when it cools, so the child watches a reef turn white and
   recover. How far it recovers depends on how clean the water is.
4. **Drifting plastic.** Plastic comes in from the creek, the drain and the open sea and washes up
   on every tide. It keeps coming until the child closes the sources, and less comes each time one
   is closed. Animals nibble at it and get stuck.
5. **Clear or murky.** Dirty water from the pipe turns the lagoon green and grows algae on the
   coral. With the filter in place it clears step by step.
6. **Tide and beach.** The tide comes in and goes out every few minutes, on its own clock. On a sick
   island it comes higher and reaches the lowest nests.

## The jobs, in order (`ReefTask`)

| # | Task | What the child does | Count | What they learn | Replaces |
|---|---|---|---|---|---|
| 1 | `snorkel` | Kai at the boathouse: drag mask, snorkel and fins onto yourself, paddle the canoe to the first buoy. Swim the snorkel trail of five buoys; at each, a creature card. Make the **first count** on Lani's slate: how many of each animal do you see? Few | gear + 5 buoys + count | Coral is an animal; what lives on a reef | new |
| 2 | `netten` | Cut five animals free, three on the beach and two under water. Then tow the lost nets to the harbour with the canoe and weigh them on the scales | 5 animals + 3 nets | Lost nets keep on catching | `bevrijd`, extended |
| 3 | `bron` | Clean the beach into the bins. On the next tide it is dirty again. **Follow the bottle back**: from the beach up the creek to the drain and the overflowing bin in the village. Then stop it there: string the floating boom across the creek mouth (carry and place the floats), fit a grate on the drain, put a lid on the bin | beach + trail + 3 fixes | Most sea plastic comes from land; stop it at the source | `plastic`, extended |
| 4 | `kruimels` | In the reef lab: sieve a scoop of beach sand, then sort what is left under the magnifier: sand grain, shell, tiny sea creature or plastic crumb. Build the **food chain** from plankton to the pelican and watch the crumbs travel up. End with the **time line**: how long each thing stays | sieve + chain + time line | Plastic only gets smaller, and ends up inside animals | `zeeschool` |
| 5 | `water` | Filter test: pour murky water through gravel, through sand, through reeds and through nothing. Predict which jar is clearest. Then build the reed filter in the village (dig, gravel, sand, plant the reeds) and lead the pipe through it. The lagoon clears | test + 4 steps + pipe | What goes down the drain reaches the sea; sand and plants clean water | `pijp` (the lever) |
| 6 | `warm` | Read the thermometer at five buoys and put the numbers on Lani's chart: which are above the coral's line? Then **the coral up close**: turn the warmth up and watch the coral throw out its tiny plants and turn white; turn it down in time and they come back. Last, Lani's sour-sea test: pump air with extra CO2 through sea water with a colour drop, then **build the snail's shell** from chalk blocks in clean and in sour water | 5 buoys + chart + close-up + shell | Why warm water turns coral white, that white is not dead yet, and that the sea turns a little sour | new; takes in the old `zuur` plan |
| 7 | `kweek` | The coral nursery. Dive for broken pieces on the bottom, hang them on the nursery tables, and in the same visit watch the weeks go by: brush the algae off as they grow, then after the warm spell pick the ones that kept their colour into the crate. Carry those to the reef and fit each into a gap of its shape | 6 pieces, grown and planted | People can help a reef grow back, slowly, with coral that can take warmth | `duik` |
| 8 | `kust` | Plant mangrove seedlings along the whole creek bank at low tide, and seagrass shoots in the meadow by diving. Then find the young fish hiding in the roots, and dig a mud sample to see the old leaves stored in it | bank + meadow + fish + mud | Mangroves and seagrass shelter young fish and store carbon | new |
| 9 | `schildpad` | Turtle beach; the job darkens the beach while it runs. Mark the tide line; move the three nests below it higher up (dig, count the eggs in tens, carry, bury). Read each nest's warmth with the probe and put palm-leaf shade over the hot ones. Shield the street lamps. Then the eggs hatch and you walk the hatchlings to the sea | 3 nests + shades + lamps + hatch | The rising sea and warm sand; hatchlings follow the light | new |
| 10 | `kwal` | **Jellyfish or bag?** (below) as a job: swim the first stretch. The game stays open at all times; done before, it counts at once | 1 stretch | Turtles take bags for jellyfish | new |
| 11 | `telling` | The big dive: swim the line with Lani's slate and count again. The reef lab's board shows both counts as bars, side by side. Then the islanders of every island come to the beach: the ending of the game | count + board + meeting | Counting shows what changed, and it changed because of everything together | new, the ending |

Eleven jobs, one of them the open game. The five old jobs all return inside bigger ones.

## Kinds of learning games

New kinds, not the house games. Where a kind was used on IJseiland, the material is different.

- **Tally and bar chart** (`ReefCount`): tally marks under water, bars on the board, at the start
  and at the end.
- **Weighing and adding** (`NetScale`): kilos of net on the harbour scales.
- **Follow the trail back** (`BottleTrail`): a maze read from end to start, from beach to bin.
- **Look closely and sort** (`Sieve`): shake the sieve by dragging, then tell four kinds of crumb
  apart under the magnifier.
- **Build a food chain** (`FoodChain`): who eats whom, and the crumbs add up at every step.
- **Time line with a real scale** (`TimeLine`): weeks, years, a lifetime, many lifetimes. Replaces
  the order puzzle and corrects its numbers.
- **Predict, then test**: the filter jars (`Filter`) and the colour drop (`SourSea`).
- **Read a thermometer against a line** (`Buoy`) and a chart of days above it.
- **A dial with cause and effect** (`CoralClose`): the child holds the warmth and sees what it does.
- **Fit the shape** (`CoralFit`): each piece of coral into the gap it fits, a jigsaw on the reef.
- **Build against the clock** (`ShellBuild`): the same task twice, and the second time is harder for
  a reason the child has just measured.
- **An egg picture** (`NestCount`): like ironing beads, the eggs go into the bucket's board of holes to copy the picture on a card (turtle, fish, starfish); tap a hole or swipe over them.
- **Hide and seek in a picture** (`Roots`): the young fish between the mangrove roots.

## Jellyfish or bag? (open at all times, and job 10 `kwal`)

A game of your own as the turtle, opened from a post on the turtle beach.

- You swim through the open sea. Jellyfish drift past, and so do plastic bags, which look almost the
  same. Eat the jellyfish, leave the bags. It gets faster, and nets and bottle caps join in.
- A wrong bite costs a breath; three and the turtle has to go up and rest. Then try again.
- **Tied to the island:** how much plastic drifts in the game follows how many sources the child has
  closed. The cleaner the sea, the easier the swim.
- A first full swim on each stretch earns 2 climate points, a better score 1.
- The fact behind it: sea turtles really do take bags for jellyfish.

## People and animals

- **Kai** (boathouse and harbour): canoe, nets, the beach, the turtles.
- **Lani** (reef lab): the buoys, the tests, the nursery, the counts.
- Animals now: dolphin, clownfish, seahorse, pelican, and turtle, crab and starfish in the net job.
  Each gets a place that the child makes for it: the seahorse returns with the seagrass, the
  clownfish with the nursery coral, the turtle lays eggs once the beach is dark and clean.
- New for the creature cards and the count: parrotfish (it eats algae off the coral and makes sand),
  ray, octopus, hermit crab, young reef shark in the mangroves.

## Art (Gemini, `scripts/art/manifest.mjs`)

**Reusable:** `koraal`, `koraal-wit`, `koraalstekje`, `net`, `netbak`, `bottle`, `zak`, `rietje`,
`slipper`, `duikschool`, `strandhut`, `afvoerpijp`, `duiker`, `schildpad`, `krab`, `zeester`, the four
animals, `palm`, `thermometer`.

**To make:** outrigger canoe and paddle, mooring buoy, mask, snorkel and fins on the doll, a swimming
and a diving pose, thermometer buoy, Lani's slate, the reef lab, boathouse, harbour scales and net
depot, floating boom and floats, drain grate, bin with lid, sieve, magnifier view with the four
crumbs, plankton, small fish, big fish, the filter jars, reed bed in steps, pale and overgrown coral,
the coral up close with its tiny plants, nursery table, coral brush, test jars and shells, chalk
blocks and snail, mangrove seedling and grown mangrove (rooted in the mud), seagrass,
turtle nest, eggs, egg bucket, probe thermometer, palm-leaf shade, lamp shield, hatchling, the five
new animals, jellyfish, and the turtle seen from the side for the open game.

## Saves

No children play the game yet, so old progress on the five current jobs need not be kept. A save
without `st.reef` starts the new jobs fresh (`freshJob`), so a test save doesn't break.

## Texts

Everything in `nl-isles.ts` and `en-isles.ts` at the same time; `check-texts.ts` and
`check-isles.ts` must pass. Rewrite the intro, the finish and Kai's and Lani's lines along the two
threads (dirt and warmth), with the corrections at the top of this plan. The quiz and true-or-false
lines about the sea are right as they are.

## Build order (playable after every step, checked in the browser)

**Stop after step 2** until the user has played it. *On 4 December 2026 the user asked for the rest to be
built at once: steps 3 to 9 were built side by side, one part per job group (see
`src/world/reef/places.ts`), each in its own layer, screens and texts.*

1. **Map and engine shell.** The big map, `ReefEngine`, swimming, the canoe, the lagoon drawn by the
   engine. *Built 2026-12-04.*
2. **In the water.** Job 1 (`snorkel`) with the first count, and job 2 (`netten`). *Built 2026-12-04,
   waiting for the user to play it.*
3. **Plastic.** Jobs 3 and 4, the drifting-plastic system and its sources. *Built 2026-12-04.*
4. **Clean water.** Job 5, the clear-or-murky system. *Built 2026-12-04.*
5. **The warm sea.** Jobs 6 and 7, the coral states, the buoys, the nursery. *Built 2026-12-04.*
6. **Coast.** Job 8, mangroves and seagrass. *Built 2026-12-04.*
7. **Turtles.** Job 9, the tide line. *Built 2026-12-04.*
8. **Jellyfish or bag?** in its own module, and job 10. *Built 2026-12-04.*
9. **The ending.** Job 11 and the meeting of all islands. *Built 2026-12-04.*
10. **Polish.** Texts, screen sizes from phone to desktop, the dev bot playing the island through.

## Still to decide

- **The buoy follows the other islands.** Suggested above. It makes the link between islands real,
  but a child who races ahead meets a warmer sea. The floor keeps it finishable.
- **Fishing.** Catching too many fish is neither pollution nor climate, so it is left out. It could
  come in small, through the parrotfish (leave them, they keep the coral clean).
- **Oil and ship noise.** Both are sea pollution. Left out for now: eleven jobs is already a lot.


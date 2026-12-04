# Notes for Claude sessions and agents

## Testing in the browser

- Turn the game's sound off in every browser tab you open to test the game. Do it right after opening
  the page: press the in-game "Sound on" button (Dutch: "Geluid aan"), or set `sound: false` in
  localStorage `klimaatkanjers.progress.v1` and reload. The setting is per origin, so every new
  `<name>.localhost:5310` needs it again.

## Checks

- `npm run check`: typecheck, texts (`check:texts`), islands (`check:isles`) and unit tests (`npm test`,
  Vitest, `src/**/*.test.ts`). Quick; run it before every commit.
- `npm run test:play`: plays every island from a fresh save with the devbot (`src/world/devbot.ts`) in a
  headless Chrome, on its own Vite server, and fails when an island cannot be played to healthy (a job
  card that says "Deze klus komt binnenkort" counts as the end). `npm run test:play -- 4` for one island
  (0 is Kanjereiland, then the order of `ISLES`), `-- --show` to watch. `npm run check:full` runs both.
- `npx tsx scripts/check-phone.ts <out dir>` (`--portrait`, `--landscape`, `--all` for a picture at every stop):
  plays every island at phone size and lists text and buttons that overlap, run off screen or show a raw
  `{placeholder}` (`report.txt`). Slow (all islands, both ways round); run it after layout changes. The devbot
  awaits `window.__botLook` at every screen and line of talk, which is how it gets a look.
- **A new learning screen needs a line in the devbot**, or `test:play` gets stuck on it: add the place to
  `solve` in `solveScience`, or the screen id to `waterScreens` / `reefScreens`, calling the same
  engine function the screen's `onDone` calls. A new rule the player has to follow (like putting things
  down first) may need the robot taught too.

## Learning screens

- Every learning screen sits in the shell `.sci` with `.cp__head` (title) and `.cp__say` (the question);
  `src/question.css` makes that a card in the middle that pops in each time its text changes (key it on the text).
- **Mark what the question asks the child to use**: `data-use` on the thing (plus `data-use-art="<art id>"` when
  it is dragged), `data-to` on where it goes, both only while that step is at hand. `ScreenGuide.tsx` then puts
  a bobbing arrow above it and the see-through hand shows the move. Never mark the right answer of a choice.

## The save

- `src/world/save.ts` loads and keeps the save. In storage islands are kept by id (`at: 'water'`,
  deeds `water:jam`); while the game runs they are places in the row (0 is Kanjereiland), as before.
- Changing what is kept in a way an older save would get wrong (renaming or moving a field, changing
  what a value means): raise `SAVE_V` and add a step to `MIGRATIONS`, with a test in `save.test.ts`.
  Never change a step that is already out. Adding a new field with a default in `freshSave` needs none.
- A test save in the browser: `klimaatkanjers.world.v5#p1` = `{"v":3,"at":"water","started":true}`.

## The engine

- `src/world/engine.ts` (abstract `Engine`): what every island shares: the loop, walking and input, carrying,
  animals, the boat, sounds, the sum before a pick-up, and the frame's running order (`draw`). The island
  hooks (`offers`, `solids`, `target`, `job`, `drawFlat`, `drawThings`, ...) are abstract: each island
  implements them. Kanjereiland is `KanjerEngine` (`kanjer.ts`); every later island is an `IsleEngine`
  (`isle.ts`) or a subclass of it (farm, ice, waterland, reef).
- Plain rules without the engine, with tests beside them, go in `src/world/sim/` (way finding: `route.ts`;
  the pick-up sums: `sums.ts`; how animals move and roam: `animals.ts`). Painting that needs nothing but what it is given goes in `src/world/render/`.
  Pulling a rule out of the engine into `sim/` so it can be tested is the preferred way to change it.
- `npx tsx scripts/bench-route.ts` times the way finder on a maze.

## Screens, styles and loading

- The game starts with only what Kanjereiland and the HUD need; the rest loads when it is used (each its
  own chunk). An island's engine is made in `src/world/islands.ts` (`makeEngine`); its screens are one
  module per island (`FarmScreens`, `IceScreens`, `WaterlandScreens`, `ReefPanel`), opened by World for
  the panels listed in `ISLE_PANELS`. A new screen for one of those islands: a `case` in its module and its
  panel id in `ISLE_PANELS`, not a block in World.tsx. Shared screens (Book, House, Sum, ...) are
  `lazyNamed(...)` in World.tsx. Only the player's language is loaded (`initLocale` in `src/i18n`).
- Texts: only the player's language is in memory, so never fall back to the Dutch file (`?? NL...`): that loads
  all Dutch texts for everyone. An island's own texts come through `farmText(t)` / `iceText(t)` / `waterText(t)`
  (`src/world/isles/text.ts`); outside a component `getT()`. `npm run check:texts` makes sure every language has them.
- `src/games` holds only the house games (Memory, Lab, the quiz answers); the island screens are in `src/world`.
- `src/styles.css` holds what is on screen from the start (the shell, the HUD, the island) and the screen
  base every learning screen shares (`cp`, `sci`, which `question.css` builds on). A screen's own styles go
  in a CSS file imported by the component(s) that use those classes: `<Screen>.css` beside it, or
  `src/world/css/<block>.css` for classes several screens share (`kz`, `ws`, `pz`, ...). Put CSS imports at
  the top of the file, before the other imports, so shared styles come before a screen's own.
- Moving CSS around: `npx tsx scripts/compare-styles.ts <old dist> <new dist>` opens every island and
  screen in both builds (made with `NODE_ENV=development npx vite build --mode development --outDir ...`)
  and compares every element's computed style.

## Waterland's jobs

- Each job is a feature (`src/world/water/<job>.ts`, class `<Job>Feature implements WaterFeature`), not a
  subclass: `WaterBase` (`src/world/waterland.ts`) runs the island and the punt and asks every feature
  through the hooks in `water/feature.ts` (offers, act, job card, arrow, drawing, ...). A feature
  answers only for its own task and its own ops (`'dune.x'`) and returns `undefined`/`false` otherwise.
- A feature keeps its own state and save part, and reaches the game only through its kit `this.k`
  (`WaterKit` in `feature.ts`). Needs more of the engine? Add the name to `WaterKit` and make it public
  in engine.ts / isle.ts / waterland.ts. Another job's state: through that feature (`this.k.dune.gateShut()`).
- A new job: a feature file, `this.<job> = this.feature(new <Job>Feature(this))` in WaterBase's
  constructor (order matters for "first answer wins" hooks), its screens in `water/Screens.tsx`, and the
  devbot line (see Checks). Need a hook that isn't there? Add it to `WaterFeature` and call it in WaterBase.

## Parallel sessions

- Work in a session worktree (the desktop app's worktree option; they live in `.claude/worktrees`), not
  all in the one checkout: other sessions' half-written files break your build and your checks.
  A fresh worktree installs its packages on the first `npm run dev` or `npm run check`.
- Each worktree runs its own dev server: use a launch config with a free port (`web-sponge` … `web-reef`
  in `.claude/launch.json` are ports 5311–5320). Each port is its own origin, so its own saves, and
  needs the sound turned off again.
- Commit to your branch when a step works; small commits are what make a bad change easy to undo.

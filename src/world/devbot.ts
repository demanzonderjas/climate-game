/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Engine } from './engine';

// Only loaded while developing: a robot that plays an island by following the yellow
// arrow, to check that every job can be finished. In the browser console:
//
//   await __bot.play()        plays the island you are on until it is healthy
//   __bot.tick(60)            lets one second of game time pass
//   __bot.zones()             shows where a click or tap counts for each thing (again to hide)
//
// It reaches into the engine's insides on purpose; nothing in the game uses it.
//
// `window.__botLook`, when set, is awaited on every screen the robot opens and every line of talk, before it
// solves or skips it: scripts/check-phone.ts looks at the screen then. Without it the robot does not wait.

/**
 * Gives the screen a moment to catch up. Not a timer: browsers slow timers down in a tab
 * that is not in view, and the robot should not care whether anybody is watching.
 */
const wait = (turns: number) =>
  new Promise<void>((done) => {
    let left = Math.max(1, Math.round(turns / 10));
    const channel = new MessageChannel();
    channel.port1.onmessage = () => (--left <= 0 ? done() : channel.port2.postMessage(0));
    channel.port2.postMessage(0);
  });

/** `closePanel` closes the screen on top of the game, as its own close button would (World.tsx). */
export function installBot(engine: () => Engine | null, closePanel: () => void = () => {}) {
  const e = () => engine() as any;

  /** Lets game time pass without waiting for the screen. */
  const tick = (frames = 1) => {
    const g = e();
    for (let i = 0; i < frames; i++) {
      g.time += 0.016;
      g.update(0.016);
    }
    g.draw();
    g.emit();
  };

  const look = (what: string) => (window as any).__botLook?.(what) as Promise<void> | undefined;

  const skipTalk = async () => {
    const g = e();
    let said = 0;
    while (g.dialog && said < 40) {
      if ((window as any).__botLook) {
        g.emit();
        await look('talk');
      }
      g.advance();
      said += 1;
    }
    return said;
  };

  /** Stands the player next to (x, y), somewhere they can really stand. */
  const standBy = (x: number, y: number, want?: (near: any) => boolean, only = false): boolean => {
    const g = e();
    const spots: [number, number][] = [[0, 30], [0, 44], [34, 22], [-34, 22], [44, 0], [-44, 0], [0, -36], [30, -30], [-30, -30], [0, 60], [60, 20], [-60, 20], [0, 78], [0, 16]];
    // First a spot where the thing the arrow points at is what the button is for; only then one where
    // something else nearby is (the arrow may point at a place, with the thing to press beside it).
    for (const exact of only ? [true] : [true, false]) {
      for (const [dx, dy] of spots) {
        const px = x + dx;
        const py = y + dy;
        if (!g.walkable(px, py)) continue;
        if (g.solids().some((c: any) => Math.hypot(c.x - px, c.y - py) < c.r + 13)) continue;
        g.p.x = px;
        g.p.y = py;
        g.near = g.findNear();
        if (!g.near || (want && !want(g.near))) continue;
        if (!exact || Math.hypot(g.near.x - x, g.near.y - y) < 24) return true;
      }
    }
    if (only) return false;
    // Something you point at out of reach (a ship at sea): look further round it for where you can use it.
    for (let r = 80; r <= 300; r += 40) {
      for (let k = 0; k < 16; k++) {
        const px = x + Math.cos((k / 16) * Math.PI * 2) * r;
        const py = y + Math.sin((k / 16) * Math.PI * 2) * r * 0.7;
        if (!g.walkable(px, py)) continue;
        if (g.solids().some((c: any) => Math.hypot(c.x - px, c.y - py) < c.r + 13)) continue;
        g.p.x = px;
        g.p.y = py;
        g.near = g.findNear();
        if (g.near && g.near.kind === 'isle' && (!want || want(g.near))) return true;
      }
    }
    return false;
  };

  const press = (): { label: string | null; hint: string | null } => {
    const g = e();
    g.near = g.findNear();
    const label = g.near ? g.button(g.near).label : null;
    g.toast = null;
    g.action();
    const hint = g.toast && !g.toast.good ? g.toast.text : null;
    return { label, hint };
  };

  /** Waits until something is true on the screen (it gives up after a while). */
  const until = async (ready: () => unknown) => {
    for (let i = 0; i < 400 && !ready(); i++) await wait(50);
    return Boolean(ready());
  };

  /** A puzzle screen is open: solve it with the testing button and walk out. */
  const leaveRoom = async () => {
    const find = () => [...document.querySelectorAll('.ws button')].find((b) => b.textContent?.includes('Debug')) as HTMLButtonElement | undefined;
    if (!(await until(find))) return false;
    find()!.click();
    await until(() => document.querySelector('.ws__take'));
    (document.querySelector('.ws__take') as HTMLButtonElement | null)?.click();
    await until(() => !document.querySelector('.ws'));
    return true;
  };

  /**
   * IJseiland's science screens (the `.sci` panels): the engine's own handler is called as if the screen was
   * finished, then the screen is closed with its cross (which does nothing more once it is done).
   */
  let lastPlace: string | null = null;
  /** The second value of the last screen that opened: for a building, which one. */
  let lastWhich: string | null = null;
  /** Waterland's learning screens, by id: what the engine is told when one is finished. */
  const waterScreens: Record<string, (g: any) => void> = {
    'sponge.pour': (g) => g.sponge.pourDone(true),
    'sponge.plan': (g) => g.sponge.planDone(true),
    'sponge.flowers': (g) => g.sponge.flowersDone(true),
    'rain.gutter': (g) => g.rain.gutterDone(true),
    'dike.build': (g) => g.dike.buildDone(true),
    'river.table': (g) => g.river.tableDone(true),
    'dune.wind': (g) => g.dune.windDone(true),
    'dune.tide': (g) => g.dune.tideDone(true),
    'heat.map': (g) => g.heat.mapDone(true),
    'heat.day': (g) => g.heat.dayDone(true),
    'drought.weirs': (g) => g.drought.weirsDone(true),
    'drought.budget': (g) => g.drought.budgetDone(2),
    'drill.plan': (g) => g.drill.planDone(true),
    // Fierljeppen: the next course not won yet, every ditch cleared, dry.
    'jump.game': (g) => {
      const course = Math.max(0, g.jump.sv.won.findIndex((w: boolean) => !w));
      g.jump.done([{ course, jumps: Array(12).fill(20), wet: 0, done: true }]);
    },
  };
  /** The Koraalzee's learning screens (src/world/reef/Screens.tsx), by id: done, as the screen would say it. */
  const reefScreens: Record<string, (g: any) => void> = {
    dive: (g) => {
      const spec = g.diveSpec();
      g.diveDone({
        found: spec.find ? true : undefined,
        tally: spec.count ? { ...spec.count } : undefined,
        freed: spec.nets?.length || undefined,
        planted: spec.plant?.n || undefined,
        pieces: spec.pieces?.arts.length || undefined,
      });
    },
    cut: (g) => g.cutDone(true),
    scale: (g) => g.scaleDone(true),
    'clear-test': (g) => g.clearTestDone(true),
    // The later jobs' screens, each finished the way its own onDone finishes it.
    'plastic-trail': (g) => g.plasticTrailDone(true),
    'plastic-sieve': (g) => g.plasticDone('sieve', true),
    'plastic-chain': (g) => g.plasticDone('chain', true),
    'plastic-line': (g) => g.plasticDone('line', true),
    'warm-buoy': (g) => g.warmDone('warm-buoy', true),
    // Inside the lab: does the next experiment, then goes out (the arrow brings it back in for the one after).
    'warm-lab': (g) => {
      const next = g.warmLab().next;
      if (next) g.warmDone(`warm-${next}`, true);
      else g.screen = '';
    },
    'warm-chart': (g) => g.warmDone('warm-chart', true),
    'warm-close': (g) => g.warmDone('warm-close', true),
    'warm-sour': (g) => g.warmDone('warm-sour', true),
    'warm-shell': (g) => g.warmDone('warm-shell', true),
    'warm-nursery': (g) => g.warmDone('warm-nursery', true),
    'warm-fit': (g) => g.warmDone('warm-fit', true),
    'coast-plant': (g) => g.coastPlantDone(true),
    'coast-roots': (g) => g.coastRootsDone(true),
    'coast-mud': (g) => g.coastMudDone(true),
    'turtle-tide': (g) => g.turtleTideDone(true),
    'turtle-count': (g) => g.nestCountDone(true),
    'turtle-probe': (g) => g.turtleProbeDone(true),
    'turtle-shade': (g) => g.turtleShadeDone(true),
    'turtle-lamps': (g) => g.turtleLampsDone(true),
    'jelly-swim': (g) => {
      g.jellyDone({ stretch: 0, full: true, score: 10 });
      g.jellyClose();
    },
    'ending-board': (g) => g.endingBoardDone(true),
  };
  const watchPlaces = (g: any) => {
    if (g.__botWatched) return;
    const orig = g.onPlace;
    g.onPlace = (place: string, which?: string) => {
      lastPlace = place;
      lastWhich = which ?? null;
      orig(place, which);
    };
    g.__botWatched = true;
  };
  const solveScience = async () => {
    const g = e();
    const place = lastPlace;
    lastPlace = null;
    await look(`screen ${place}`);
    const solve: Record<string, () => void> = {
      // The picture sum that comes before some pick-ups (no `.sci` panel: with no sum left it shows nothing).
      sum: () => g.sumDone(true),
      stake: () => g.stakeDone(true),
      board: () => g.boardDone(true),
      // Drilling the core, or looking at it (that counts whatever happens: the core goes in the freezer).
      core: () => g.coreDone(true),
      albedo: () => g.albedoDone(true),
      match: () => g.matchDone(true),
      glass: () => g.glassDone(2),
      cave: () => g.caveDone(true),
      thennow: () => g.photoDone(true),
      lake: () => g.lakeDone(true),
      logbook: () => g.logbookDone(true),
      // A building with a game inside (De Waag on the farm): played to the end.
      house: () => lastWhich && g.houseDone(lastWhich),
      // The farm's screens.
      slakken: () => g.slakkenDone(true),
      kaas: () => g.cheeseDone(true),
      melken: () => g.milkDone(true),
      slagerij: () => g.slagerijDone(true),
      truck: () => g.truckDone(true),
      compost: () => g.compostDone(true),
      market: () => g.marketDone('paid'),
      sledrun: () => g.runDone({ finished: true, time: 60 }),
      // The skating race: the next track not won yet, won.
      race: () => g.raceDone([{ race: g.raceSpec().race, place: 1, time: 60 }]),
      radio: () => g.radioDone(g.sv.calls.map(() => true)),
      // Waterland's screens.
      pole: () => g.poleDone(true),
      meter: () => g.meterDone(true),
      diary: () => g.bookDone(2),
      jam: () => g.jamDone(true),
      // The screens of Waterland's later jobs (src/world/water): the engine says which one is open.
      water: () => waterScreens[g.screenId()]?.(g),
      reef: () => reefScreens[g.screenId()]?.(g),
    };
    // The puzzle rooms (a workshop, a puzzle on a later island): solved with their own Debug button.
    if (place === 'puzzle' || place === 'workshop') {
      await leaveRoom();
      return place;
    }
    if (place && solve[place]) solve[place]();
    const close = () => document.querySelector('.sci .cp__head .icon-btn') as HTMLButtonElement | null;
    if (await until(close)) {
      close()?.click();
      await until(() => !document.querySelector('.sci'));
    }
    // Not a `.sci` panel (the sum, the Koraalzee's screens), or one its cross does not close (the freezer):
    // it stays open, and the game paused, so close it here. The game runs on once React has drawn it away.
    if (document.querySelector('.sci') || e().paused) {
      closePanel();
      await until(() => !e().paused);
    }
    return place;
  };

  /** Plays until the island is healthy, pressing what the arrow points at. Returns what it did. */
  const play = async (maxPresses = 600) => {
    const log: string[] = [];
    const note = (line: string) => {
      const last = log[log.length - 1];
      if (last && last.replace(/ x\d+$/, '') === line) log[log.length - 1] = `${line} x${(Number(last.match(/ x(\d+)$/)?.[1]) || 1) + 1}`;
      else log.push(line);
    };
    let stuck = 0;
    let presses = 0;
    const hunted = new Map<string, number>();
    await skipTalk();
    while (presses < maxPresses) {
      const g = e();
      watchPlaces(g);
      if (g.health() >= 100) break;
      if (g.finished) g.closeFinish();
      const goal = g.target();
      // Waterland's punt: the ride is not steered here, the punt is simply there; then the robot steps out.
      if (g.punting) {
        if (goal) {
          g.p.x = goal.x;
          g.p.y = goal.y;
          tick(60);
          note('punt');
        }
        await skipTalk();
        const out = press();
        note(out.label ?? '?');
        tick(30);
        presses += 1;
        // A screen from the punt (the jam of drift wood).
        if (lastPlace) {
          await until(() => document.querySelector('.sci'));
          const solved = await solveScience();
          if (solved) note(`  screen: ${solved}`);
          stuck = 0;
          continue;
        }
        if (g.punting && ++stuck > 8) {
          note('STUCK in the punt');
          break;
        }
        continue;
      }
      if (!goal) {
        // Something is still going on (a windmill going up): let time pass.
        tick(60);
        await skipTalk();
        // On Waterland some things have to be found by looking (the dike's weak spots, the places to see in the
        // storm): no arrow points at them. The robot goes round everything the job at hand offers.
        const task = typeof g.task === 'function' ? g.task() : null;
        if (task && !g.target()) {
          const own: any[] = [];
          g.everything((kind: string, x: number, y: number, _range: number, extra: any = {}) => {
            const op = extra.isle?.op;
            if (kind === 'isle' && typeof op === 'string' && op.startsWith(`${task}.`) && (hunted.get(`${op}|${x}|${y}`) ?? 0) < 2) own.push({ x, y, op });
          }, g.p);
          const next = own[0];
          if (next) {
            hunted.set(`${next.op}|${next.x}|${next.y}`, (hunted.get(`${next.op}|${next.x}|${next.y}`) ?? 0) + 1);
            if (standBy(next.x, next.y, (near: any) => near.isle?.op === next.op)) {
              const did = press();
              presses += 1;
              note(`(looked for) ${did.label ?? '?'}${did.hint ? ` !! ${did.hint}` : ''}`);
              tick(40);
              if (lastPlace) {
                await until(() => document.querySelector('.sci'));
                const solved = await solveScience();
                if (solved) note(`  screen: ${solved}`);
              }
              await skipTalk();
              stuck = 0;
              continue;
            }
          }
        }
        // No arrow from the Koraalzee's canoe (the next job is on land): paddle ashore and step out.
        if (stuck === 3 && g.canoeing) {
          g.stepOut();
          tick(60);
          note('step out of the canoe');
        }
        // No arrow while the hands hold a tool from the last job (the drop button nudges then): put it down.
        if (stuck === 3 && g.s.carry && g.canDrop()) {
          g.drop();
          tick(40);
          note('drop (no arrow)');
        }
        // (Up to most of a minute: on Waterland you sometimes wait for the weather: a shower that fills the barrels.)
        if (++stuck > 45) {
          note('STUCK: no arrow');
          break;
        }
        continue;
      }
      // On IJseiland's sled the goal is a place to drive to: arriving there is all it takes.
      if (g.driving) {
        // Driven, not jumped: the farm's plough only turns a bed while the tractor rolls over it.
        g.goal = { x: goal.x, y: goal.y + 40, stuck: 0, path: g.route(goal.x, goal.y + 40), tries: 0 };
        for (let i = 0; i < 40 && g.goal; i++) tick(60);
        if (Math.hypot(g.p.x - goal.x, g.p.y - goal.y - 40) > 60) {
          g.p.x = goal.x;
          g.p.y = goal.y + 40;
        }
        tick(60);
        await skipTalk();
        // Off again: the rest is done on foot.
        if (g.driving) g.park();
        note('drive');
        presses += 1;
        continue;
      }
      let did: { label: string | null; hint: string | null } = { label: null, hint: 'could not get there' };
      // A group of bins: try them one by one, like a child would. A wide goal that is not bins is one spot.
      const group = goal.wide ? binsOf(g) : [];
      const bins: { x: number; y: number }[] = group.length ? group : [goal];
      // A place to walk to with nothing to press there (leading the sheep onto the dike): being there is all it takes.
      if (!group.length && !standBy(goal.x, goal.y, undefined, true) && g.walkable(goal.x, goal.y)) {
        const key = `${Math.round(goal.x)}|${Math.round(goal.y)}`;
        if ((hunted.get(key) ?? 0) < 6) {
          hunted.set(key, (hunted.get(key) ?? 0) + 1);
          // Walked, not jumped: whoever follows (a flock of sheep) has to be able to keep up.
          g.goal = { x: goal.x, y: goal.y, stuck: 0, path: g.route(goal.x, goal.y), tries: 0 };
          for (let i = 0; i < 40 && g.goal; i++) tick(60);
          tick(120);
          await skipTalk();
          note('walk there');
          presses += 1;
          continue;
        }
      }
      for (const bin of bins) {
        const skip = (near: any) => !['shop', 'boat', 'greet', 'lift', 'sow'].includes(near.kind) && (!group.length || near.kind === 'throw' || near.isle?.op === 'drop');
        if (!standBy(bin.x, bin.y, skip)) continue;
        did = press();
        presses += 1;
        // Hands full ("Leg hem eerst neer!", "Je handen zijn vol"): put down what you hold, like a child
        // would, and try again.
        if (did.hint && /neer|handen zijn vol/i.test(did.hint) && g.canDrop()) {
          g.drop();
          tick(40);
          note('drop');
          did = press();
          presses += 1;
        }
        if (!did.hint) break;
      }
      note(`${did.label ?? '?'}${did.hint ? ` !! ${did.hint}` : ''}`);
      // A building may have opened its puzzle: the screen needs a moment to show it.
      if (did.label && /binnen/i.test(did.label) && !did.hint) await until(() => document.querySelector('.ws'));
      if (document.querySelector('.ws')) await leaveRoom();
      // A science screen: right away, or a moment later once something was put down.
      const science = async () => {
        if (!lastPlace) return;
        tick(40);
        await until(() => document.querySelector('.sci'));
        const solved = await solveScience();
        if (solved) note(`  screen: ${solved}`);
      };
      await science();
      const said = await skipTalk();
      tick(130);
      await science();
      await skipTalk();
      stuck = did.hint && !said ? stuck + 1 : 0;
      if (stuck > 8) {
        note('STUCK');
        break;
      }
    }
    const g = e();
    tick(120);
    await skipTalk();
    return { presses, health: g.health(), finished: g.finished, carry: g.s.carry, log };
  };

  const binsOf = (g: any): { x: number; y: number }[] => {
    if (!g.def) return kanjerBins(g);
    const job = g.def.jobs[g.active()];
    return job?.kind === 'sort' ? job.bins : [];
  };
  const kanjerBins = (g: any): { x: number; y: number }[] => {
    // The bins of Kanjereiland are not in the engine's own data: read them off the offers.
    const found: { x: number; y: number }[] = [];
    const keep = { x: g.p.x, y: g.p.y };
    for (let x = 480; x <= 900; x += 10) {
      g.p.x = x;
      g.p.y = 1080;
      const near = g.findNear();
      if (near?.kind === 'throw' && !found.some((b) => b.x === near.x)) found.push({ x: near.x, y: near.y });
    }
    g.p.x = keep.x;
    g.p.y = keep.y;
    return found;
  };

  /**
   * Draws over the game where a click or tap counts for each thing (`__bot.zones()`; again to hide):
   * red is something to do, orange a building to go into, blue something to poke, green the place
   * or ground that stands in for a thing. For checking that the zones match the pictures.
   */
  const zones = (on = !document.getElementById('dev-zones')) => {
    document.getElementById('dev-zones')?.remove();
    if (!on) return false;
    const layer = document.createElement('canvas');
    layer.id = 'dev-zones';
    layer.style.cssText = 'position:fixed;pointer-events:none;z-index:5';
    document.body.appendChild(layer);
    const paint = () => {
      if (!layer.isConnected) return;
      const g = e();
      const r = g.canvas.getBoundingClientRect();
      layer.width = r.width;
      layer.height = r.height;
      layer.style.left = `${r.left}px`;
      layer.style.top = `${r.top}px`;
      const ctx = layer.getContext('2d')!;
      const at = (wx: number, wy: number) => [(wx - g.cam.x) * g.zoom, (wy - g.cam.y) * g.zoom];
      const box = (cx: number, by: number, tall: number, wide: number, colour: string) => {
        const [l, b] = at(cx - wide, by + 6);
        const [right, top] = at(cx + wide, by - tall);
        ctx.fillStyle = colour;
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(l, top, right - l, b - top, Math.min(44, wide) * g.zoom);
        ctx.fill();
        ctx.stroke();
      };
      g.everything((kind: string, x: number, y: number, _range: number, extra: any = {}) => {
        const a = { kind, x, y, d: 0, ...extra };
        const tall = g.tallOf(a);
        box(x, y, tall, g.wideOf(a, tall), kind === 'poke' ? 'rgba(80,120,255,.22)' : kind === 'house' ? 'rgba(255,160,0,.35)' : 'rgba(255,0,80,.35)');
        const hit = a.isle?.hit;
        if (hit) box(hit.x, hit.y, hit.tall, hit.wide ?? Math.min(90, Math.max(28, hit.tall * 0.4)), 'rgba(0,200,0,.35)');
        const zone = a.isle?.zone;
        if (zone) {
          const [zx, zy] = at(zone.x, zone.y);
          ctx.beginPath();
          ctx.ellipse(zx, zy, zone.rx * g.zoom, zone.ry * g.zoom, 0, 0, 7);
          ctx.fillStyle = 'rgba(0,200,0,.25)';
          ctx.fill();
          ctx.stroke();
        }
        const [lx, ly] = at(x, y);
        ctx.fillStyle = '#000';
        ctx.font = '10px sans-serif';
        ctx.fillText(a.isle?.op ?? a.poke?.key ?? kind, lx - 14, ly + 16);
      }, g.p);
      requestAnimationFrame(paint);
    };
    paint();
    return true;
  };

  (window as any).__bot = { tick, play, press, standBy, skipTalk, wait, zones, engine: e };
}

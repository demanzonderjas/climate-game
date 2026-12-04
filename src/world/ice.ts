import { fmt, type Strings } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { patience } from '../state/age';
import { hold as holdSound, play, type Ground, type SoundName } from '../lib/sound';
import { drawMill, ellipse, INK, mix } from './draw';
import { drawPerson } from './doll';
import { dist, type Carry, type Circle, type Hud, type Inter, type IsleAct, type Offer, type Place, type Poke } from './engine';
import type { P } from './geo';
import { IsleEngine } from './isle';
import { freshJob } from './isles/progress';
import type { Floe, IceDef, IceTask, IceText, IsleDef } from './isles/types';
import type { Style } from './looks';
import type { RaceResult } from './Race';
import { RACES } from './raceLogic';
import { drawRink, rinkFlags, rinkPost, type Lake } from './raceMap';
import type { PowerSpec } from './Power';
import { SNOWMAN_ART, drawSnowman, validSnowman, type Snowman } from './snowmanKit';

// IJseiland's own engine. On top of an ordinary island it has the sea ice in the bay: floes that shrink
// when the island is warm and grow back as it cools, a polar bear that needs them to hunt from, and
// seals that rest on them. Big floes carry you too: walk out over them from the shore.
//
// The research camp's own jobs live here too (see IceTask): Olaf's dog sled, which you harness and then
// drive like the tractor on the farm, and the camp's power: wind turbines and solar panels that come by
// ship, and the old diesel generator that can go off once they stand. And the science: reading the melt
// stakes on the glacier and putting what you read on the camp's board, and drilling ice cores that keep
// air from long ago (the screens StakeRead.tsx, Board.tsx and IceCore.tsx). Later steps of
// docs/ijseiland-plan.md add more.

/**
 * What is saved for the ice island (IsleState.ice). `v` says which version of the island the save is from:
 *   1  the island on its big map (a save from before had the player on the old small map: back to the pier)
 *   2  the sled and the power jobs (a save from before counted other jobs: those start afresh)
 *   3  measuring and ice cores (the sled and the power stay; the jobs after them start afresh)
 *   4  the blanket job is gone (its light-and-dark lesson moves to a later step): the jobs after the
 *      young animals start afresh, so nothing done on the blankets counts for another job
 *   5  light and dark, and the glass test: two jobs before the young animals (their progress moves along)
 *   6  the skating job after the young animals (the lab after it starts afresh)
 *   7  the report replaces the lab: the last job starts afresh
 *   8  skating is no longer a job (the lake is open at all times): the report moves up into its place
 *   9  skating is a job again, before the report (the lake stays open at all times): the report starts afresh
 * `dogs`: how many dogs are in harness. `sled`: where it stands, and which way it faces. `built`: per site
 * (the turbines, then the panels), whether it stands. `genOff`: the diesel is off. `read`: which melt stakes
 * you read, `posted`: the notes hang on the board, `cores`: how many ice cores are in the freezer.
 * Light and dark: `albedo` the cloth test is done, `matched` the cause-and-effect lines at the post, `shore`
 * the ship is on shore power, `soot` per patch how often it was swept. The glass job: `glass` how many rounds
 * of the ice-cube test are done (the glasses, then the map), `cave` everything in the ice cave has its label,
 * `photo` every difference on the photo wall is found. Skating: `lakeOk` the lake ice was measured and is
 * thick enough, `won` per track whether you won it, `best` per track your best time (seconds) or null.
 * The sled run (SledRun.tsx): `runs` how often you rode the trail to the end, `runBest` your best time (seconds) or null.
 * The report: `logbook` Noor's logbook is filled in, `radio` it lies at the radio post, `calls` per island
 * (RADIO_ISLES) whether the report reached it. `snowman`: the snowman you built (snowmanKit.ts), or null.
 */
type IceSave = {
  v: number; dogs: number; sled: P; flip: boolean; built: boolean[]; genOff: boolean; read: number[]; posted: boolean; cores: number;
  albedo: boolean; matched: boolean; shore: boolean; soot: number[]; glass: number; cave: boolean; photo: boolean;
  lakeOk: boolean; won: boolean[]; best: (number | null)[];
  logbook: boolean; radio: boolean; calls: boolean[];
  snowman: Snowman | null;
  runs: number; runBest: number | null;
};
const ICE_V = 9;
/** The islands the radio reaches, in order along the dial. */
export const RADIO_ISLES = ['stad', 'boer', 'water', 'koraal'] as const;

/** What the science screens need to know. */
export type StakeSpec = { n: number; now: number; before: number };
export type BoardSpec = { stakes: StakeSpec[]; posted: boolean };
export type CoreSpec = { mode: 'drill' | 'look'; core: number };
/** The step-4 screens: `again` when it was done before (nothing more to earn). */
export type AgainSpec = { again: boolean };
/** The glass test: which round to start at (0 the glasses, 1 the map). */
export type GlassSpec = { round: number; again: boolean };
/** The ice cave: how much it drips and runs (0 cold and healthy, 1 warm), and whether you came for the stream. */
export type CaveSpec = { melt: number; stream: boolean; again: boolean };
/** The lake: how thick its ice is (cm). */
export type LakeSpec = { cm: number; again: boolean };
/** The race: the track to start on, how many can be picked, and your best times. */
/** The radio: which islands heard the report already. */
export type RadioSpec = { calls: boolean[]; again: boolean };
export type RaceSpec = { race: number; best: (number | null)[]; health: number };
/** Building a snowman: the one that stands there already (to change it), and whether it thaws today. */
export type SnowmanSpec = { man: Snowman | null; thaw: boolean };
/** The sled run: how healthy the island is (less healthy, more meltwater on the trail), your best time, and whether Olaf tells his story first. */
export type RunSpec = { health: number; best: number | null; story: boolean };

/** The smallest and largest a floe gets, as a part of its full size. */
const FLOE_MIN = 0.35;
const FLOE_MAX = 1.05;
/** How quickly a floe grows or shrinks towards what the weather and the island's health want (per second). */
const FLOE_RATE = 0.025;
/** The part of a floe you can stand on: its own outline, just inside the edge, so you can walk wherever you see ice. */
const FLOE_WALK = 0.94;
/**
 * Floes whose edges come this close can be crossed: where they touch you walk over, and a narrow strip of
 * water between them you jump. The path across is twice BRIDGE_W wide (seen from above).
 */
const BRIDGE_GAP = 40;
const BRIDGE_W = 30;
const LAND_DIRS = 36;
/** How high you jump over the water between two floes. */
const JUMP_H = 20;
/** Floes are seen from above at an angle, so they look flatter than they are wide. */
const FLAT = 0.56;
/** Below this size there is no room on a floe for a seal, and below this one not for the bear. */
const SEAL_SIZE = 0.55;
const BEAR_SIZE = 0.7;

/** Getting on, off and doing this while on the sled does not throw you off it. */
const SEATED = new Set(['park', 'crate', 'panel', 'harness', 'build', 'genoff', 'notyet', 'full']);
/** Seconds an ice core keeps out of the freezer before it has melted in your hands. */
const CORE_MELT = 75;
const STAKE_H = 96;
const DRILL_H = 116;
const FREEZER_H = 78;
const BOARD_H = 124;
const HUT_H = 150;
const CAVE_H = 132;
const PHOTO_H = 104;
/** The snowman you built: how many pixels its biggest ball's radius is, and how long it takes to sag or stand up again (seconds). */
const SNOWMAN_U = 21;
const SNOWMAN_H = 110;
const MELT_T = 25;
const RADIO_H = 120;
const POST_H = 80;
const SHIP_H = 250;
const SOOT_H = 66;
/** Sweeps it takes to get a patch of soot off the snow. */
const SWEEPS = 2;
const SLED_H = 82;
/** What you really point at for each thing to do: its picture and how tall that is drawn (for how wide it is). */
const THING: Record<string, [string, number]> = {
  drive: ['hondenslee', SLED_H], trail: ['hondenslee', SLED_H], rerun: ['racevlag', 70], harness: ['hondenslee', SLED_H], hut: ['proefhut', HUT_H], cave: ['ijsgrot', CAVE_H],
  photo: ['fotobord', PHOTO_H], board: ['meetbord', BOARD_H], logbook: ['meetbord', BOARD_H], deliver: ['radiopost', RADIO_H],
  radio: ['radiopost', RADIO_H], snowman: ['snowman', SNOWMAN_H], genoff: ['generator', 90], notyet: ['generator', 90], drill: ['ijsboor', DRILL_H], freeze: ['vriezer', FREEZER_H], nocore: ['vriezer', FREEZER_H],
};
/** Things drawn plainly from their picture right where you use them: pointing counts only on the picture. */
const PLAIN = new Set(['rerun', 'hut', 'cave', 'photo', 'board', 'logbook', 'deliver', 'radio', 'drill', 'freeze', 'nocore']);
/** Of those, the open frames (thin legs with air between): too thin to ask for a point deep inside them. */
const OPEN = new Set(['drill']);
const DOG_H = 46;
const DOG_WALK = 42;
const DOG_RUN = 150;
/** How long a jump, a shake and a bark take (seconds). */
const HOP = 0.42;
const SHAKE = 0.7;
const BARK = 0.9;
/** From this close, the dogs see you coming and get excited: they want to run! */
const EXCITE = 240;
/** How far in front of the sled's nose the first pair of dogs runs, and the room between two pairs. */
const TEAM_GAP = 30;
const PAIR_GAP = 50;
/** Seconds a wind turbine takes to go up, part by part. */
const RISE = 1.4;
const TURBINE_R = 12;
const PANEL_H = 64;

const BEAR_H = 92;
const BEAR_WALK = 34;
const BEAR_SWIM = 22;
const SEAL_H = 40;
/**
 * A seal's dive, in seconds: it slides to the edge and plunges in (the splash comes at SPLASH_IN), swims a
 * loop under water, pops its head up in front of the floe and climbs back out.
 */
const DIVE_SLIDE = 0.6;
const SPLASH_IN = 0.45;
const DIVE_UNDER = 3.2;
const DIVE_UP = 0.5;
const DIVE_CLIMB = 0.7;
/** How fast a seal humps along over its floe (px/s), and how many seals fit on one floe. */
const SEAL_WALK = 24;
const SEALS_PER_FLOE = 2;
/**
 * The bear hunts now and then: it stalks a seal on a big floe (slowly, low to the ice) and pounces from this
 * close. The pounce takes BEAR_POUNCE seconds and works about half the time; after a catch it sits and eats.
 */
const BEAR_STRIKE = 58;
const BEAR_POUNCE = 0.55;
const BEAR_CATCH = 0.5;
const BEAR_EAT = 7;
/** A seal that was caught: after this long another one swims into the bay. */
const SEAL_BACK = 45;
/** How long a splash lasts, and how long a floe rocks after you step onto it. */
const SPLASH_T = 0.8;
const DIP = 1.2;

/** A floe is not a perfect oval: a few corners each, always the same for the same floe. */
function floeShape(i: number): number[] {
  let seed = 97 + i * 31;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 11 }, () => 0.86 + rnd() * 0.2);
}

/**
 * A sled dog. Besides where it goes, what it does while it waits, so the team never stands frozen:
 * standing or sitting (`sit`, until `moodUntil`), a little jump (since `hopAt`), looking back at you (until
 * `lookUntil`), shaking the snow off (since `shakeAt`), and when it next does each of those.
 */
type Dog = {
  x: number; y: number; tx: number; ty: number; wait: number; flip: boolean; hitched: boolean; moving: boolean;
  sit: boolean; moodUntil: number; hopAt: number; nextHop: number; lookUntil: number; nextLook: number;
  shakeAt: number; nextShake: number; nextBark: number; nextBreath: number;
};
type Puff = { x: number; y: number; t0: number };

/**
 * The polar bear. Besides where it goes: the seal it hunts (`hunt`, or -1) and when it next goes hunting, when
 * it pounced (`pounce`) and from where, how long it eats after a catch, and when it next looks around.
 */
type Bear = {
  x: number; y: number; floe: number; tx: number; ty: number; wait: number; flip: boolean; swim: number; wet: boolean; moving: boolean;
  hunt: number; nextHunt: number; pounce: number; px: number; py: number; eatUntil: number; nextLook: number;
};
/**
 * A seal. On its floe it lies still or humps about: `ox, oy` is where it is and `tx, ty` where it is going, as
 * parts of the floe's radius. A dive takes it from floe `from` to floe `floe`: going in at angle `a1` (stage 1),
 * `under` seconds under water (stage 2), coming up at angle `a2` and climbing out to `tx, ty` (stage 3). `next`
 * is when it goes for a swim by itself; `gone` while no floe has room for it, so it stays out at sea.
 */
type Seal = {
  floe: number; ox: number; oy: number; tx: number; ty: number; wait: number; right: boolean; moving: boolean;
  stage: number; t0: number; from: number; a1: number; a2: number; under: number; next: number;
  fish: boolean; fishUntil: number; gone: boolean;
};
type Splash = { x: number; y: number; t0: number; big: number };

export class IceEngine extends IsleEngine {
  private ice: IceDef;
  /** How big each floe is now (a part of its full size). */
  private size: number[];
  private shapes: number[][];
  private bear: Bear;
  /** When the bear, poked, sets off for another floe. */
  private bearGo = 0;
  private seals: Seal[];
  private splashes: Splash[] = [];
  /** When somebody last stepped onto each floe, and the floe you stand on. */
  private dip: number[];
  private under = -1;
  /**
   * Ways across: between two floes that touch or nearly, and from a floe to the shore it touches or nearly.
   * Each is a straight strip from (ax, ay) to (bx, by) you can walk (or jump) along, and the floes it joins.
   */
  private bridges: { floes: number[]; ax: number; ay: number; bx: number; by: number }[] = [];
  /** For each floe, how far the shore is from its middle in each of LAND_DIRS directions (seen from above). */
  private landDist: number[][] = [];
  /** How high the player is in a jump between floes right now. */
  private jump = 0;
  private sv: IceSave;
  private it: IceText;
  private dogs: Dog[] = [];
  private driving = false;
  /** Wind turbines going up: site -> since when. */
  private risen = new Map<number, number>();
  private smoke: Puff[] = [];
  private shipSmoke: Puff[] = [];
  private nextShipPuff = 0;
  /** Steam from the dogs' breath in the cold air, and who is barking. */
  private breath: Puff[] = [];
  private barks: { dog: Dog; t0: number }[] = [];
  private nextPuff = 0;
  /** The stake being read, and whether the core screen drills or looks; since when you carry an ice core. */
  private stakeAt = -1;
  private coreMode: 'drill' | 'look' = 'drill';
  private coreAt = 0;
  private drips: Puff[] = [];
  private nextDrip = 0;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def, index);
    this.ice = def.ice!;
    // A language that has no texts for the camp yet speaks Dutch here, rather than break.
    const nl = NL[def.id];
    this.txt = { ...nl, ...this.txt, jobs: { ...nl.jobs, ...this.txt.jobs }, ice: this.txt.ice ?? nl.ice };
    this.it = this.txt.ice!;
    const saved = this.st.ice as Partial<IceSave> | undefined;
    const v = saved?.v ?? 0;
    if (v < 1) {
      // A save from the small map: the old place may be in the sea now.
      this.st.x = def.geo.start.x;
      this.st.y = def.geo.start.y;
      this.p.x = this.st.x;
      this.p.y = this.st.y;
    }
    if (v < 2) {
      // The jobs changed: what was done counted for other jobs, so they start again.
      this.st.jobs = def.jobs.map((job) => freshJob(job));
      this.st.picked = [];
      this.st.tools = [];
    } else if (v < 3) {
      // The science came in after the power: what was done after it counted for other jobs.
      const from = this.jobOf('measure');
      this.st.jobs = def.jobs.map((job, i) => (i < from ? this.st.jobs[i] : freshJob(job)));
      this.st.picked = [];
    } else if (v < 4) {
      // The blanket job went and light and dark came in: the jobs after the ice cores start afresh.
      const from = this.jobOf('white');
      this.st.jobs = def.jobs.map((job, i) => (i < from ? this.st.jobs[i] : freshJob(job)));
    } else if (v < 5) {
      // Two jobs came in before the young animals: what they had done was saved where light and dark is now.
      const from = this.jobOf('white');
      const young = def.jobs.findIndex((job) => job.id === 'jongen');
      const had = this.st.jobs[from];
      this.st.jobs = def.jobs.map((job, i) => (i < from ? this.st.jobs[i] : i === young && had?.length === 1 ? had : freshJob(job)));
    } else if (v < 9) {
      // The report took the lab's place, skating stopped being a job and came back before the report: what was
      // saved from skating on belonged to another job.
      const from = this.jobOf('skate');
      this.st.jobs = def.jobs.map((job, i) => (i < from ? this.st.jobs[i] : freshJob(job)));
    }
    const sites = this.ice.turbines.length + this.ice.panels.length;
    const fresh: IceSave = { v: ICE_V, dogs: 0, sled: [...this.ice.sled], flip: this.trailFlip(0), built: Array(sites).fill(false), genOff: false, read: [], posted: false, cores: 0,
      albedo: false, matched: false, shore: false, soot: this.ice.soot.map(() => 0), glass: 0, cave: false, photo: false,
      lakeOk: false, won: Array(RACES).fill(false), best: Array(RACES).fill(null),
      logbook: false, radio: false, calls: RADIO_ISLES.map(() => false),
      snowman: null,
      runs: 0, runBest: null,
    };
    this.sv = { ...fresh, ...(v >= 2 ? saved : {}), v: ICE_V };
    if (this.sv.soot.length !== this.ice.soot.length) this.sv.soot = fresh.soot;
    if (this.sv.won.length !== RACES) this.sv.won = fresh.won;
    if (this.sv.best.length !== RACES) this.sv.best = fresh.best;
    if (this.sv.calls.length !== RADIO_ISLES.length) this.sv.calls = fresh.calls;
    if (v < 3) Object.assign(this.sv, { read: [], posted: false, cores: 0 });
    if (v < 9) Object.assign(this.sv, { logbook: false, radio: false, calls: fresh.calls });
    if (this.sv.built.length !== sites) this.sv.built = fresh.built;
    this.sv.snowman = validSnowman(this.sv.snowman);
    this.st.ice = this.sv;
    this.placeDogs();
    this.shapes = this.ice.floes.map((_, i) => floeShape(i));
    // A seal on every floe but the bear's to begin with; after that they go where they like.
    this.seals = this.ice.floes.map((_, i) => i).filter((i) => i !== this.ice.bearFloe).map((i) => {
      const ox = i % 2 ? 0.25 : -0.3;
      return {
        floe: i, ox, oy: 0.15, tx: ox, ty: 0.15, wait: 1 + Math.random() * 5, right: i % 2 === 1, moving: false,
        stage: 0, t0: 0, from: i, a1: 0, a2: 0, under: DIVE_UNDER, next: 8 + Math.random() * 30, fish: false, fishUntil: 0, gone: false,
      };
    });
    this.dip = this.ice.floes.map(() => -99);
    // The floes start at the size the island's health asks for, without growing into it first.
    this.size = this.ice.floes.map((_, i) => this.wantSize(i, this.health() / 100));
    this.measureLand();
    this.findBridges();
    // Saved while out on a floe that has since shrunk: back to the pier rather than in the sea.
    if (!this.walkable(this.p.x, this.p.y)) {
      this.p.x = this.st.x = def.geo.start.x;
      this.p.y = this.st.y = def.geo.start.y;
    }
    const [x, y] = this.bearSpot();
    this.bear = { x, y, floe: -1, tx: x, ty: y, wait: 2, flip: false, swim: 0, wet: false, moving: false,
      hunt: -1, nextHunt: 15 + Math.random() * 20, pounce: -1, px: x, py: y, eatUntil: 0, nextLook: 2 };
    this.bear.floe = this.floeAt(x, y, 0);
    this.load(['polarbear', 'polarbear-sad', 'polarbear-happy', 'zeehond', 'zeehond-loopt', 'polarbear-loopt', 'vis', 'sledehond', 'sledehond-zit', 'sledehond-tuig', 'sledehond-tuig-staan', 'sledehond-tuig-zit', 'hondenslee', 'tuig', 'turbine-kist', 'paneel', 'generator', 'smeltpaal', 'ijsboor', 'ijskern', 'vriezer', 'meetbord', 'proefhut', 'ijsgrot', 'fotobord', 'walstroom', 'stekker', 'bezem', 'roet', 'vrachtschip', 'racevlag', 'schaatsbeker', 'logboek', 'radiopost', ...SNOWMAN_ART]);
    this.melt = this.meltGoal();
  }

  // ---------- jobs ----------

  private jobOf(task: IceTask): number {
    return this.def.jobs.findIndex((job) => job.kind === 'ice' && job.task === task);
  }

  private task(): IceTask | null {
    const job = this.def.jobs[this.active()];
    return job?.kind === 'ice' ? job.task : null;
  }

  /** The job for this task is the one at hand, or done already. */
  private reachedTask(task: IceTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a >= k);
  }

  /** Counts one more for the job of this task, if it is the one at hand. */
  private count(task: IceTask, x: number, y: number): boolean {
    const j = this.active();
    const job = this.def.jobs[j];
    if (job?.kind !== 'ice' || job.task !== task) return false;
    this.st.jobs[j][0] += 1;
    this.reward(j, x, y);
    this.save();
    return true;
  }

  private holding(): string | null {
    const c = this.carried();
    return c?.kind === 'ice' ? c.id : null;
  }

  private take(what: string, art: string, x: number, y: number) {
    this.pickUp({ kind: 'thing', art, tag: `ice:-1:${what}` }, x, y);
  }

  private site(i: number): P {
    const n = this.ice.turbines.length;
    return i < n ? this.ice.turbines[i] : this.ice.panels[i - n];
  }

  private isTurbine(i: number): boolean {
    return i < this.ice.turbines.length;
  }

  /** How many turbines and panels stand, and how many still lie at the cargo (the one in your hands not counted). */
  private builtOf(turbine: boolean): number {
    return this.sv.built.filter((b, i) => b && this.isTurbine(i) === turbine).length;
  }

  private waiting(turbine: boolean): number {
    const sites = turbine ? this.ice.turbines.length : this.ice.panels.length;
    return sites - this.builtOf(turbine) - (this.holding() === (turbine ? 'turbine' : 'panel') ? 1 : 0);
  }

  private allBuilt(): boolean {
    return this.sv.built.every(Boolean);
  }

  // ---------- the dogs and the sled ----------

  /** How wide the sled is drawn. */
  private sledW(): number {
    const img = this.imgs.get('hondenslee');
    return img?.naturalWidth ? (SLED_H * img.naturalWidth) / img.naturalHeight : SLED_H * 2.2;
  }

  /** From the middle of the sled to the middle of the first pair of dogs. */
  private ahead(pair: number): number {
    return this.sledW() * 0.5 + TEAM_GAP + pair * PAIR_GAP;
  }

  /** Where the dog in harness number k stands in front of the parked sled. */
  private slot(k: number): P {
    const [x, y] = this.sv.sled;
    const dir = this.sv.flip ? -1 : 1;
    return [x + dir * this.ahead(Math.floor(k / 2)), y + (k % 2 ? 13 : -11)];
  }

  /** Somewhere near the kennel for a dog that is not in harness yet. */
  private playSpot(): P {
    const [kx, ky] = this.ice.kennel;
    for (let tries = 0; tries < 20; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = 95 + Math.random() * 90;
      const x = kx + 40 + Math.cos(a) * r;
      const y = ky - 20 + Math.sin(a) * r * 0.55;
      // Not inside the kennel itself, and not in the lake.
      if (Math.hypot(x - kx, (y - ky) / 0.6) < 110) continue;
      if (this.walkable(x, y) && !this.inPond(x, y, 20)) return [x, y];
    }
    return [kx + 90, ky + 30];
  }

  private placeDogs() {
    this.dogs = Array.from({ length: this.ice.dogs }, (_, k) => {
      const hitched = k < this.sv.dogs;
      const [x, y] = hitched ? this.slot(k) : this.playSpot();
      const t = this.time;
      return {
        x, y, tx: x, ty: y, wait: Math.random() * 3, flip: Math.random() < 0.5, hitched, moving: false,
        sit: Math.random() < 0.4, moodUntil: t + 2 + Math.random() * 5, hopAt: -9, nextHop: t + 1 + Math.random() * 4,
        lookUntil: -9, nextLook: t + 2 + Math.random() * 5, shakeAt: -9, nextShake: t + 6 + Math.random() * 10,
        nextBark: t + 1 + Math.random() * 3, nextBreath: t + Math.random() * 2,
      };
    });
  }

  /** Where each dog in harness runs while you drive: in pairs in front of the sled, the way it goes. */
  private team(x: number, y: number): { x: number; y: number; flip: boolean }[] {
    const hx = Math.cos(this.heading);
    const hy = Math.sin(this.heading) * 0.7;
    const flip = hx < 0;
    return this.dogs.filter((d) => d.hitched).map((_, k) => {
      const ahead = this.ahead(Math.floor(k / 2));
      const side = k % 2 ? 12 : -12;
      return { x: x + hx * ahead - hy * side, y: y - 4 + hy * ahead + Math.abs(hx) * side, flip };
    });
  }

  /** What a dog does while it is not running: a dog that sees you near the sled is eager, otherwise calm. */
  private idleOn(d: Dog, excited: boolean, at: { x: number; y: number }) {
    const t = this.time;
    if (d.moving && !this.driving) {
      d.sit = false;
      return;
    }
    // Sit down for a while, stand up again; an eager dog jumps up at once.
    if (excited && d.sit) d.sit = false;
    if (t > d.moodUntil) {
      d.sit = !excited && Math.random() < 0.45;
      d.moodUntil = t + (d.sit ? 4 + Math.random() * 6 : 3 + Math.random() * 4);
    }
    if (!d.sit && t > d.nextHop) {
      d.hopAt = t;
      d.nextHop = t + (excited ? 0.7 + Math.random() * 1.6 : 5 + Math.random() * 8);
    }
    if (t > d.nextLook) {
      d.lookUntil = t + 0.7 + Math.random() * 1.1;
      d.nextLook = t + 3 + Math.random() * 6;
    }
    if (!d.sit && !excited && t > d.nextShake) {
      d.shakeAt = t;
      d.nextShake = t + 10 + Math.random() * 14;
    }
    if (excited && t > d.nextBark) {
      this.barks.push({ dog: d, t0: t });
      d.nextBark = t + 1.8 + Math.random() * 3.5;
      // Heard as well as seen, but never the whole team at once.
      if (t > this.barkAt) {
        this.barkAt = t + 1.2;
        this.sfx('bark', at.x, at.y, 520, { vol: 0.55, rate: 0.9 + Math.random() * 0.3 });
      }
    }
    // A puff of breath steams in the cold air in front of its nose.
    if (t > d.nextBreath) {
      const flip = t < d.lookUntil ? !d.flip : d.flip;
      this.breath.push({ x: at.x + (flip ? -1 : 1) * DOG_H * 0.62, y: at.y - DOG_H * (d.sit ? 0.82 : 0.7), t0: t });
      d.nextBreath = t + (excited ? 0.9 : 1.8) + Math.random() * 1.2;
    }
  }

  private dogsOn(dt: number) {
    const t = this.time;
    // The team gets eager when you stand by the sled, and on it while it stands still.
    const [sx, sy] = this.driving ? [this.p.x, this.p.y] : this.sv.sled;
    const eager = this.driving ? !this.p.moving : dist(this.p.x, this.p.y, sx, sy) < EXCITE;
    const team = this.driving ? this.team(this.p.x, this.p.y) : [];
    let n = 0;
    for (const d of this.dogs) {
      if (d.hitched) {
        const at = this.driving ? team[n] : d;
        n++;
        if (!(this.driving && this.p.moving)) this.idleOn(d, eager, at);
      } else {
        // At the kennel a dog is happy to see you come by.
        this.idleOn(d, dist(this.p.x, this.p.y, d.x, d.y) < 150, d);
      }
    }
    this.breath = this.breath.filter((b) => t - b.t0 < 1.4);
    this.barks = this.barks.filter((b) => t - b.t0 < BARK);
    let k = 0;
    for (const d of this.dogs) {
      if (d.hitched) {
        const slot = k++;
        if (this.driving) {
          d.moving = this.p.moving;
          continue;
        }
        [d.tx, d.ty] = this.slot(slot);
        d.flip = this.sv.flip;
      } else if (Math.hypot(d.tx - d.x, d.ty - d.y) < 3) {
        d.moving = false;
        d.wait -= dt;
        if (d.wait > 0) continue;
        [d.tx, d.ty] = this.playSpot();
        d.wait = 1.5 + Math.random() * 4;
      }
      const left = Math.hypot(d.tx - d.x, d.ty - d.y);
      d.moving = left > 2;
      if (!d.moving) continue;
      const step = Math.min(left, (d.hitched ? DOG_RUN : DOG_WALK) * dt);
      d.x += ((d.tx - d.x) / left) * step;
      d.y += ((d.ty - d.y) / left) * step;
      if (Math.abs(d.tx - d.x) > 2 && !d.hitched) d.flip = d.tx < d.x;
      if (d.hitched && left > 20) d.flip = d.tx < d.x;
    }
  }

  private park() {
    if (!this.driving) return;
    this.driving = false;
    this.sv.sled = [this.p.x, this.p.y];
    this.sv.flip = Math.cos(this.heading) < 0;
    // Step off at the back of the sled.
    this.p.x += this.sv.flip ? 58 : -58;
    if (!this.walkable(this.p.x, this.p.y)) this.p.x = this.sv.sled[0];
    this.p.y += 10;
    this.hopAt = this.time;
    // The dogs in harness stand where they ran.
    const team = this.team(this.sv.sled[0], this.sv.sled[1]);
    this.dogs.filter((d) => d.hitched).forEach((d, k) => {
      d.x = team[k].x;
      d.y = team[k].y + 4;
    });
    play('step-snow');
    this.save();
  }

  protected override riding(): string | null {
    return this.driving ? 'sled' : super.riding();
  }

  // ---------- sound ----------

  /** When a dog was last heard barking by the sled, and when one of the running team barks next. */
  private barkAt = 0;
  private teamBark = 0;
  private inAir = false;

  /** Out on the sea ice your feet tick on ice instead of crunching in snow. */
  protected override ground(): Ground {
    return this.under >= 0 ? 'ice' : super.ground();
  }

  /** On the sled no footsteps: the runners hiss over the snow, louder and higher the faster it goes, and now and then a dog barks. */
  protected override moveSound() {
    if (!this.driving) {
      // No footsteps in the air over the water between two floes.
      if (this.jump < 1) super.moveSound();
      return;
    }
    const v = Math.min(1, Math.hypot(this.vel.x, this.vel.y) / this.speed());
    if (!this.p.moving || v < 0.05) return;
    holdSound('sled', 0.25 + v * 0.75, 0.8 + v * 0.4);
    if (this.time < this.teamBark) return;
    this.teamBark = this.time + 4 + Math.random() * 5;
    play('bark', { vol: 0.35, rate: 0.95 + Math.random() * 0.25 });
  }

  /** The camp's own things: an ice core clinks, the logbook is paper, the plug of the cable is metal. */
  protected override carrySound(item: Carry): SoundName {
    const art = item.kind === 'thing' ? item.art : '';
    if (art === 'ijskern') return 'ice-clink';
    if (art === 'logboek') return 'page';
    if (art === 'stekker') return 'clank';
    return super.carrySound(item);
  }

  /** The thermometer and the power meter are instruments: a click. */
  protected override openSound(p: Poke): SoundName {
    return p.open === 'thermo' || p.open === 'power' ? 'click' : super.openSound(p);
  }

  protected override speed(): number {
    return super.speed() * (this.driving ? 1.9 : 1);
  }

  protected override inertia(): number {
    return this.driving ? 2.6 : super.inertia();
  }

  protected override beforeAction(a: Inter) {
    // A poked seal slides into the water for a swim; a poked bear goes off to another floe.
    const key = a.kind === 'poke' ? a.poke?.key ?? '' : '';
    if (key.startsWith('seal:')) this.dive(this.seals[Number(key.slice(5))], 0.55);
    if (key === 'bear') this.bearGo = this.time + 0.8;
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    if (this.driving && (!op || !SEATED.has(op))) this.park();
    if (!this.driving) super.beforeAction(a);
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    const L = this.it.labels;
    const sv = this.sv;
    const hold = this.holding();
    const busy = this.s.carry !== null;
    /** The buildings that have something to do right now: the others still answer when you tap them (below). */
    const used = new Set<string>();
    const isle = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: { i?: number; hit?: IsleAct['hit']; zone?: IsleAct['zone'] } = {}) => {
      // The picture of the thing itself says how wide it is, so its corners can be tapped too.
      const pic = THING[op];
      used.add(pic?.[0] ?? art);
      offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, wide: pic && this.artWide(pic[0], pic[1]), pic: pic && PLAIN.has(op) ? { art: pic[0], h: pic[1], open: OPEN.has(op) } : undefined, ...extra } });
    };
    /** Something you need free hands for: with full hands it still answers, and says what to do first. */
    const free = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: { i?: number; hit?: IsleAct['hit']; zone?: IsleAct['zone'] } = {}) => {
      if (!busy) return isle(x, y, range, op, label, art, tall, extra);
      const pic = THING[op];
      used.add(pic?.[0] ?? art);
      offer('isle', x, y, range * 0.6, { isle: { op: 'full', job: this.active(), label, art, tall, wide: pic && this.artWide(pic[0], pic[1]), pic: pic && PLAIN.has(op) ? { art: pic[0], h: pic[1], open: OPEN.has(op) } : undefined, ...extra } });
    };

    // The animals in the bay: a seal on its floe, and the bear while it is not swimming.
    this.seals.forEach((sl, k) => {
      if (sl.gone || sl.stage !== 0) return;
      const [x, y] = this.sealAt(sl);
      offer('poke', x, y, 120, { poke: { key: `seal:${k}`, x, y, tall: SEAL_H, art: 'zeehond', verb: 'pet', how: 'hop', animal: 'zeehond', colour: '#bfe3f6' } });
    });
    const b = this.bear;
    if (b.swim < 0.3) offer('poke', b.x, b.y, 120, { poke: { key: 'bear', x: b.x, y: b.y, tall: BEAR_H, art: 'polarbear', verb: 'pet', how: 'hop', animal: 'ijsbeer', colour: '#bfe3f6' } });
    // The power meter: tap it to see where the camp's power comes from.
    const [mx, my] = this.ice.meter;
    offer('poke', mx, my, 100, { poke: { key: 'meter', x: mx, y: my, tall: 110, art: 'batterij', verb: 'look', how: 'bounce', colour: '#ffd23f', open: 'power' } });
    // A wind turbine that stands: give its blades a push, as on Kanjereiland.
    sv.built.forEach((built, i) => {
      if (!built || !this.isTurbine(i)) return;
      const since = this.risen.get(i);
      if (since !== undefined && this.time - since < RISE) return;
      const [x, y] = this.site(i);
      offer('poke', x, y, 60, { poke: { key: `mill:${i}`, x, y, tall: 150, art: 'tool-lever', verb: 'push', how: 'spin', say: 'mill', colour: '#ffffff' } });
    });
    // Solar panels, standing or still lying by the cargo: a tap makes one bounce and tells a fact about sun on the ice.
    sv.built.forEach((built, i) => {
      if (!built || this.isTurbine(i)) return;
      const [x, y] = this.site(i);
      offer('poke', x, y, 60, { poke: { key: `panel:${i}`, x, y, tall: PANEL_H, art: 'paneel', verb: 'look', how: 'bounce', say: 'paneel-ijs', wide: this.artWide('paneel', PANEL_H) } });
    });
    if (!this.reachedTask('power') || hold === 'panel') {
      const [cx, cy] = this.ice.cargo;
      for (let k = 0; k < this.waiting(false); k++) {
        const x = cx + 50 + k * 16;
        const y = cy + k * 10;
        offer('poke', x, y, 50, { poke: { key: `loose-panel:${k}`, x, y, tall: 52, art: 'paneel', verb: 'look', how: 'bounce', say: 'paneel-ijs', wide: this.artWide('paneel', 52) } });
      }
    }

    // The sled: harnesses lie on it until every dog has one; then you can drive it. Off again anywhere.
    if (this.driving) {
      if (!this.p.moving) isle(this.p.x, this.p.y, 1, 'park', L.park, 'hondenslee', 80);
    } else if (this.reachedTask('sled')) {
      const [x, y] = sv.sled;
      // At the start of the trail getting on is the sled run to the camp; anywhere else you drive yourself.
      if (sv.dogs >= this.ice.dogs) isle(x, y, 80, this.atTrailStart() ? 'trail' : 'drive', this.atTrailStart() ? L.trail : L.drive, 'hondenslee', 70);
      else if (hold !== 'tuig') free(x, y, 80, 'harness', L.harness, 'tuig', 60);
    }
    // The start flag at the head of the trail: once the team is in harness, a ride whenever you like, wherever the sled is.
    if (!this.driving && sv.dogs >= this.ice.dogs) {
      const [fx, fy] = this.trailFlag();
      free(fx, fy, 90, 'rerun', L.rerun, 'racevlag', 70);
    }
    if (hold === 'tuig') this.dogs.forEach((d, i) => !d.hitched && isle(d.x, d.y, 64, 'hitch', L.hitch, 'sledehond', DOG_H, { i }));

    // The camp's power: crates from the ship, the sites, and the diesel.
    if (this.reachedTask('power')) {
      const [cx, cy] = this.ice.cargo;
      if (hold !== 'turbine' && this.waiting(true) > 0) free(cx - 40, cy, 70, 'crate', L.crate, 'turbine-kist', 60);
      if (hold !== 'panel' && this.waiting(false) > 0) free(cx + 50, cy, 70, 'panel', L.panel, 'paneel', 60);
      sv.built.forEach((b, i) => {
        if (b) return;
        const want = this.isTurbine(i) ? 'turbine' : 'panel';
        if (hold !== want) return;
        const [x, y] = this.site(i);
        isle(x, y, 64, 'build', L.build, this.isTurbine(i) ? 'turbine-kist' : 'paneel', this.isTurbine(i) ? 90 : 60, { i });
      });
      if (!sv.genOff) {
        const [gx, gy] = this.ice.generator;
        isle(gx, gy, 90, this.allBuilt() ? 'genoff' : 'notyet', L.genoff, 'generator', 90);
      }
    }

    // Measuring: the stakes on the glacier, and the board in the camp once every stake is read.
    if (this.reachedTask('measure')) {
      this.ice.stakes.forEach((k, i) => !sv.read.includes(i) && isle(k.x, k.y, 70, 'read', L.read, 'smeltpaal', STAKE_H, { i }));
      const [bx, by] = this.ice.board;
      // While the logbook waits on the board, tapping the board opens the logbook instead.
      const book = this.reachedTask('report') && !sv.logbook;
      if (sv.read.length >= this.ice.stakes.length && !book) isle(bx, by, 80, 'board', L.board, 'meetbord', BOARD_H);
    }
    // Ice cores: drill one, then hurry it to the freezer before it melts.
    if (this.reachedTask('core')) {
      const [dx, dy] = this.ice.drill;
      if (hold !== 'core' && sv.cores < this.coresNeeded()) free(dx, dy, 80, 'drill', L.drill, 'ijsboor', DRILL_H);
      const [fx, fy] = this.ice.freezer;
      if (hold === 'core') isle(fx, fy, 80, 'freeze', L.freeze, 'vriezer', FREEZER_H);
      // Without a core it still answers: it says where the core comes from.
      else if (sv.cores < this.coresNeeded()) isle(fx, fy, 80, 'nocore', L.freeze, 'vriezer', FREEZER_H);
    }
    // Light and dark: the experiment hut, and the harbour with its ship, the shore-power post and the soot.
    if (this.reachedTask('white')) {
      const [hx, hy] = this.ice.hut;
      free(hx, hy, 100, 'hut', L.hut, 'proefhut', HUT_H);
      const [px, py] = this.ice.post;
      if (hold !== 'cable' && hold !== 'broom') {
        if (sv.matched && !sv.shore) free(px, py, 80, 'cable', L.cable, 'stekker', POST_H);
        else if (sv.shore && this.sootLeft() > 0) free(px, py, 80, 'broom', L.broom, 'bezem', POST_H);
        else free(px, py, 80, 'match', L.post, 'walstroom', POST_H);
      }
      // You plug in from the quay, but what you point at is the ship itself.
      if (hold === 'cable') {
        const [sx, sy] = this.ice.ship;
        isle(this.ice.quay[0], this.ice.quay[1], 80, 'plug', L.plug, 'vrachtschip', 60, { hit: { x: sx, y: sy, tall: SHIP_H * 0.6, wide: this.artWide('vrachtschip', SHIP_H) } });
      }
      if (hold === 'broom') this.ice.soot.forEach(([x, y], i) => sv.soot[i] < SWEEPS && isle(x, y, 70, 'sweep', L.sweep, 'roet', 30, { i }));
    }
    // The glass job: the ice cave and the photo wall.
    if (this.reachedTask('glass')) {
      const [cx, cy] = this.ice.cave;
      free(cx, cy, 110, 'cave', L.cave, 'ijsgrot', CAVE_H);
      const [fx, fy] = this.ice.photo;
      free(fx, fy, 80, 'photo', L.photo, 'fotobord', PHOTO_H);
    }
    // Skating: measure the lake ice first; once it is thick enough, the race starts at the post.
    // The skating lake is open at all times (it is also a job, see skateJob): the first time you measure its ice, after that you race.
    {
      const lake = this.lake();
      const { x, y } = rinkPost(lake);
      // The whole lake is the thing: a tap anywhere on the ice walks you to the post and starts.
      const zone = { x: lake.x, y: lake.y, rx: lake.rx, ry: lake.ry };
      if (sv.lakeOk) free(x, y, 90, 'skate', L.skate, 'schaatsbeker', 70, { zone });
      else free(x, y, 90, 'lake', L.lake, 'smeltpaal', 70, { zone });
    }
    // The heap of snow by the pier: build your own snowman, at all times. Once it stands, tap it to change it.
    {
      const [x, y] = this.ice.snowman;
      isle(x, y, 80, 'snowman', sv.snowman ? L.snowmanAgain : L.snowman, 'snowman', sv.snowman ? SNOWMAN_H : 60);
    }
    // The report: Noor's logbook on the board, then to the radio post and out to the other islands.
    if (this.reachedTask('report')) {
      const [bx, by] = this.ice.board;
      if (!sv.logbook) free(bx, by, 80, 'logbook', L.logbook, 'logboek', BOARD_H);
      const [rx, ry] = this.ice.radio;
      if (hold === 'logbook') isle(rx, ry, 90, 'deliver', L.deliver, 'radiopost', RADIO_H);
      else if (sv.radio) free(rx, ry, 90, 'radio', L.radio, 'radiopost', RADIO_H);
    }
    // A research building whose job is not on yet (or is over) is not just scenery: pointing at it is
    // pointing at it, and a tap makes it bounce and says what it is for.
    const buildings: [string, string, P, number][] = [
      ['hut', 'proefhut', this.ice.hut, HUT_H], ['cave', 'ijsgrot', this.ice.cave, CAVE_H], ['photo', 'fotobord', this.ice.photo, PHOTO_H],
      ['board', 'meetbord', this.ice.board, BOARD_H], ['radio', 'radiopost', this.ice.radio, RADIO_H],
      ['drill', 'ijsboor', this.ice.drill, DRILL_H], ['freezer', 'vriezer', this.ice.freezer, FREEZER_H],
    ];
    for (const [key, art, [x, y], tall] of buildings) {
      if (used.has(art)) continue;
      offer('poke', x, y, 100, { poke: { key, x, y, tall, art, verb: 'look', how: 'bounce', say: art, wide: this.artWide(art, tall) } });
    }
  }

  /** The lake, which freezes into a skating track: the island's first pond. */
  private lake(): Lake {
    return this.g.ponds[0];
  }

  private sootLeft(): number {
    return this.sv.soot.filter((n) => n < SWEEPS).length;
  }

  /** The job for this task is done already. */
  private pastTask(task: IceTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a > k);
  }

  private coresNeeded(): number {
    const job = this.def.jobs[this.jobOf('core')];
    return job?.kind === 'ice' ? job.need : 3;
  }

  // ---------- the science screens ----------

  private stakeOf(i: number): StakeSpec {
    const k = this.ice.stakes[i];
    return { n: i + 1, now: k.now, before: k.before };
  }

  stakeSpec(): StakeSpec | null {
    return this.stakeAt >= 0 ? this.stakeOf(this.stakeAt) : null;
  }

  /** The stake screen closed: `read` when you counted its stripes right. */
  stakeDone(read: boolean) {
    const i = this.stakeAt;
    this.stakeAt = -1;
    if (i < 0 || !read || this.sv.read.includes(i)) return;
    const k = this.ice.stakes[i];
    this.sv.read.push(i);
    this.burst(k.x, k.y - STAKE_H, 8, '#ff6b5e');
    if (this.sv.read.length >= this.ice.stakes.length) this.note(this.it.hints.toBoard ?? '');
    if (!this.count('measure', k.x, k.y - STAKE_H - 20)) this.save();
  }

  boardSpec(): BoardSpec {
    return { stakes: this.ice.stakes.map((_, i) => this.stakeOf(i)), posted: this.sv.posted };
  }

  /** The board screen closed: `posted` when every note hangs at its stake. */
  boardDone(posted: boolean) {
    const [bx, by] = this.ice.board;
    this.poked.set('board', { t0: this.time, how: 'bounce' });
    if (!posted || this.sv.posted) return;
    this.sv.posted = true;
    this.cheer(bx, by - BOARD_H);
    if (!this.count('measure', bx, by - BOARD_H - 20)) this.save();
  }

  coreSpec(): CoreSpec {
    return { mode: this.coreMode, core: Math.min(this.sv.cores, this.coresNeeded() - 1) };
  }

  /** The core screen closed: drilled (`ok`: now it is in your hands), or looked at (it is in the freezer now). */
  coreDone(ok: boolean) {
    if (this.coreMode === 'drill') {
      if (!ok) return;
      const [dx, dy] = this.ice.drill;
      if (this.s.carry) return;
      this.take('core', 'ijskern', dx, dy - 40);
      this.coreAt = this.time;
      this.note(this.it.hints.hurry ?? '');
      return;
    }
    // Looked at or not, the core is in the freezer now: it counts.
    const [fx, fy] = this.ice.freezer;
    this.sv.cores += 1;
    this.burst(fx, fy - FREEZER_H, 10, '#bfe3f6');
    if (!this.count('core', fx, fy - FREEZER_H - 20)) this.save();
  }

  // ---------- light and dark, and the glass test ----------

  /** What the experiment hut opens: the cloth test while light and dark is at hand, the glass test after. */
  hutMode(): 'albedo' | 'glass' {
    return this.reachedTask('glass') ? 'glass' : 'albedo';
  }

  albedoSpec(): AgainSpec {
    return { again: this.sv.albedo };
  }

  albedoDone(ok: boolean) {
    this.poked.set('hut', { t0: this.time, how: 'bounce' });
    if (!ok || this.sv.albedo) return;
    const [hx, hy] = this.ice.hut;
    if (!this.count('white', hx, hy - HUT_H - 20)) return;
    this.sv.albedo = true;
    this.cheer(hx, hy - HUT_H);
    this.save();
  }

  matchSpec(): AgainSpec {
    return { again: this.sv.matched };
  }

  matchDone(ok: boolean) {
    if (!ok || this.sv.matched) return;
    const [px, py] = this.ice.post;
    if (!this.count('white', px, py - POST_H - 20)) return;
    this.sv.matched = true;
    this.note(this.it.hints.toCable ?? '');
    this.save();
  }

  glassSpec(): GlassSpec {
    const done = this.sv.glass >= 2;
    return { round: done ? 0 : this.sv.glass, again: done };
  }

  /** The glass screen closed after `rounds` rounds were done (counting from the start of the test). */
  glassDone(rounds: number) {
    this.poked.set('hut', { t0: this.time, how: 'bounce' });
    const [hx, hy] = this.ice.hut;
    while (this.sv.glass < Math.min(2, rounds)) {
      if (!this.count('glass', hx, hy - HUT_H - 20) && !this.pastTask('glass')) break;
      this.sv.glass += 1;
    }
    this.save();
  }

  caveSpec(): CaveSpec {
    return { melt: Math.max(0, Math.min(1, 1 - this.health() / 100)), stream: this.task() === 'glass' && !this.sv.cave, again: this.sv.cave };
  }

  caveDone(all: boolean) {
    if (!all || this.sv.cave) return;
    const [cx, cy] = this.ice.cave;
    if (!this.count('glass', cx, cy - CAVE_H - 20) && !this.pastTask('glass')) return;
    this.sv.cave = true;
    this.save();
  }

  /** What the power meter's screen shows: each site, built or not, and whether the diesel still runs. */
  powerSpec(): PowerSpec {
    const sv = this.sv;
    return { sites: sv.built.map((built, i) => ({ kind: this.isTurbine(i) ? 'turbine' : 'panel', built })), diesel: !sv.genOff };
  }

  /** How cold the thermometer by the station says it is now: it follows the weather. */
  private airTemp(): number {
    const T: Partial<Record<string, number>> = { sun: -8, partly: -10, cloudy: -11, fog: -12, snow: -14, wind: -16, storm: -19, rain: 1, heat: -2, smog: -10 };
    return T[this.wx ?? 'cloudy'] ?? -11;
  }

  photoSpec(): AgainSpec {
    return { again: this.sv.photo };
  }

  photoDone(all: boolean) {
    this.poked.set('photo', { t0: this.time, how: 'bounce' });
    if (!all || this.sv.photo) return;
    const [fx, fy] = this.ice.photo;
    if (!this.count('glass', fx, fy - PHOTO_H - 20) && !this.pastTask('glass')) return;
    this.sv.photo = true;
    this.cheer(fx, fy - PHOTO_H);
    this.save();
  }

  // ---------- the report ----------

  logbookSpec(): AgainSpec {
    return { again: this.sv.logbook };
  }

  /** The logbook screen closed: filled in, it is in your hands, to take to the radio. */
  logbookDone(ok: boolean) {
    if (!ok || this.sv.logbook) return;
    const [bx, by] = this.ice.board;
    if (!this.count('report', bx, by - BOARD_H - 20) && !this.pastTask('report')) return;
    this.sv.logbook = true;
    if (!this.s.carry && !this.sv.radio) {
      this.take('logbook', 'logboek', bx, by - 40);
      this.note(this.it.hints.toRadio ?? '');
    }
    this.save();
  }

  radioSpec(): RadioSpec {
    return { calls: [...this.sv.calls], again: this.sv.calls.every(Boolean) };
  }

  /** The radio screen closed: these islands heard the report. When the last one does, the job is done. */
  radioDone(calls: boolean[]) {
    const sv = this.sv;
    const before = sv.calls.every(Boolean);
    sv.calls = sv.calls.map((c, i) => c || !!calls[i]);
    const [rx, ry] = this.ice.radio;
    this.poked.set('radio', { t0: this.time, how: 'bounce' });
    if (before || !sv.calls.every(Boolean)) return this.save();
    this.cheer(rx, ry - RADIO_H);
    if (!this.count('report', rx, ry - RADIO_H - 20)) this.save();
  }

  // ---------- the snowman ----------

  /** It thaws: on a warm island it rains or the sun burns, and snow does not last. */
  private thaws(): boolean {
    return this.wx === 'rain' || this.wx === 'heat';
  }

  /** How far the snowman sags (0-1): not at all while it freezes, more the warmer the island is. */
  private melt = 0;
  private meltTold = false;
  private meltGoal(): number {
    return this.thaws() ? 0.45 + 0.55 * (1 - this.health() / 100) : 0;
  }

  /** The snowman sags slowly when it thaws and stands up again when it freezes: the first time you see it sag, you are told why. */
  private snowmanOn(dt: number) {
    const goal = this.meltGoal();
    this.melt += Math.sign(goal - this.melt) * Math.min(Math.abs(goal - this.melt), dt / MELT_T);
    if (!this.sv.snowman || this.meltTold || this.melt < 0.3 || (this.toast && this.toast.until > this.time)) return;
    const [x, y] = this.ice.snowman;
    if (dist(this.p.x, this.p.y, x, y) > 260) return;
    this.meltTold = true;
    this.note(this.it.hints.snowmanMelts ?? '');
  }

  snowmanSpec(): SnowmanSpec {
    return { man: this.sv.snowman, thaw: this.thaws() };
  }

  /** The building screen closed: what was built stands on the island. The first one earns a point. */
  snowmanDone(man: Snowman | null) {
    const made = validSnowman(man);
    if (!made) return;
    const [x, y] = this.ice.snowman;
    const first = !this.sv.snowman;
    this.sv.snowman = made;
    this.snowmanAt = this.time;
    this.burst(x, y - SNOWMAN_H * 0.5, 18, '#ffffff');
    if (first) this.earn(1, x, y - SNOWMAN_H - 10);
    this.note((this.thaws() ? this.it.hints.snowmanThaw : this.it.hints.snowmanBuilt) ?? '');
    this.save();
  }
  private snowmanAt = -99;

  /** The snowman on the island, or the heap of snow it is built from. Thawing, it sags into a puddle. */
  private drawSnowman(add: (x: number, y: number, draw: () => void) => void) {
    const [x, y] = this.ice.snowman;
    const ctx = this.ctx;
    const t = this.time;
    const man = this.sv.snowman;
    const img = (id: string) => this.imgs.get(id);
    const poke = this.poked.get('snowman');
    const q = poke ? Math.max(0, 1 - (t - poke.t0) / 0.4) : 0;
    add(x, y, () => {
      if (!man) {
        // A heap of snow with a ball rolled already, and a carrot waiting on top.
        ctx.fillStyle = 'rgba(20,40,60,.16)';
        ellipse(ctx, x, y, 44, 9);
        ctx.fill();
        drawSnowman(ctx, img, { balls: [0.95], parts: [] }, x - 12, y - 2, 20);
        drawSnowman(ctx, img, { balls: [0.55], parts: [{ art: 'pop-tak', x: 0.5, y: 0.75, w: 1.5, flip: true }, { art: 'pop-neus', x: 0.2, y: 1.15, w: 0.8 }] }, x + 22, y + 3, 20);
        return;
      }
      const m = this.melt;
      if (m > 0.02) {
        // Meltwater round its foot.
        ctx.fillStyle = `rgba(110,170,205,${0.5 * m})`;
        ellipse(ctx, x, y + 2, 26 + 30 * m, 6 + 8 * m);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(20,40,60,.18)';
      ellipse(ctx, x, y, man.balls[0] * SNOWMAN_U * 1.15, 6);
      ctx.fill();
      // Just built, it pops up; poked, it wobbles.
      const pop = this.pop(this.snowmanAt);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(q * Math.PI * 3) * 0.08 * q);
      ctx.scale(pop, pop);
      drawSnowman(ctx, img, man, 0, 0, SNOWMAN_U, m);
      ctx.restore();
      if (m > 0.25) {
        // Drips run off it.
        ctx.fillStyle = 'rgba(110,170,205,.85)';
        for (let i = 0; i < 3; i++) {
          const f = (t * 0.7 + i * 0.37) % 1;
          ellipse(ctx, x + (i - 1) * 15 + Math.sin(i * 7) * 4, y - 46 * (1 - m * 0.34) * (1 - f), 2.2, 3.4);
          ctx.fill();
        }
      }
    });
  }

  // ---------- skating ----------

  /** The lake ice: thicker the colder (healthier) the island is, but always just safe enough. */
  lakeSpec(): LakeSpec {
    return { cm: 12 + 2 * Math.floor(this.health() / 34), again: this.sv.lakeOk };
  }

  lakeDone(ok: boolean) {
    if (!ok || this.sv.lakeOk) return;
    const { x, y } = rinkPost(this.lake());
    this.sv.lakeOk = true;
    this.earn(1, x, y - 80);
    this.burst(this.lake().x, this.lake().y, 16, '#ffffff');
    this.note(this.it.hints.rink ?? '');
    this.skateJob();
    this.save();
  }

  /** The skating job counts what was done at the lake: the ice measured, a race won (also from before it came up). */
  private skateJob() {
    const j = this.jobOf('skate');
    if (j < 0 || this.active() !== j) return;
    const { x, y } = rinkPost(this.lake());
    const have = (this.sv.lakeOk ? 1 : 0) + (this.sv.won.some(Boolean) ? 1 : 0);
    while (this.active() === j && this.st.jobs[j][0] < have) this.count('skate', x, y - 80);
  }

  // ---------- the sled trail ----------

  /** Which way the sled faces on the trail's segment k: true when that part runs to the left (west). */
  private trailFlip(k: number): boolean {
    const t = this.ice.trail;
    const a = t[Math.min(k, t.length - 2)];
    const b = t[Math.min(k + 1, t.length - 1)];
    return b[0] < a[0];
  }

  /** The start flag of the sled ride: beside the head of the trail, on its far side. */
  private trailFlag(): P {
    const [x, y] = this.ice.trail[0];
    return [x - 40, y - 58];
  }

  /** The sled stands at the start of the trail, by the kennel. */
  private atTrailStart(): boolean {
    const [x, y] = this.ice.trail[0];
    return dist(this.sv.sled[0], this.sv.sled[1], x, y) < 140;
  }

  runSpec(): RunSpec {
    return { health: this.health(), best: this.sv.runBest, story: this.sv.runs === 0 };
  }

  /**
   * Back from the sled run. Ridden to the end: the sled, its team and you stand at the end of the trail by the
   * camp, which is the last step of the sled job; a better time than before earns a point. Stopped halfway:
   * everything stays at the kennel.
   */
  runDone(r: { finished: boolean; time: number }) {
    if (!r.finished) return;
    const sv = this.sv;
    const t = this.ice.trail;
    const [ex, ey] = t[t.length - 1];
    const before = sv.runBest;
    sv.runs += 1;
    if (before === null || r.time < before) sv.runBest = Math.round(r.time * 10) / 10;
    sv.sled = [ex, ey];
    sv.flip = this.trailFlip(t.length - 2);
    // You step off beside the sled, on the side facing you; the team stands in front of it.
    this.p.x = this.st.x = ex + (sv.flip ? 24 : -24);
    this.p.y = this.st.y = ey + 42;
    if (!this.walkable(this.p.x, this.p.y)) [this.p.x, this.p.y] = [ex, ey + 30];
    this.dogs.filter((d) => d.hitched).forEach((d, k) => {
      [d.x, d.y] = this.slot(k);
      [d.tx, d.ty] = [d.x, d.y];
      d.moving = false;
      d.flip = sv.flip;
    });
    this.hopAt = this.time;
    if (this.task() === 'sled' && sv.dogs >= this.ice.dogs) {
      if (this.count('sled', ex, ey - 90)) return;
    } else if (before !== null && r.time < before) this.earn(1, ex, ey - 90);
    this.save();
  }

  /**
   * The sled trail on the snow: a band of packed snow with the two grooves of the runners in it and paw
   * prints between them, from the kennel to the camp.
   */
  private drawTrail() {
    const ctx = this.ctx;
    const t = this.ice.trail;
    const line = (off: number) => {
      ctx.beginPath();
      // A soft curve through the points rather than straight bits.
      ctx.moveTo(t[0][0], t[0][1] + off);
      for (let k = 1; k < t.length - 1; k++) {
        const mx = (t[k][0] + t[k + 1][0]) / 2, my = (t[k][1] + t[k + 1][1]) / 2;
        ctx.quadraticCurveTo(t[k][0], t[k][1] + off, mx, my + off);
      }
      const last = t[t.length - 1];
      ctx.lineTo(last[0], last[1] + off);
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    line(0);
    ctx.strokeStyle = 'rgba(170, 196, 214, 0.45)';
    ctx.lineWidth = 46;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(120, 150, 175, 0.55)';
    ctx.lineWidth = 2.5;
    line(-8);
    ctx.stroke();
    line(8);
    ctx.stroke();
    // Paw prints down the middle, a little apart.
    ctx.fillStyle = 'rgba(120, 150, 175, 0.35)';
    for (let k = 0; k < t.length - 1; k++) {
      const [ax, ay] = t[k], [bx, by] = t[k + 1];
      const len = Math.hypot(bx - ax, by - ay);
      for (let d = 14; d < len; d += 26) {
        const q = d / len, side = Math.round(d / 26) % 2 ? 3 : -3;
        ctx.beginPath();
        ctx.ellipse(ax + (bx - ax) * q, ay + (by - ay) * q + side, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  raceSpec(): RaceSpec {
    const sv = this.sv;
    const first = sv.won.findIndex((w) => !w);
    return { race: first < 0 ? RACES - 1 : first, best: [...sv.best], health: this.health() };
  }

  /** Every race finished in one visit to the rink: a first win on a track earns two points, a better time one. */
  raceDone(results: RaceResult[]) {
    const sv = this.sv;
    const { x, y } = rinkPost(this.lake());
    for (const r of results) {
      if (r.race < 0 || r.race >= RACES) continue;
      const before = sv.best[r.race];
      if (before === null || r.time < before) {
        sv.best[r.race] = Math.round(r.time * 10) / 10;
        if (before !== null) this.earn(1, x, y - 80);
      }
      if (r.place !== 1 || sv.won[r.race]) continue;
      sv.won[r.race] = true;
      this.earn(2, x, y - 80);
    }
    this.skateJob();
    this.save();
  }

  /** The frozen lake, once measured, is painted as a skating track: under everything that stands. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    this.drawTrail();
    const lake = this.lake();
    if (this.sv.lakeOk && inView(lake.x, lake.y, Math.max(lake.rx, lake.ry))) drawRink(this.ctx, lake, true, false);
  }

  /** A turbine crate or a panel from the cargo, or the shore-power cable, gets a sum first now and then (see Engine.sumGate). */
  protected override pickupArt(a: Inter): string | null {
    const art = ({ crate: 'turbine-kist', panel: 'paneel', cable: 'stekker' } as Record<string, string>)[a.isle?.op ?? ''];
    if (!art) return super.pickupArt(a);
    return this.s.carry ? null : art;
  }

  /** What else a sum may count on IJseiland: the things you carry from the cargo and the post. */
  protected override sumThings(): string[] {
    return [...new Set([...super.sumThings(), 'turbine-kist', 'paneel', 'stekker', 'ijskern'])];
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const sv = this.sv;
    const H = this.it.hints;
    switch (act.op) {
      case 'harness': {
        const [x, y] = sv.sled;
        this.take('tuig', 'tuig', x, y - 24);
        if (sv.dogs === 0) this.note(H.harness ?? '');
        return;
      }
      case 'hitch': {
        const i = act.i!;
        const d = this.dogs[i];
        if (!d || d.hitched) return;
        this.face(d.x, d.y);
        this.putDown(`dog-${i}`, d.x, d.y - 24, () => {
          // The new dog goes to the back of the team: it takes the first free place in front of the sled.
          d.hitched = true;
          this.dogs.splice(i, 1);
          this.dogs.splice(sv.dogs, 0, d);
          sv.dogs += 1;
          // The buckle snaps shut, and the dog is glad to go.
          play('click');
          play('bark', { vol: 0.6, at: 0.12 });
          play('good');
          this.burst(d.x, d.y - 30, 8, '#ff6b5e');
          if (sv.dogs >= this.ice.dogs) this.note(H.ready ?? '');
          if (!this.count('sled', d.x, d.y - 50)) this.save();
        });
        return;
      }
      case 'full': {
        // Free hands needed: say what you hold, so you know what to take away first.
        const name = H[`hold-${this.holding() ?? ''}`];
        this.hopAt = this.time;
        return this.hint(name ? fmt(H.handsFull ?? '', { thing: name }) : this.handsFull());
      }
      case 'drive': {
        // A young animal in your arms rides along; anything else has to go somewhere first.
        if (this.s.carry && this.holding() === null && this.carried()?.kind !== 'sort') return this.hint(this.handsFull());
        this.driving = true;
        const [x, y] = sv.sled;
        this.p.x = x;
        this.p.y = y;
        this.heading = sv.flip ? Math.PI : 0;
        this.p.facing = 'side';
        this.hopAt = this.time;
        // Up onto the sled: the team barks, it wants to go.
        play('jump');
        play('bark', { vol: 0.6, at: 0.15 });
        play('bark', { vol: 0.45, rate: 1.15, at: 0.55 });
        this.teamBark = this.time + 4;
        if (this.task() === 'sled') this.note(H.toCamp ?? '');
        return;
      }
      case 'rerun': {
        // The team is fetched to the start of the trail, and off you go.
        const sv = this.sv;
        const [sx, sy] = this.ice.trail[0];
        sv.sled = [sx, sy];
        sv.flip = this.trailFlip(0);
        this.dogs.filter((d) => d.hitched).forEach((d, k) => {
          [d.x, d.y] = this.slot(k);
          [d.tx, d.ty] = [d.x, d.y];
          d.moving = false;
          d.flip = sv.flip;
        });
        this.face(sx, sy);
        play('jump');
        play('bark', { vol: 0.6, at: 0.15 });
        return this.onPlace('sledrun');
      }
      case 'trail': {
        if (this.s.carry && this.holding() === null && this.carried()?.kind !== 'sort') return this.hint(this.handsFull());
        const [x, y] = sv.sled;
        this.face(x, y);
        play('jump');
        play('bark', { vol: 0.6, at: 0.15 });
        play('bark', { vol: 0.45, rate: 1.15, at: 0.5 });
        return this.onPlace('sledrun');
      }
      case 'park':
        return this.park();
      case 'crate': {
        const [cx, cy] = this.ice.cargo;
        this.take('turbine', 'turbine-kist', cx - 40, cy - 24);
        return;
      }
      case 'panel': {
        const [cx, cy] = this.ice.cargo;
        this.take('panel', 'paneel', cx + 50, cy - 24);
        return;
      }
      case 'build': {
        const i = act.i!;
        const [x, y] = this.site(i);
        this.face(x, y);
        this.putDown(`site-${i}`, x, y - 10, () => {
          sv.built[i] = true;
          if (this.isTurbine(i)) this.risen.set(i, this.time);
          // It lands, is bolted down, and starts to give power (a turbine once it stands).
          const up = this.isTurbine(i) ? RISE : 0.5;
          play('thud');
          play('ratchet', { at: 0.15, dur: up - 0.25, vol: 0.7 });
          play('power-up', { at: up, vol: 0.7 });
          play('good');
          this.burst(x, y - 20, 10, '#ffffff');
          if (this.allBuilt()) this.note(H.allBuilt ?? '');
          if (!this.count('power', x, y - 80)) this.save();
        });
        return;
      }
      case 'nocore':
        return this.hint(H.noCore ?? '');
      case 'notyet':
        return this.hint(fmt(H.notYet ?? '', { n: sv.built.filter((b) => !b).length }));
      case 'genoff': {
        const [gx, gy] = this.ice.generator;
        sv.genOff = true;
        this.face(gx, gy);
        // The switch goes over and the engine runs down: after that it is quiet in the camp.
        play('clunk');
        play('power-down', { at: 0.08 });
        play('good');
        const prop = this.def.props.findIndex((q) => q.art === 'generator');
        if (prop >= 0) this.poked.set(`prop:${prop}`, { t0: this.time, how: 'shake' });
        this.burst(gx, gy - 60, 12, '#9aa3a8');
        if (!this.count('power', gx, gy - 100)) this.save();
        return;
      }
      case 'read': {
        const k = this.ice.stakes[act.i!];
        if (!k) return;
        this.face(k.x, k.y);
        this.stakeAt = act.i!;
        play('click');
        return this.onPlace('stake');
      }
      case 'board': {
        const [bx, by] = this.ice.board;
        this.face(bx, by);
        play('click');
        return this.onPlace('board');
      }
      case 'drill': {
        const [dx, dy] = this.ice.drill;
        this.face(dx, dy);
        this.coreMode = 'drill';
        play('clank', { vol: 0.7 });
        return this.onPlace('core');
      }
      case 'hut': {
        const [hx, hy] = this.ice.hut;
        this.face(hx, hy);
        play('door');
        return this.onPlace(this.hutMode());
      }
      case 'match': {
        const [px, py] = this.ice.post;
        this.face(px, py);
        play('click');
        return this.onPlace('match');
      }
      case 'cable': {
        const [px, py] = this.ice.post;
        this.face(px, py);
        this.take('cable', 'stekker', px, py - 40);
        this.note(H.toQuay ?? '');
        return;
      }
      case 'plug': {
        const [qx, qy] = this.ice.quay;
        this.face(qx, qy);
        this.putDown('quay', qx, qy - 20, () => {
          sv.shore = true;
          // The plug goes in and the ship's own engine runs down.
          play('plug');
          play('power-down', { at: 0.08, vol: 0.6 });
          play('win', { at: 0.6 });
          this.burst(this.ice.ship[0], this.ice.ship[1] - SHIP_H * 0.5, 14, '#ffd84a');
          this.note(H.plugged ?? '');
          if (!this.count('white', qx, qy - 60)) this.save();
        });
        return;
      }
      case 'broom': {
        const [px, py] = this.ice.post;
        this.face(px, py);
        this.take('broom', 'bezem', px, py - 40);
        this.note(H.toSoot ?? '');
        return;
      }
      case 'sweep': {
        const i = act.i!;
        const [x, y] = this.ice.soot[i];
        if (sv.soot[i] >= SWEEPS) return;
        this.face(x, y);
        sv.soot[i] += 1;
        play('sweep');
        if (sv.soot[i] >= SWEEPS) play('good');
        this.burst(x, y - 10, 8, sv.soot[i] >= SWEEPS ? '#ffffff' : '#55585e');
        if (sv.soot[i] < SWEEPS) return this.save();
        if (this.sootLeft() === 0) {
          // All clean: the broom goes back to the post.
          this.s.carry = null;
          this.note(H.swept ?? '');
        }
        if (!this.count('white', x, y - 50)) this.save();
        return;
      }
      case 'cave': {
        const [cx, cy] = this.ice.cave;
        this.face(cx, cy);
        // Into the cave: a step on the ice, and drips that echo.
        play('step-ice');
        play('drip', { at: 0.2 });
        play('drip', { at: 0.55, vol: 0.4, rate: 0.85 });
        return this.onPlace('cave');
      }
      case 'snowman': {
        const [x, y] = this.ice.snowman;
        this.face(x, y);
        this.poked.set('snowman', { t0: this.time, how: 'bounce' });
        play('tap');
        return this.onPlace('snowman');
      }
      case 'lake': {
        const { x, y } = rinkPost(this.lake());
        this.face(x, y);
        play('click');
        return this.onPlace('lake');
      }
      case 'skate': {
        const { x, y } = rinkPost(this.lake());
        this.face(x, y);
        play('tap');
        return this.onPlace('race');
      }
      case 'logbook': {
        const [bx, by] = this.ice.board;
        this.face(bx, by);
        play('page');
        return this.onPlace('logbook');
      }
      case 'deliver': {
        const [rx, ry] = this.ice.radio;
        this.face(rx, ry);
        this.putDown('radio', rx - 20, ry - RADIO_H * 0.5, () => {
          sv.radio = true;
          play('good');
          if (!this.count('report', rx, ry - RADIO_H - 20)) this.save();
          this.onPlace('radio');
        });
        return;
      }
      case 'radio': {
        const [rx, ry] = this.ice.radio;
        this.face(rx, ry);
        play('click');
        play('static', { at: 0.06 });
        return this.onPlace('radio');
      }
      case 'photo': {
        const [fx, fy] = this.ice.photo;
        this.face(fx, fy);
        play('page');
        return this.onPlace('thennow');
      }
      case 'freeze': {
        const [fx, fy] = this.ice.freezer;
        this.face(fx, fy);
        this.putDown('freezer', fx, fy - FREEZER_H * 0.7, () => {
          this.coreMode = 'look';
          // Into the freezer with it, and the lid shut.
          play('ice-clink');
          play('door-shut', { at: 0.15 });
          this.onPlace('core');
        });
        return;
      }
    }
    super.isleAct(a);
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (!this.driving) list.push({ x: this.sv.sled[0], y: this.sv.sled[1] - 6, r: 26 });
    this.sv.built.forEach((b, i) => {
      if (!b) return;
      const [x, y] = this.site(i);
      list.push({ x, y: y - 4, r: this.isTurbine(i) ? TURBINE_R : 24 });
    });
    this.ice.stakes.forEach((k) => list.push({ x: k.x, y: k.y - 4, r: 10 }));
    list.push({ x: this.ice.drill[0], y: this.ice.drill[1] - 4, r: 34 });
    list.push({ x: this.ice.freezer[0], y: this.ice.freezer[1] - 6, r: 34 });
    list.push({ x: this.ice.board[0], y: this.ice.board[1] - 4, r: 30 });
    list.push({ x: this.ice.hut[0], y: this.ice.hut[1] - 10, r: 62 });
    list.push({ x: this.ice.cave[0], y: this.ice.cave[1] - 10, r: 72 });
    list.push({ x: this.ice.photo[0], y: this.ice.photo[1] - 4, r: 34 });
    list.push({ x: this.ice.post[0], y: this.ice.post[1] - 4, r: 16 });
    list.push({ x: this.ice.radio[0], y: this.ice.radio[1] - 8, r: 40 });
    list.push({ x: this.ice.snowman[0], y: this.ice.snowman[1] - 4, r: 22 });
    return list;
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    const task = this.task();
    if (!task) return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const sv = this.sv;
    const hold = this.holding();
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    const n = this.ice.dogs;
    if (task === 'sled') {
      return { ...base, steps: [step(0, hold === 'tuig' || sv.dogs >= n), step(1, sv.dogs >= n, { n: sv.dogs, of: n }), step(2, false)] };
    }
    if (task === 'measure') {
      const ns = this.ice.stakes.length;
      return { ...base, steps: [step(0, sv.read.length > 0, { n: sv.read.length, of: ns }), step(1, sv.read.length >= ns, { n: sv.read.length, of: ns }), step(2, sv.posted)] };
    }
    if (task === 'core') {
      const nc = this.coresNeeded();
      return { ...base, steps: [step(0, hold === 'core' || sv.cores > 0), step(1, sv.cores > 0), step(2, sv.cores >= nc, { n: sv.cores, of: nc })] };
    }
    if (task === 'white') {
      const ns = this.ice.soot.length;
      const swept = ns - this.sootLeft();
      return { ...base, steps: [step(0, sv.albedo), step(1, sv.matched), step(2, sv.shore), step(3, swept >= ns, { n: swept, of: ns })] };
    }
    if (task === 'report') {
      const nc = sv.calls.filter(Boolean).length;
      return { ...base, steps: [step(0, sv.logbook), step(1, sv.radio), step(2, nc >= sv.calls.length, { n: nc, of: sv.calls.length })] };
    }
    if (task === 'skate') {
      return { ...base, steps: [step(0, sv.lakeOk), step(1, sv.won.some(Boolean))] };
    }
    if (task === 'glass') {
      return { ...base, steps: [step(0, sv.glass >= 1), step(1, sv.glass >= 2), step(2, sv.cave), step(3, sv.photo)] };
    }
    const nt = this.ice.turbines.length;
    const np = this.ice.panels.length;
    return {
      ...base,
      steps: [step(0, this.builtOf(true) >= nt, { n: this.builtOf(true), of: nt }), step(1, this.builtOf(false) >= np, { n: this.builtOf(false), of: np }), step(2, sv.genOff)],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if (!task) return super.target();
    const sv = this.sv;
    const hold = this.holding();
    const near = (spots: P[]) => spots.reduce((a, b) => (dist(this.p.x, this.p.y, a[0], a[1]) <= dist(this.p.x, this.p.y, b[0], b[1]) ? a : b));
    if (task === 'sled') {
      if (this.driving) return { x: this.ice.camp[0], y: this.ice.camp[1], h: 120, wide: true };
      if (hold === 'tuig') {
        const free = this.dogs.filter((d) => !d.hitched).map((d): P => [d.x, d.y]);
        if (free.length) {
          const [x, y] = near(free);
          return { x, y, h: DOG_H };
        }
      }
      return { x: sv.sled[0], y: sv.sled[1], h: SLED_H };
    }
    if (task === 'measure') {
      const open = this.ice.stakes.filter((_, i) => !sv.read.includes(i)).map((k): P => [k.x, k.y]);
      if (open.length) {
        const [x, y] = near(open);
        return { x, y, h: STAKE_H };
      }
      return { x: this.ice.board[0], y: this.ice.board[1], h: BOARD_H };
    }
    if (task === 'core') {
      if (hold === 'core') return { x: this.ice.freezer[0], y: this.ice.freezer[1], h: FREEZER_H };
      return { x: this.ice.drill[0], y: this.ice.drill[1], h: DRILL_H };
    }
    if (task === 'white') {
      if (hold === 'cable') return { x: this.ice.ship[0], y: this.ice.ship[1], h: SHIP_H * 0.6 };
      if (hold === 'broom') {
        const open = this.ice.soot.filter((_, i) => sv.soot[i] < SWEEPS);
        if (open.length) {
          const [x, y] = near(open);
          return { x, y, h: 30 };
        }
      }
      if (!sv.albedo) return { x: this.ice.hut[0], y: this.ice.hut[1], h: HUT_H };
      return { x: this.ice.post[0], y: this.ice.post[1], h: POST_H };
    }
    if (task === 'report') {
      if (!sv.logbook) return { x: this.ice.board[0], y: this.ice.board[1], h: BOARD_H };
      return { x: this.ice.radio[0], y: this.ice.radio[1], h: RADIO_H };
    }
    if (task === 'skate') {
      const { x, y } = rinkPost(this.lake());
      return { x, y, h: 70 };
    }
    if (task === 'glass') {
      if (sv.glass < 2) return { x: this.ice.hut[0], y: this.ice.hut[1], h: HUT_H };
      if (!sv.cave) return { x: this.ice.cave[0], y: this.ice.cave[1], h: CAVE_H };
      return { x: this.ice.photo[0], y: this.ice.photo[1], h: PHOTO_H };
    }
    if (hold === 'turbine' || hold === 'panel') {
      const open = sv.built.map((b, i) => i).filter((i) => !sv.built[i] && this.isTurbine(i) === (hold === 'turbine')).map((i) => this.site(i));
      if (open.length) {
        const [x, y] = near(open);
        return { x, y, h: 60 };
      }
    }
    if (this.allBuilt()) return { x: this.ice.generator[0], y: this.ice.generator[1], h: 90 };
    return { x: this.ice.cargo[0], y: this.ice.cargo[1], h: 60, wide: true };
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    if (this.driving) this.park();
    super.debugJob(to);
    if (to === 'points') return;
    const past = (task: IceTask) => to > this.jobOf(task);
    this.sv.dogs = past('sled') ? this.ice.dogs : 0;
    const end = this.ice.trail.length - 1;
    this.sv.sled = past('sled') ? [...this.ice.trail[end]] : [...this.ice.sled];
    this.sv.flip = this.trailFlip(past('sled') ? end - 1 : 0);
    this.sv.built = this.sv.built.map(() => past('power'));
    this.sv.genOff = past('power');
    this.sv.read = past('measure') ? this.ice.stakes.map((_, i) => i) : [];
    this.sv.posted = past('measure');
    this.sv.cores = past('core') ? this.coresNeeded() : 0;
    this.sv.albedo = this.sv.matched = this.sv.shore = past('white');
    this.sv.soot = this.ice.soot.map(() => (past('white') ? SWEEPS : 0));
    this.sv.glass = past('glass') ? 2 : 0;
    this.sv.cave = this.sv.photo = past('glass');
    this.sv.lakeOk = past('skate');
    this.sv.won = this.sv.won.map((w, i) => (i === 0 ? past('skate') : w && past('skate')));
    this.sv.logbook = this.sv.radio = past('report');
    this.sv.calls = this.sv.calls.map(() => past('report'));
    this.risen.clear();
    this.placeDogs();
    this.save();
  }

  // ---------- the sea ice ----------

  /**
   * How big a floe should be: small while the island is sick, full once it is healthy. The floes far out
   * melt first and come back last. Sun and heat nibble at them; snow lets them grow a little.
   */
  private wantSize(i: number, h: number): number {
    const out = i / Math.max(1, this.ice.floes.length - 1);
    let q = Math.min(1, Math.max(0, h * 1.3 - out * 0.3));
    if (this.wx === 'heat') q -= 0.12;
    else if (this.wx === 'sun') q -= 0.05;
    else if (this.wx === 'snow') q += 0.05;
    return FLOE_MIN + (FLOE_MAX - FLOE_MIN) * Math.min(1, Math.max(0, q));
  }

  /**
   * How far (x, y) lies inside floe i: below 1 is on it. It follows the floe's own corners as they are drawn,
   * so where two floes touch you can step from one onto the other. `pad` makes the floe that much smaller.
   */
  private onFloe(i: number, x: number, y: number, pad: number): number {
    const f: Floe = this.ice.floes[i];
    const dx = x - f.x;
    const dy = (y - f.y) / FLAT;
    const edge = this.reach(i, Math.atan2(dy, dx)) * FLOE_WALK - pad;
    if (edge <= 0) return 2;
    return Math.hypot(dx, dy) / edge;
  }

  /** How far out the drawn edge of floe i is in direction a (seen from straight above, so before flattening). */
  private reach(i: number, a: number): number {
    const shape = this.shapes[i];
    // Between which two corners the direction lies.
    const turn = ((a / (Math.PI * 2)) * shape.length + shape.length) % shape.length;
    const n = Math.floor(turn);
    const k = shape[n] + (shape[(n + 1) % shape.length] - shape[n]) * (turn - n);
    return this.ice.floes[i].r * this.size[i] * k;
  }

  /**
   * Which floes touch: their drawn edges meet (or all but) on the line between them. Where they only just
   * touch, the ice where they overlap is a thin sliver; a bridge makes it a path as wide as a child.
   */
  private findBridges() {
    const F = this.ice.floes;
    this.bridges = [];
    for (let i = 0; i < F.length; i++) {
      for (let j = i + 1; j < F.length; j++) {
        const dx = F[j].x - F[i].x;
        const dy = (F[j].y - F[i].y) / FLAT;
        const a = Math.atan2(dy, dx);
        if (this.reach(i, a) + this.reach(j, a + Math.PI) >= Math.hypot(dx, dy) - BRIDGE_GAP) {
          this.bridges.push({ floes: [i, j], ax: F[i].x, ay: F[i].y, bx: F[j].x, by: F[j].y });
        }
      }
      // To the shore: the way where the land comes nearest to the floe's edge, a little way onto the land.
      let best = -1;
      let bestGap = BRIDGE_GAP;
      this.landDist[i].forEach((d, n) => {
        const gap = d - this.reach(i, (n / LAND_DIRS) * Math.PI * 2);
        if (gap <= bestGap) {
          bestGap = gap;
          best = n;
        }
      });
      if (best >= 0) {
        const a = (best / LAND_DIRS) * Math.PI * 2;
        const d = this.landDist[i][best] + 16;
        this.bridges.push({ floes: [i], ax: F[i].x, ay: F[i].y, bx: F[i].x + Math.cos(a) * d, by: F[i].y + Math.sin(a) * d * FLAT });
      }
    }
  }

  /** How far the shore is from the middle of each floe, in every direction: measured once, as the land stays put. */
  private measureLand() {
    this.landDist = this.ice.floes.map((f) =>
      Array.from({ length: LAND_DIRS }, (_, n) => {
        const a = (n / LAND_DIRS) * Math.PI * 2;
        for (let d = f.r * 0.3; d < f.r * 1.9; d += 4) {
          if (super.walkable(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * FLAT)) return d;
        }
        return Infinity;
      }),
    );
  }

  /** The bridge (x, y) is on, or -1. */
  private bridgeAt(x: number, y: number): number {
    return this.bridges.findIndex((b) => {
      const dx = b.bx - b.ax;
      const dy = (b.by - b.ay) / FLAT;
      const len = Math.hypot(dx, dy);
      const px = x - b.ax;
      const py = (y - b.ay) / FLAT;
      const along = (px * dx + py * dy) / len;
      const across = Math.abs(px * dy - py * dx) / len;
      return along > 0 && along < len && across < BRIDGE_W;
    });
  }

  /** The floe at (x, y), or -1. */
  private floeAt(x: number, y: number, pad: number): number {
    return this.ice.floes.findIndex((_, i) => this.onFloe(i, x, y, pad) < 1);
  }

  /** You can walk out onto the floes, as long as they are big enough to touch the shore and each other. */
  protected override walkable(x: number, y: number): boolean {
    return super.walkable(x, y) || this.floeAt(x, y, 6) >= 0 || this.bridgeAt(x, y) >= 0;
  }

  /** Over the water between two floes you are in the air: jumping across. */
  private overGap(x: number, y: number): boolean {
    return !super.walkable(x, y) && this.floeAt(x, y, 0) < 0 && this.bridgeAt(x, y) >= 0;
  }

  protected override playerLift(): number {
    return this.jump;
  }

  private floesOn(dt: number) {
    const h = this.shown / 100;
    const under = this.floeAt(this.p.x, this.p.y, 0);
    // Stepping onto a floe rocks it.
    if (under !== this.under) {
      if (under >= 0) this.dip[under] = this.time;
      // The water sloshes round it (not when the game opens with you standing on one).
      if (under >= 0 && this.time > 0.5) play('slosh', { vol: 0.4 });
      this.under = under;
    }
    // Neither does the floe you stand on shrink away under your feet, nor the two you are crossing between.
    const keep = new Set<number>(under >= 0 ? [under] : this.bridges[this.bridgeAt(this.p.x, this.p.y)]?.floes ?? []);
    // While you are out on the ice (or left the sled there) no floe shrinks at all: the way back stays.
    const [sx, sy] = this.sv.sled;
    const out = under >= 0 || this.bridgeAt(this.p.x, this.p.y) >= 0 || (!this.driving && this.floeAt(sx, sy, 0) >= 0);
    this.ice.floes.forEach((_, i) => {
      const want = this.wantSize(i, h);
      const now = this.size[i];
      if (want < now && (out || keep.has(i))) return;
      this.size[i] = now + Math.sign(want - now) * Math.min(Math.abs(want - now), FLOE_RATE * dt);
    });
    this.findBridges();
  }

  /** How high floe i floats right now: it bobs on the swell, and rocks when somebody steps on it. */
  private bob(i: number): number {
    const d = this.time - this.dip[i];
    const rock = d >= 0 && d < DIP ? Math.sin(d * 9) * 5 * (1 - d / DIP) : 0;
    return Math.sin(this.time * 0.9 + i * 1.7) * 1.5 + rock;
  }

  private splash(x: number, y: number, big = 1) {
    this.splashes.push({ x, y, t0: this.time, big });
    this.sfx('splash', x, y, 800, { vol: Math.min(1, big) });
  }

  // ---------- the seals ----------

  /** The floe a seal lies on: the one it left while it is still on its way into the water. */
  private sealFloe(sl: Seal): number {
    return sl.stage === 0 ? sl.floe : sl.from;
  }

  /** Where on the map a seal on its floe is. */
  private sealAt(sl: Seal, ox = sl.ox, oy = sl.oy, i = this.sealFloe(sl)): [number, number] {
    const f = this.ice.floes[i];
    const rx = f.r * this.size[i];
    return [f.x + ox * rx, f.y + oy * rx * FLAT + this.bob(i)];
  }

  /** A seal can lie on floe i if it is big enough and the bear is not on it. */
  private safeFloe(i: number): boolean {
    return i >= 0 && this.size[i] >= SEAL_SIZE && this.bear.floe !== i;
  }

  /** ... and there is room for one more seal there. */
  private sealRoom(i: number, me: Seal): boolean {
    return this.safeFloe(i) && this.seals.filter((o) => o !== me && !o.gone && o.floe === i).length < SEALS_PER_FLOE;
  }

  /** A free place to lie on floe i, not on top of another seal. */
  private freeSpot(i: number, me: Seal): [number, number] {
    let best: [number, number] = [0, 0];
    for (let n = 0; n < 8; n++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.5;
      best = [Math.cos(a) * r, Math.sin(a) * r];
      const clear = this.seals.every((o) => o === me || o.gone || o.floe !== i || Math.hypot(o.tx - best[0], o.ty - best[1]) > 0.4);
      if (clear) break;
    }
    return best;
  }

  /** A point on the top edge of floe i, at angle a. */
  private edge(i: number, a: number): [number, number] {
    const f = this.ice.floes[i];
    const rx = f.r * this.size[i] * 0.88;
    return [f.x + Math.cos(a) * rx, f.y + Math.sin(a) * rx * FLAT + this.bob(i)];
  }

  /** The water just off floe i at angle a: out past its edge and below its side, where a seal goes in or comes up. */
  private offEdge(i: number, a: number): [number, number] {
    const f = this.ice.floes[i];
    const r = this.reach(i, a) * 1.12;
    return [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * FLAT + 16];
  }

  /** Where a diving seal is under water, from q = 0 (just gone in) to 1 (coming up). */
  private underAt(sl: Seal, q: number): [number, number] {
    const [x1, y1] = this.offEdge(sl.from, sl.a1);
    const [x2, y2] = this.offEdge(sl.floe, sl.a2);
    let cx: number;
    let cy: number;
    if (sl.from === sl.floe) {
      // A loop out in front of its own floe.
      const f = this.ice.floes[sl.from];
      const mid = (sl.a1 + sl.a2) / 2;
      const r = f.r * this.size[sl.from] * 1.75;
      cx = f.x + Math.cos(mid) * r;
      cy = f.y + Math.sin(mid) * r * FLAT + 16;
    } else {
      // Across to another floe, curving through the open water in front.
      cx = (x1 + x2) / 2;
      cy = Math.max(y1, y2) + 70;
    }
    const u = 1 - q;
    return [u * u * x1 + 2 * u * q * cx + q * q * x2, u * u * y1 + 2 * u * q * cy + q * q * y2];
  }

  /** Coming up on the front half of a floe, where you can see it. */
  private frontAngle(a: number): number {
    return Math.sin(a) > 0.2 ? a : Math.cos(a) >= 0 ? 0.5 : Math.PI - 0.5;
  }

  /**
   * Into the water: off to another floe with room, or a loop and back to its own. With nowhere to go it swims
   * out to sea, and comes back once a floe has room again.
   */
  private dive(sl: Seal | undefined, delay = 0) {
    if (!sl || sl.gone || sl.stage !== 0) return;
    const from = sl.floe;
    const A = this.ice.floes[from];
    const others = this.ice.floes
      .map((_, i) => i)
      .filter((i) => i !== from && this.sealRoom(i, sl))
      .sort((i, j) => dist(A.x, A.y, this.ice.floes[i].x, this.ice.floes[i].y) - dist(A.x, A.y, this.ice.floes[j].x, this.ice.floes[j].y));
    const stay = this.safeFloe(from);
    let to = -1;
    if (others.length && (!stay || Math.random() < 0.65)) to = others[Math.floor(Math.random() * Math.min(3, others.length))];
    else if (stay) to = from;
    sl.from = from;
    sl.floe = to;
    sl.t0 = this.time + delay;
    sl.stage = 1;
    sl.moving = false;
    sl.fish = Math.random() < 0.45;
    if (to === from) {
      const side = sl.ox >= 0 ? 1 : -1;
      sl.a1 = side > 0 ? 0.25 : Math.PI - 0.25;
      sl.a2 = Math.PI / 2 + side * 0.5;
      sl.under = DIVE_UNDER;
    } else if (to >= 0) {
      const B = this.ice.floes[to];
      sl.a1 = Math.atan2((B.y - A.y) / FLAT, B.x - A.x);
      sl.a2 = this.frontAngle(Math.atan2((A.y - B.y) / FLAT, A.x - B.x));
      const [x1, y1] = this.edge(from, sl.a1);
      const [x2, y2] = this.edge(to, sl.a2);
      sl.under = Math.min(5, Math.max(2.2, dist(x1, y1, x2, y2) / 110));
    } else {
      sl.a1 = sl.ox >= 0 ? 0.25 : Math.PI - 0.25;
    }
    if (to >= 0) [sl.tx, sl.ty] = this.freeSpot(to, sl);
  }

  /** A seal on its floe humps along to another spot now and then, in little pushes. */
  private shuffle(sl: Seal, k: number, dt: number) {
    const f = this.ice.floes[sl.floe];
    const rx = f.r * this.size[sl.floe];
    const dx = (sl.tx - sl.ox) * rx;
    const dy = (sl.ty - sl.oy) * rx * FLAT;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      sl.moving = false;
      sl.wait -= dt;
      if (sl.wait <= 0) {
        [sl.tx, sl.ty] = this.freeSpot(sl.floe, sl);
        sl.wait = 3 + Math.random() * 6;
      }
      return;
    }
    sl.moving = true;
    const push = 0.3 + Math.abs(Math.sin(this.time * 5 + k)) * 1.4;
    const step = Math.min(d, SEAL_WALK * push * dt);
    sl.ox += (dx / d) * (step / rx);
    sl.oy += (dy / d) * (step / (rx * FLAT));
    if (Math.abs(dx) > 1) sl.right = dx > 0;
  }

  /**
   * The seals live by themselves: they hump about, go for a swim now and then, and get off a floe that has
   * grown too small or that the bear climbs onto. The splashes come as they go in and come back out.
   */
  private sealsOn(dt: number) {
    this.seals.forEach((sl, k) => {
      if (sl.gone) {
        if (this.time < sl.next) return;
        const room = this.ice.floes.map((_, i) => i).filter((i) => this.sealRoom(i, sl));
        if (room.length === 0) {
          sl.next = this.time + 5;
          return;
        }
        // Back from the sea: it pops up at the front of a floe with room.
        const to = room[Math.floor(Math.random() * room.length)];
        Object.assign(sl, { gone: false, from: to, floe: to, a2: Math.PI / 2 + (Math.random() - 0.5), under: 0, stage: 2, t0: this.time - DIVE_SLIDE, fish: Math.random() < 0.45 });
        [sl.tx, sl.ty] = this.freeSpot(to, sl);
        return;
      }
      const d = this.time - sl.t0;
      if (sl.stage === 0 && k === this.bear.hunt) {
        // The seal the bear is stalking lies dozing: it has not seen it coming.
        sl.moving = false;
      } else if (sl.stage === 0) {
        if (!this.safeFloe(sl.floe) || this.time > sl.next) this.dive(sl);
        else this.shuffle(sl, k, dt);
      } else if (sl.stage === 1 && d >= SPLASH_IN) {
        const [x, y] = this.offEdge(sl.from, sl.a1);
        this.splash(x, y, 1.2);
        if (sl.floe < 0) {
          sl.gone = true;
          sl.stage = 0;
          sl.next = this.time + 8 + Math.random() * 8;
        } else sl.stage = 2;
      } else if (sl.stage === 2 && d >= DIVE_SLIDE + sl.under) {
        const [x, y] = this.offEdge(sl.floe, sl.a2);
        this.splash(x, y);
        sl.stage = 3;
      } else if (sl.stage === 3 && d >= DIVE_SLIDE + sl.under + DIVE_UP + DIVE_CLIMB) {
        sl.stage = 0;
        sl.ox = sl.tx;
        sl.oy = sl.ty;
        sl.wait = 3 + Math.random() * 4;
        sl.next = this.time + 20 + Math.random() * 40;
        if (sl.fish) sl.fishUntil = this.time + 3;
      }
    });
  }

  /** Draws a sprite standing in the water: `sink` is the part of it under the surface at y, which hides it. */
  private dunk(art: string, x: number, y: number, h: number, sink: number, o: { flip?: boolean; rot?: number } = {}, wake = 0) {
    const ctx = this.ctx;
    if (sink <= 0) {
      this.sprite(art, x, y, h, o);
      return;
    }
    const img = this.imgs.get(art);
    const w = img?.naturalWidth ? (h * img.naturalWidth) / img.naturalHeight : h;
    const t = this.time;
    // The water line wobbles a little, so it never looks cut off with a ruler.
    const line = (top: boolean) => {
      ctx.beginPath();
      const left = x - w;
      const right = x + w;
      ctx.moveTo(left, y);
      for (let k = 0; k <= 12; k++) {
        const px = left + ((right - left) * k) / 12;
        ctx.lineTo(px, y + Math.sin(t * 4 + k * 1.3) * 1.5);
      }
      ctx.lineTo(right, top ? y - h * 3 : y + h);
      ctx.lineTo(left, top ? y - h * 3 : y + h);
      ctx.closePath();
    };
    // Under the surface the rest of it shows faintly through the water...
    ctx.save();
    line(false);
    ctx.clip();
    this.sprite(art, x, y + h * sink, h, { ...o, shadow: false, alpha: 0.22 });
    ctx.restore();
    // ...above it, all of it.
    ctx.save();
    line(true);
    ctx.clip();
    this.sprite(art, x, y + h * sink, h, { ...o, shadow: false });
    ctx.restore();
    // A ring of ripples hugging it, one spreading out, and a wake behind when it swims.
    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 2.5;
    ellipse(ctx, x, y + 1, w * 0.42, w * 0.1);
    ctx.stroke();
    const q = (t * 0.7) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - q)})`;
    ellipse(ctx, x, y + 1, w * (0.42 + q * 0.3), w * (0.1 + q * 0.07));
    ctx.stroke();
    if (wake) {
      ctx.strokeStyle = 'rgba(255,255,255,.6)';
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x - wake * w * 0.35, y + side * w * 0.06);
        ctx.lineTo(x - wake * w * 0.85, y + side * w * 0.16);
        ctx.stroke();
      }
    }
  }

  /** A fish held crosswise in a seal's mouth. The seal looks left unless flipped. */
  private sealFish(x: number, y: number, h: number, flip: boolean) {
    const dir = flip ? 1 : -1;
    this.sprite('vis', x + dir * h * 0.3, y - h * 0.47, h * 0.4, { flip: !flip, shadow: false });
  }

  /** Under water: the dark shape of a swimming seal, and the bubbles it leaves behind. Drawn under the floes. */
  private drawUnder() {
    const ctx = this.ctx;
    this.seals.forEach((sl) => {
      if (sl.gone || sl.stage !== 2 || sl.under <= 0) return;
      const q = (this.time - sl.t0 - DIVE_SLIDE) / sl.under;
      if (q < 0 || q > 1) return;
      const [x, y] = this.underAt(sl, q);
      const [px, py] = this.underAt(sl, Math.max(0, q - 0.02));
      // It fades in as it goes deeper, and out again as it comes up.
      const deep = Math.min(1, Math.min(q, 1 - q) * 6);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(y - py, x - px));
      ctx.fillStyle = `rgba(20,55,85,${0.5 * deep})`;
      ellipse(ctx, 0, 0, 24, 8);
      ctx.fill();
      ellipse(ctx, -24, 0, 7, 5);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 1.8;
      for (let n = 1; n <= 6; n++) {
        const qn = q - n * (0.11 / sl.under);
        if (qn < 0) break;
        const [bx, by] = this.underAt(sl, qn);
        const wig = Math.sin(this.time * 6 + n) * 2;
        ctx.globalAlpha = 1 - n / 7;
        ellipse(ctx, bx + wig, by - n * 1.5, 2 + n * 0.5, 2 + n * 0.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    });
  }

  /** A seal on its floe, or on its way into the water and back out. */
  private drawSeal(sl: Seal, k: number, add: (x: number, y: number, draw: () => void) => void) {
    if (sl.gone) return;
    const t = this.time;
    const d = sl.stage === 0 ? -1 : t - sl.t0;
    if (d < 0) {
      const [x, y] = this.sealAt(sl);
      const w = this.wob(`seal:${k}`);
      if (sl.moving) {
        // Humping along on its belly: the picture of a seal on the move, bobbing with each push.
        const hump = Math.abs(Math.sin(t * 5 + k)) * 4;
        add(x, y, () => this.sprite('zeehond-loopt', x, y, SEAL_H * 0.95, { flip: !sl.right, lift: hump + w.lift, squash: 1 - hump * 0.01 }));
        return;
      }
      const h = SEAL_H * (1 + Math.sin(t * 1.3 + k) * 0.02);
      add(x, y, () => {
        this.sprite('zeehond', x, y, h, { flip: sl.right, lift: w.lift, scale: w.scale });
        if (t < sl.fishUntil) this.sealFish(x, y - w.lift, h, sl.right);
      });
      return;
    }
    if (d < DIVE_SLIDE) {
      // Sliding to the edge on its belly, nose first, then off it into the water.
      const [rx, ry] = this.sealAt(sl);
      const [ex, ey] = this.edge(sl.from, sl.a1);
      const [wx, wy] = this.offEdge(sl.from, sl.a1);
      const e = Math.min(1, d / SPLASH_IN) ** 2;
      const off = d < SPLASH_IN ? 0 : Math.min(1, (d - SPLASH_IN) / (DIVE_SLIDE - SPLASH_IN));
      const x = rx + (ex - rx) * e + (wx - ex) * off;
      const y = ry + (ey - ry) * e + (wy - ey) * off;
      const right = ex > rx;
      const sink = off;
      add(x, y, () => this.dunk('zeehond', x, y, SEAL_H, sink, { flip: right, rot: (right ? 1 : -1) * e * 0.6 }));
      return;
    }
    if (sl.stage < 3) return;
    // Up in the water off the floe's edge, then onto the ice there, then to its spot.
    const [ux, uy] = this.offEdge(sl.floe, sl.a2);
    const [ex, ey] = this.edge(sl.floe, sl.a2);
    const [rx, ry] = this.sealAt(sl, sl.tx, sl.ty, sl.floe);
    const right = rx > ux;
    const up = d - DIVE_SLIDE - sl.under;
    if (up < DIVE_UP) {
      // Its head pops up in front of the floe.
      const q = up / DIVE_UP;
      const sink = 1 - Math.sin((q * Math.PI) / 2) * 0.55;
      add(ux, uy, () => {
        this.dunk('zeehond', ux, uy, SEAL_H, sink, { flip: right });
        if (sl.fish) {
          this.ctx.save();
          this.ctx.beginPath();
          this.ctx.rect(ux - SEAL_H * 2, uy - SEAL_H * 2, SEAL_H * 4, SEAL_H * 2 - 1);
          this.ctx.clip();
          this.sealFish(ux, uy + SEAL_H * sink, SEAL_H, right);
          this.ctx.restore();
        }
      });
      return;
    }
    // And climbs out: a hop up onto the edge, then a shuffle to its spot.
    const q = Math.min(1, (up - DIVE_UP) / DIVE_CLIMB);
    let x: number;
    let y: number;
    let lift = 0;
    let sink = 0;
    if (q < 0.5) {
      const kq = q / 0.5;
      x = ux + (ex - ux) * kq;
      y = uy + (ey - uy) * kq;
      lift = Math.sin(kq * Math.PI) * 16;
      sink = 0.45 * (1 - kq);
    } else {
      const kq = (q - 0.5) / 0.5;
      x = ex + (rx - ex) * kq;
      y = ey + (ry - ey) * kq;
    }
    add(x, y, () => {
      if (sink > 0) this.dunk('zeehond', x, y - lift, SEAL_H, sink, { flip: right });
      else this.sprite('zeehond', x, y, SEAL_H, { flip: right, lift });
      if (sl.fish && sink <= 0) this.sealFish(x, y - lift, SEAL_H, right);
    });
  }

  // ---------- the polar bear ----------

  /** Where the bear wants to be: on a big floe, out hunting; or on land when the ice is too small. */
  private bearSpot(away = -1): [number, number] {
    const big = this.ice.floes.map((_, i) => i).filter((i) => this.size[i] >= BEAR_SIZE && i !== away);
    if (big.length === 0) {
      const [x, y] = this.ice.bearLand;
      return [x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 70];
    }
    // Mostly its own floe, now and then another one.
    const i = big.includes(this.ice.bearFloe) && away < 0 && Math.random() < 0.4 ? this.ice.bearFloe : big[Math.floor(Math.random() * big.length)];
    const f = this.ice.floes[i];
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * f.r * this.size[i] * 0.45;
    return [f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * FLAT];
  }

  private bearOn(dt: number) {
    const b = this.bear;
    const here = this.floeAt(b.x, b.y, 0);
    const ground = here >= 0 || super.walkable(b.x, b.y) || this.bridgeAt(b.x, b.y) >= 0;
    // In the water it swims: slower, and only its head shows.
    b.swim += ((ground ? 0 : 1) - b.swim) * Math.min(1, dt * 4);
    b.floe = here;
    // In and out of the water with a big splash.
    if (b.wet === ground) {
      b.wet = !ground;
      this.splash(b.x, b.y, 1.5);
    }
    if (this.hunting(here, ground)) return;
    // Poked: off to another floe, if there is one big enough.
    if (this.bearGo && this.time > this.bearGo) {
      this.bearGo = 0;
      b.hunt = -1;
      if (here >= 0 && this.ice.floes.some((_, i) => i !== here && this.size[i] >= BEAR_SIZE)) {
        [b.tx, b.ty] = this.bearSpot(here);
        b.wait = 4 + Math.random() * 4;
      }
    }
    // Its floe got too small: off to find another (or to land).
    const tooSmall = here >= 0 && this.size[here] < BEAR_SIZE;
    const d = Math.hypot(b.tx - b.x, b.ty - b.y);
    b.moving = d >= 4;
    if (d < 4) {
      b.wait -= dt;
      // Standing still it keeps watch: now and then it turns to look the other way.
      if (this.time > b.nextLook) {
        b.flip = !b.flip;
        b.nextLook = this.time + 1.5 + Math.random() * 3;
      }
      if (b.wait > 0 && !tooSmall) return;
      [b.tx, b.ty] = this.bearSpot();
      b.wait = 2 + Math.random() * 4;
      return;
    }
    // Sneaking up on a seal on its own floe, it goes slowly.
    const stalk = b.hunt >= 0 && here >= 0 && here === this.seals[b.hunt]?.floe;
    const v = (ground ? BEAR_WALK * (stalk ? 0.55 : 1) : BEAR_SWIM) * dt;
    const step = Math.min(v, d);
    b.x += ((b.tx - b.x) / d) * step;
    b.y += ((b.ty - b.y) / d) * step;
    if (Math.abs(b.tx - b.x) > 2) b.flip = b.tx < b.x;
  }

  /**
   * The hunt. Now and then, standing on the ice, the bear picks a seal on a floe it can walk on and stalks it;
   * close enough, it pounces. Then it either has it (and sits down to eat) or the seal is gone into the water.
   * With too little ice there is no hunting at all: that is why a polar bear needs the sea ice.
   * Returns true while the hunt decides what the bear does.
   */
  private hunting(here: number, ground: boolean): boolean {
    const b = this.bear;
    const t = this.time;
    if (t < b.eatUntil) {
      b.moving = false;
      return true;
    }
    if (b.pounce >= 0) {
      b.moving = false;
      const sl = this.seals[b.hunt];
      const q = (t - b.pounce) / BEAR_POUNCE;
      if (!sl || sl.gone) {
        b.pounce = -1;
        b.hunt = -1;
        return false;
      }
      const [sx, sy] = this.sealAt(sl);
      if (q < 1) {
        b.x = b.px + (sx - b.px) * q;
        b.y = b.py + (sy - b.py) * q;
        return true;
      }
      b.pounce = -1;
      b.hunt = -1;
      b.nextHunt = t + 35 + Math.random() * 40;
      [b.tx, b.ty] = [b.x, b.y];
      b.wait = 2;
      const near = dist(this.p.x, this.p.y, sx, sy) < 650;
      this.burst(sx, sy - 20, 12, '#ffffff');
      if (Math.random() < BEAR_CATCH) {
        sl.gone = true;
        sl.stage = 0;
        sl.next = t + SEAL_BACK + Math.random() * 30;
        b.eatUntil = t + BEAR_EAT;
        this.sfx('munch', sx, sy, 800);
        if (near) this.note(this.it.hints.caught ?? '');
      } else {
        // Missed: the seal is off into the water, and away to another floe.
        this.dive(sl);
        if (near) this.note(this.it.hints.missed ?? '');
      }
      return true;
    }
    if (b.hunt >= 0) {
      const sl = this.seals[b.hunt];
      // The seal swam off, or its floe got too small to walk on: never mind.
      if (!sl || sl.gone || sl.stage !== 0 || this.size[sl.floe] < BEAR_SIZE) {
        b.hunt = -1;
        b.nextHunt = t + 10;
        return false;
      }
      const [sx, sy] = this.sealAt(sl);
      [b.tx, b.ty] = [sx + (b.x < sx ? -10 : 10), sy];
      if (ground && here === sl.floe && dist(b.x, b.y, sx, sy) < BEAR_STRIKE) {
        b.pounce = t;
        b.px = b.x;
        b.py = b.y;
        b.flip = sx < b.x;
        this.sfx('growl', b.x, b.y, 800);
      }
      return false;
    }
    // Time to hunt: the nearest seal on a floe big enough to walk on.
    if (t > b.nextHunt && ground && b.swim < 0.05) {
      const prey = this.seals
        .map((sl, k) => ({ sl, k }))
        .filter(({ sl }) => !sl.gone && sl.stage === 0 && this.size[sl.floe] >= BEAR_SIZE)
        .map(({ sl, k }) => ({ k, d: dist(b.x, b.y, ...this.sealAt(sl)) }))
        .filter((o) => o.d < 700)
        .sort((m, n) => m.d - n.d)[0];
      if (prey) b.hunt = prey.k;
      else b.nextHunt = t + 8;
    }
    return false;
  }

  protected override ambient(dt: number) {
    super.ambient(dt);
    this.floesOn(dt);
    // Up into the air over the water between two floes, and down again on the other side.
    const air = this.overGap(this.p.x, this.p.y);
    if (air && this.jump < 1) play('jump', { vol: 0.8 });
    // ...and the landing on the ice.
    if (!air && this.inAir) play('step-ice', { vol: 1.6 });
    this.inAir = air;
    this.jump += ((air ? JUMP_H : 0) - this.jump) * Math.min(1, dt * 16);
    if (this.jump < 0.5 && !air) this.jump = 0;
    this.bearOn(dt);
    this.sealsOn(dt);
    this.snowmanOn(dt);
    this.splashes = this.splashes.filter((m) => this.time - m.t0 < SPLASH_T);
    this.dogsOn(dt);
    const sv = this.sv;
    if (this.driving) {
      sv.sled = [this.p.x, this.p.y];
      sv.flip = Math.cos(this.heading) < 0;
      // The sled stays on land and ice: at the pier you climb off.
      const pier = this.g.pier;
      if (this.p.y > pier.y - 40 && Math.abs(this.p.x - (pier.x + pier.w / 2)) < pier.w) {
        this.p.y = pier.y - 41;
        this.park();
      }
      // Arrived at the camp with the whole team.
      const [cx, cy] = this.ice.camp;
      if (this.task() === 'sled' && sv.dogs >= this.ice.dogs && dist(this.p.x, this.p.y, cx, cy) < 230) this.count('sled', this.p.x, this.p.y - 90);
    }
    // Skated before the job came up: it counts as soon as it is the job at hand.
    if (this.task() === 'skate') this.skateJob();
    // The old diesel rattles, louder the nearer you come, until it is switched off: then the camp is quiet.
    if (!sv.genOff) holdSound('diesel', this.hears(this.ice.generator[0], this.ice.generator[1], 900));
    // The old diesel puffs dark smoke until it is switched off.
    if (!sv.genOff && this.time > this.nextPuff) {
      const [gx, gy] = this.ice.generator;
      this.smoke.push({ x: gx + 22, y: gy - 78, t0: this.time });
      this.nextPuff = this.time + 0.45;
    }
    this.smoke = this.smoke.filter((m) => this.time - m.t0 < 2.6);
    // The ship's diesel runs in the harbour too, until it is plugged in to shore power.
    if (!sv.shore) holdSound('ship', this.hears(this.ice.ship[0], this.ice.ship[1], 900));
    if (!sv.shore && this.time > this.nextShipPuff) {
      const [sx, sy] = this.ice.ship;
      // The funnel: at the back of the ship, near the top of its drawing.
      this.shipSmoke.push({ x: sx - SHIP_H * 0.39, y: sy - SHIP_H * 0.42 + this.shipBob(), t0: this.time });
      this.nextShipPuff = this.time + 0.5;
    }
    this.shipSmoke = this.shipSmoke.filter((m) => this.time - m.t0 < 3.2);
    // An ice core out of the freezer melts: it drips, faster and faster, until it is gone.
    if (this.holding() === 'core') {
      // The youngest get more time to carry the core to the freezer.
      const left = 1 - (this.time - this.coreAt) / (CORE_MELT * patience());
      if (left <= 0) {
        this.s.carry = null;
        play('splash', { vol: 0.4 });
        this.hint(this.it.hints.melted ?? '');
        this.save();
      } else if (this.time > this.nextDrip) {
        this.drips.push({ x: this.p.x + (Math.random() - 0.5) * 26, y: this.p.y - 62, t0: this.time });
        this.nextDrip = this.time + 0.25 + left * 0.9;
        play('drip', { vol: 0.5 });
      }
    }
    this.drips = this.drips.filter((m) => this.time - m.t0 < 0.6);
  }

  // ---------- drawing ----------

  /** The floes lie on the sea, under everything else: drawn right after the waves. */
  protected override drawSea(t: number, h: number, inView: (x: number, y: number, pad?: number) => boolean) {
    super.drawSea(t, h, inView);
    const ctx = this.ctx;
    this.drawUnder();
    this.ice.floes.forEach((f, i) => {
      if (!inView(f.x, f.y, f.r * 1.2)) return;
      const s = this.size[i];
      const shape = this.shapes[i];
      // It bobs a little on the swell.
      const bob = this.bob(i);
      const outline = (rx: number, dy: number) => {
        ctx.beginPath();
        shape.forEach((k, n) => {
          const a = (n / shape.length) * Math.PI * 2;
          const x = f.x + Math.cos(a) * rx * k;
          const y = f.y + dy + Math.sin(a) * rx * k * FLAT;
          if (n === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      };
      const rx = f.r * s;
      // The dark water right around it, the side of the ice, and its top.
      ctx.fillStyle = 'rgba(20,60,90,.22)';
      ellipse(ctx, f.x, f.y + 10, rx * 1.08, rx * FLAT * 1.08 + 4);
      ctx.fill();
      ctx.lineJoin = 'round';
      outline(rx, 9 + bob);
      ctx.fillStyle = mix('#8fa4ae', '#8fcbea', h);
      ctx.fill();
      outline(rx, bob);
      ctx.fillStyle = mix('#cfd9dd', '#ffffff', h);
      ctx.fill();
      ctx.strokeStyle = mix('#a9bac2', '#bfe3f6', h);
      ctx.lineWidth = 3;
      ctx.stroke();
      // A shine on top.
      ctx.fillStyle = `rgba(255,255,255,${0.35 + h * 0.4})`;
      ellipse(ctx, f.x - rx * 0.25, f.y + bob - rx * FLAT * 0.3, rx * 0.32, rx * FLAT * 0.16);
      ctx.fill();
      // A small floe is cracking up: dark cracks across it, and puddles of meltwater on top.
      if (s < 0.7) {
        const q = Math.min(1, (0.7 - s) / 0.3);
        ctx.strokeStyle = `rgba(70,100,120,${0.35 + q * 0.4})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(f.x - rx * 0.5, f.y + bob - rx * FLAT * 0.1);
        ctx.lineTo(f.x - rx * 0.1, f.y + bob + rx * FLAT * 0.15);
        ctx.lineTo(f.x + rx * 0.15, f.y + bob - rx * FLAT * 0.2);
        ctx.lineTo(f.x + rx * 0.55, f.y + bob + rx * FLAT * 0.05);
        ctx.stroke();
        ctx.fillStyle = `rgba(90,150,185,${0.25 + q * 0.35})`;
        ellipse(ctx, f.x + rx * 0.2, f.y + bob + rx * FLAT * 0.3, rx * 0.2 * q + 4, rx * FLAT * 0.12 * q + 2);
        ctx.fill();
      }
    });
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const t = this.time;
    const h = this.shown / 100;
    this.seals.forEach((sl, k) => this.drawSeal(sl, k, add));
    this.splashes.forEach((m) => add(m.x, m.y + 2, () => this.drawSplash(m.x, m.y, (t - m.t0) / SPLASH_T, h, m.big)));
    this.drawCamp(add, pulse);
    const b = this.bear;
    // Stranded on land without ice it sits, sad; after a catch it sits and eats. Otherwise it is up on all fours.
    const sad = b.floe < 0 && b.swim < 0.5 && !this.ice.floes.some((_, i) => this.size[i] >= BEAR_SIZE);
    const eating = t < b.eatUntil;
    const walkH = BEAR_H * 0.85;
    add(b.x, b.y, () => {
      if (b.swim < 0.05) {
        const w = this.wob('bear');
        if (sad || eating) {
          // Eating: it bends over its catch now and then, with a happy face.
          const munch = eating ? Math.max(0, Math.sin(t * 7)) * 0.04 : 0;
          this.sprite(sad ? 'polarbear-sad' : 'polarbear-happy', b.x, b.y, BEAR_H, { flip: b.flip, lift: w.lift, scale: w.scale, squash: 1 - munch });
          return;
        }
        if (b.pounce >= 0) {
          // The pounce: a leap up and forward, front paws first.
          const q = Math.min(1, (t - b.pounce) / BEAR_POUNCE);
          this.sprite('polarbear-loopt', b.x, b.y, walkH, { flip: b.flip, lift: Math.sin(q * Math.PI) * 34, rot: (b.flip ? 1 : -1) * Math.sin(q * Math.PI) * 0.25 });
          return;
        }
        const stalking = b.hunt >= 0 && b.floe >= 0 && b.floe === this.seals[b.hunt]?.floe;
        if (b.moving) {
          // Walking on all fours, its body rocking with each step; stalking, it creeps low and slow.
          const pace = stalking ? 3 : 6;
          this.sprite('polarbear-loopt', b.x, b.y, walkH, {
            flip: b.flip, lift: Math.abs(Math.sin(t * pace)) * (stalking ? 1 : 2.5) + w.lift, rot: Math.sin(t * pace) * 0.03, squash: stalking ? 0.88 : 1,
          });
          return;
        }
        // Standing on watch: breathing, and sniffing the air with its nose up now and then.
        const sniff = Math.max(0, Math.sin(t * 1.3)) ** 6;
        this.sprite('polarbear-loopt', b.x, b.y, walkH, {
          flip: b.flip, lift: w.lift, scale: w.scale * (1 + Math.sin(t * 2) * 0.012),
          rot: (b.flip ? 1 : -1) * (sniff * 0.08 + Math.sin(t * 9) * sniff * 0.015), squash: stalking ? 0.88 : 1,
        });
        return;
      }
      // Swimming: its head and back above the water, the rest faint below, a wake behind it.
      const dir = b.flip ? -1 : 1;
      this.dunk('polarbear-loopt', b.x, b.y, walkH, 0.48 * b.swim, { flip: b.flip }, b.moving ? dir : 0);
    });
  }

  /** The camp: the parked sled and its dogs, the crates from the ship, turbines and panels, smoke and the meter. */
  private drawCamp(add: (x: number, y: number, draw: () => void) => void, pulse: number) {
    const ctx = this.ctx;
    const t = this.time;
    const sv = this.sv;
    const hold = this.holding();

    // The dogs that are not running in front of you.
    this.dogs.forEach((d, i) => {
      if (d.hitched && this.driving) return;
      // A dog in harness that runs to its place runs; once there, it waits in its own way.
      add(d.x, d.y, () => this.drawDog(d, d.x, d.y, d.flip, d.hitched && d.moving, i));
    });
    this.drawBreath(add);
    if (!this.driving) {
      const [x, y] = sv.sled;
      add(x, y, () => {
        this.drawLine(x, y, sv.flip);
        // A dog that jumps in its harness gives the sled a little tug.
        const tug = this.dogs.some((d) => d.hitched && t - d.hopAt < HOP) ? Math.sin(t * 40) * 1.5 : 0;
        this.sprite('hondenslee', x + tug, y, SLED_H, { flip: sv.flip });
        // The harnesses wait on the sled until every dog has one.
        if (sv.dogs < this.ice.dogs && hold !== 'tuig') this.sprite('tuig', x + (sv.flip ? 8 : -8), y - SLED_H * 0.42, 26, { shadow: false });
      });
    }

    // What the ship brought: a crate per wind turbine and the solar panels still to set up.
    const [cx, cy] = this.ice.cargo;
    for (let k = 0; k < this.waiting(true); k++) {
      const x = cx - 40 - k * 16;
      const y = cy + k * 10;
      add(x, y, () => this.sprite('turbine-kist', x, y, 56));
    }
    for (let k = 0; k < this.waiting(false); k++) {
      const x = cx + 50 + k * 16;
      const y = cy + k * 10;
      const w = this.wob(`loose-panel:${k}`);
      add(x, y, () => this.sprite('paneel', x, y, 52, { scale: w.scale }));
    }

    // The sites: built ones stand; while you carry the right thing the free ones light up.
    sv.built.forEach((b, i) => {
      const [x, y] = this.site(i);
      const turbine = this.isTurbine(i);
      if (!b) {
        if (hold !== (turbine ? 'turbine' : 'panel')) return;
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = `rgba(255,255,255,${0.6 + pulse * 0.35})`;
        ctx.lineWidth = 4;
        ellipse(ctx, x, y, 30 + pulse * 4, 11 + pulse * 1.5);
        ctx.stroke();
        ctx.restore();
        return;
      }
      if (turbine) {
        // It goes up part by part: pole, dynamo, blades. Then it turns, faster in the wind.
        const since = this.risen.get(i);
        const going = since === undefined ? 1 : (t - since) / RISE;
        const stage = going < 0 ? 0 : Math.min(3, 1 + Math.floor(going * 3));
        add(x, y, () => drawMill(ctx, x, y, stage, t * (this.wx === 'wind' || this.wx === 'storm' ? 1.8 : 1) + i * 0.7 + this.wob(`mill:${i}`).spin, going >= 1));
      } else {
        const w = this.wob(`panel:${i}`);
        add(x, y, () => this.sprite('paneel', x, y, PANEL_H, { scale: w.scale }));
      }
    });

    // Smoke from the diesel, rising and spreading.
    const [gx, gy] = this.ice.generator;
    add(gx, gy + 1, () => {
      for (const m of this.smoke) {
        const q = (t - m.t0) / 2.6;
        ctx.fillStyle = `rgba(70,72,78,${0.42 * (1 - q)})`;
        ellipse(ctx, m.x + q * 26 + Math.sin(q * 5) * 6, m.y - q * 70, 10 + q * 22, 8 + q * 16);
        ctx.fill();
      }
    });

    // The power meter by the station: one lamp for the diesel, one for each turbine and panel.
    const [mx, my] = this.ice.meter;
    add(mx, my, () => this.drawMeter(mx, my));
    this.drawThermo(add);
    this.drawSnowman(add);
    this.drawScience(add);
    this.drawHarbour(add);
    // The flags round the skating track, standing up among the other things.
    if (this.sv.lakeOk) for (const f of rinkFlags(this.lake())) add(f.x, f.y, () => this.sprite('racevlag', f.x, f.y, 34, { shadow: false }));
    const [fx, fy] = this.trailFlag();
    add(fx, fy, () => this.sprite('racevlag', fx, fy, 70));
    const { x: px, y: py } = rinkPost(this.lake());
    add(px, py, () => this.sprite(this.sv.lakeOk ? 'racevlag' : 'smeltpaal', px, py, this.sv.lakeOk ? 70 : 60));
  }

  private shipBob(): number {
    return Math.sin(this.time * 0.9) * 3;
  }

  /** The experiment hut, the ice cave, the photo wall, and the harbour: the ship, the post, the cable and the soot. */
  private drawHarbour(add: (x: number, y: number, draw: () => void) => void) {
    const ctx = this.ctx;
    const t = this.time;
    const sv = this.sv;
    const bounce = (key: string) => {
      const poke = this.poked.get(key);
      const q = poke ? Math.max(0, 1 - (t - poke.t0) / 0.4) : 0;
      return 1 - Math.sin(q * Math.PI) * 0.05;
    };
    const [hx, hy] = this.ice.hut;
    add(hx, hy, () => this.sprite('proefhut', hx, hy, HUT_H, { squash: bounce('hut') }));
    const [cx, cy] = this.ice.cave;
    add(cx, cy, () => this.sprite('ijsgrot', cx, cy, CAVE_H));
    const [fx, fy] = this.ice.photo;
    add(fx, fy, () => this.sprite('fotobord', fx, fy, PHOTO_H, { squash: bounce('photo') }));
    // The radio post; its light blinks once the report is on its way, and the logbook lies on the table.
    const [rx, ry] = this.ice.radio;
    add(rx, ry, () => {
      this.sprite('radiopost', rx, ry, RADIO_H, { squash: bounce('radio') });
      if (sv.radio) this.sprite('logboek', rx - 22, ry - RADIO_H * 0.42, 26);
      if (this.reachedTask('report') && Math.sin(t * 4) > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 90, 70, 0.45)';
        ctx.beginPath();
        ctx.arc(rx + RADIO_H * 0.39, ry - RADIO_H * 0.93, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    // The soot lies flat on the snow: drawn before what stands near it. Each sweep takes half of it away.
    this.ice.soot.forEach(([x, y], i) => {
      const left = 1 - sv.soot[i] / SWEEPS;
      if (left <= 0) return;
      add(x, y - 60, () => {
        ctx.save();
        ctx.globalAlpha = 0.35 + left * 0.65;
        this.sprite('roet', x, y + SOOT_H * 0.35, SOOT_H * (0.7 + left * 0.3), { shadow: false });
        ctx.restore();
      });
    });

    const [sx, sy] = this.ice.ship;
    const bob = this.shipBob();
    add(sx, sy, () => this.sprite('vrachtschip', sx, sy + bob, SHIP_H, { shadow: false }));
    add(sx, sy + 1, () => {
      for (const m of this.shipSmoke) {
        const q = (t - m.t0) / 3.2;
        ctx.fillStyle = `rgba(52,54,60,${0.5 * (1 - q)})`;
        ellipse(ctx, m.x - q * 40 + Math.sin(q * 5) * 8, m.y - q * 90, 12 + q * 26, 9 + q * 18);
        ctx.fill();
      }
    });
    const [px, py] = this.ice.post;
    add(px, py, () => {
      this.sprite('walstroom', px, py, POST_H);
      // The cable: from the post to the ship once it is plugged in, or to your hands while you carry it.
      const to: P | null = sv.shore ? [sx + SHIP_H * 0.1, sy - SHIP_H * 0.22 + bob] : this.holding() === 'cable' ? [this.p.x, this.p.y - 40] : null;
      if (!to) return;
      const ax = px + 6;
      const ay = py - POST_H * 0.5;
      const sag = Math.min(80, Math.hypot(to[0] - ax, to[1] - ay) * 0.25);
      ctx.strokeStyle = '#26272b';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + to[0]) / 2, Math.max(ay, to[1]) + sag, to[0], to[1]);
      ctx.stroke();
      // Power flows: little yellow sparks run along it.
      if (!sv.shore) return;
      ctx.fillStyle = '#ffd84a';
      for (let k = 0; k < 3; k++) {
        const q = (t * 0.5 + k / 3) % 1;
        const mx = (ax + to[0]) / 2;
        const my = Math.max(ay, to[1]) + sag;
        const x = (1 - q) ** 2 * ax + 2 * (1 - q) * q * mx + q * q * to[0];
        const y = (1 - q) ** 2 * ay + 2 * (1 - q) * q * my + q * q * to[1];
        ellipse(ctx, x, y, 3.5, 3.5);
        ctx.fill();
      }
    });
  }

  /** The melt stakes on the glacier, the ice drill, the freezer and the board; and drips from a melting core. */
  private drawScience(add: (x: number, y: number, draw: () => void) => void) {
    const ctx = this.ctx;
    const t = this.time;
    const sv = this.sv;
    const on = this.reachedTask('measure');
    this.ice.stakes.forEach((k, i) => {
      add(k.x, k.y, () => {
        this.sprite('smeltpaal', k.x, k.y, STAKE_H, { flip: i % 2 === 1 });
        // A tick on the ones you read.
        if (!on) return;
        if (sv.read.includes(i)) this.drawTick(k.x + 16, k.y - STAKE_H - 6, 0);
      });
    });
    const [dx, dy] = this.ice.drill;
    add(dx, dy, () => this.sprite('ijsboor', dx, dy, DRILL_H));
    // The cores you drilled lie in the freezer: its lid shows how many.
    const [fx, fy] = this.ice.freezer;
    add(fx, fy, () => {
      this.sprite('vriezer', fx, fy, FREEZER_H);
      for (let k = 0; k < sv.cores; k++) {
        ctx.fillStyle = '#bfe3f6';
        ellipse(ctx, fx - 18 + k * 18, fy - FREEZER_H - 6, 6, 6);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
    const [bx, by] = this.ice.board;
    add(bx, by, () => {
      const poke = this.poked.get('board');
      const q = poke ? Math.max(0, 1 - (t - poke.t0) / 0.4) : 0;
      this.sprite('meetbord', bx, by, BOARD_H, { squash: 1 - Math.sin(q * Math.PI) * 0.05 });
      // The notes you hung up: small papers on the white sheet, a little crooked, each with a pin.
      if (!sv.posted) return;
      const w = BOARD_H * 0.11;
      ['#ffe27a', '#ffc49a', '#bfe9a0', '#ffe27a', '#bfe3f6'].forEach((c, k) => {
        const row = k < 3 ? 0 : 1;
        const col = row === 0 ? k - 1 : k - 3.5;
        const x = bx + col * BOARD_H * 0.15;
        const y = by - BOARD_H * (row === 0 ? 0.6 : 0.44);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(((k * 37) % 11 - 5) * 0.025);
        ctx.fillStyle = c;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.fillRect(-w / 2, -w / 2, w, w * 0.9);
        ctx.strokeRect(-w / 2, -w / 2, w, w * 0.9);
        // A few scribbled lines: what you read.
        ctx.strokeStyle = 'rgba(31,51,80,.45)';
        ctx.lineWidth = 1;
        for (let l = 0; l < 2; l++) {
          ctx.beginPath();
          ctx.moveTo(-w * 0.32, -w * 0.08 + l * w * 0.22);
          ctx.lineTo(w * (0.3 - l * 0.12), -w * 0.08 + l * w * 0.22);
          ctx.stroke();
        }
        ctx.fillStyle = '#e1574a';
        ellipse(ctx, 0, -w * 0.42, 2.4, 2.4);
        ctx.fill();
        ctx.restore();
      });
    });
    if (this.drips.length) {
      add(this.p.x, this.p.y + 2, () => {
        ctx.fillStyle = '#8fd0f5';
        for (const m of this.drips) {
          const q = (t - m.t0) / 0.6;
          ellipse(ctx, m.x, m.y + q * 58, 3, 4.5);
          ctx.fill();
        }
      });
    }
  }

  /** The thermometer's reading on a little tag beside it: it counts towards the weather's temperature, a degree at a time. */
  private shownTemp: number | null = null;
  private tempStep = 0;
  private drawThermo(add: (x: number, y: number, draw: () => void) => void) {
    const prop = this.def.props.find((q) => q.art === 'thermometer');
    if (!prop) return;
    const ctx = this.ctx;
    const t = this.time;
    const goal = this.airTemp();
    if (this.shownTemp === null) this.shownTemp = goal;
    else if (this.shownTemp !== goal && t - this.tempStep > 0.35) {
      this.shownTemp += Math.sign(goal - this.shownTemp);
      this.tempStep = t;
    }
    const v = this.shownTemp;
    const ticking = v !== goal;
    const x = prop.x + 34;
    const y = prop.y - prop.h * 0.62 + Math.sin(t * 1.6) * 1.5;
    add(prop.x, prop.y + 1, () => {
      ctx.save();
      ctx.translate(x, y);
      const pop = ticking ? 1 + Math.sin(t * 18) * 0.04 : 1;
      ctx.scale(pop, pop);
      const label = `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}°`;
      ctx.font = "700 17px 'Fredoka Variable', 'Nunito Variable', system-ui, sans-serif";
      const w = ctx.measureText(label).width + 16;
      // A little pointer to the thermometer, then the tag: blue when it freezes, red when it thaws.
      ctx.fillStyle = v > 0 ? '#ff6b5e' : '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(2, -6);
      ctx.lineTo(2, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(1, -13, w, 26, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = v > 0 ? '#ffffff' : '#2f7fc1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 1 + w / 2, 1);
      ctx.restore();
      // Frost glitters on the glass in the cold.
      if (v <= -10) {
        for (let k = 0; k < 3; k++) {
          const q = (t * 0.5 + k / 3) % 1;
          const a = Math.sin(q * Math.PI);
          ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`;
          const sx = prop.x + (k - 1) * 12;
          const sy = prop.y - prop.h * (0.25 + k * 0.22);
          ctx.beginPath();
          ctx.arc(sx, sy, 1.5 + a * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  private drawMeter(x: number, y: number) {
    const ctx = this.ctx;
    const sv = this.sv;
    const t = this.time;
    const n = sv.built.length + 1;
    const w = n * 16 + 14;
    const clean = sv.built.filter(Boolean).length;
    const poke = this.poked.get('meter');
    const q = poke ? Math.max(0, 1 - (t - poke.t0) / 0.4) : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, 0, 0, 16, 5);
    ctx.fill();
    ctx.scale(1 + Math.sin(q * Math.PI) * 0.06, 1 - Math.sin(q * Math.PI) * 0.06);
    ctx.fillStyle = '#6b7580';
    ctx.fillRect(-3, -62, 6, 62);
    // Power runs up the pole: little sparks, more of them the more is clean.
    const sparks = (sv.genOff ? 0 : 1) + clean;
    for (let k = 0; k < Math.min(sparks, 4); k++) {
      const p = (t * 0.9 + k / Math.min(sparks, 4)) % 1;
      ctx.fillStyle = clean > 0 ? `rgba(255,210,63,${1 - p * 0.6})` : `rgba(160,130,90,${1 - p * 0.6})`;
      ctx.beginPath();
      ctx.arc(Math.sin(p * 12 + k) * 1.5, -p * 58, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#f4f7f9';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -92, w, 34, 8);
    ctx.fill();
    ctx.stroke();
    // A lightning bolt on top, so it reads as power. It glows, and now and then jumps, once clean power comes in.
    const jump = clean > 0 && (t * 0.7) % 3 < 0.25 ? -Math.sin(((t * 0.7) % 3) / 0.25 * Math.PI) * 5 : 0;
    if (clean > 0) {
      ctx.fillStyle = `rgba(255,210,63,${0.25 + Math.sin(t * 3) * 0.12})`;
      ctx.beginPath();
      ctx.arc(0, -100 + jump, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(0, jump);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-4, -112);
    ctx.lineTo(6, -112);
    ctx.lineTo(1, -103);
    ctx.lineTo(8, -103);
    ctx.lineTo(-5, -88);
    ctx.lineTo(-1, -99);
    ctx.lineTo(-8, -99);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    for (let k = 0; k < n; k++) {
      const lx = -w / 2 + 15 + k * 16;
      const on = k === 0 ? !sv.genOff : sv.built[k - 1];
      const colour = k === 0 ? (on ? '#8a6d4a' : '#c9cfd4') : on ? '#3fbf63' : '#c9cfd4';
      // The clean lamps glow in a wave that runs along the row.
      if (on && k > 0) {
        const wave = 0.5 + Math.sin(t * 4 - k * 0.8) * 0.5;
        ctx.fillStyle = `rgba(63,191,99,${0.18 + wave * 0.22})`;
        ctx.beginPath();
        ctx.arc(lx, -75, 8 + wave * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(lx, -75, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      // The diesel lamp puffs a tiny cloud of smoke.
      if (on && k === 0) {
        const p = (t * 0.6) % 1;
        ctx.fillStyle = `rgba(90,90,96,${0.4 * (1 - p)})`;
        ctx.beginPath();
        ctx.arc(lx + p * 4, -84 - p * 16, 2.5 + p * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Draws one dog: running, walking, or whatever it does while it waits (standing, sitting, a jump, a shake). */
  private drawDog(d: Dog, x: number, y: number, flip: boolean, running: boolean, k: number) {
    const t = this.time;
    if (running) {
      const lift = Math.abs(Math.sin(this.rideDist * 0.09 + k * 1.3)) * 5;
      this.sprite('sledehond-tuig', x, y, DOG_H, { flip, lift });
      return;
    }
    if (d.moving && !d.hitched) {
      this.sprite('sledehond', x, y, DOG_H, { flip: d.flip, lift: Math.abs(Math.sin(t * 9 + k)) * 4 });
      return;
    }
    const art = d.hitched ? (d.sit ? 'sledehond-tuig-zit' : 'sledehond-tuig-staan') : d.sit ? 'sledehond-zit' : 'sledehond';
    const hop = (t - d.hopAt) / HOP;
    const lift = hop >= 0 && hop < 1 ? 4 * hop * (1 - hop) * 18 : 0;
    const shake = (t - d.shakeAt) / SHAKE;
    const rot = shake >= 0 && shake < 1 ? Math.sin(shake * Math.PI * 9) * 0.09 * (1 - shake) : 0;
    // Breathing: the body rises and falls a little.
    const squash = 1 + Math.sin(t * 3.2 + k * 1.7) * 0.018 - (hop >= 0 && hop < 0.15 ? 0.08 : 0);
    this.sprite(art, x, y, DOG_H * (d.sit ? 1.08 : 1), { flip: t < d.lookUntil ? !flip : flip, lift, rot, squash });
    if (shake >= 0 && shake < 0.6 && Math.random() < 0.35) this.burst(x, y - DOG_H * 0.6, 1, '#ffffff');
  }

  /** Steam from the dogs' noses, and their barks. */
  private drawBreath(add: (x: number, y: number, draw: () => void) => void) {
    const ctx = this.ctx;
    const t = this.time;
    for (const b of this.breath) {
      add(b.x, b.y + DOG_H, () => {
        const q = (t - b.t0) / 1.4;
        ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - q)})`;
        ellipse(ctx, b.x + q * 10, b.y - q * 16, 4 + q * 9, 3 + q * 6);
        ctx.fill();
      });
    }
    const woof = this.it.hints.woof ?? 'Woef!';
    // One bark at a time on screen, so they don't pile up.
    const bark = this.barks[this.barks.length - 1];
    if (bark) {
      const d = bark.dog;
      const at = this.driving && d.hitched ? this.team(this.p.x, this.p.y)[this.dogs.indexOf(d)] ?? d : d;
      add(at.x, at.y + 200, () => this.bubble(woof, at.x, at.y - DOG_H - 22));
    }
  }

  /** The rope from the front of the sled to the dogs in front of it. */
  private drawLine(x: number, y: number, flip: boolean) {
    const ctx = this.ctx;
    const team = this.dogs.filter((d) => d.hitched);
    if (!team.length) return;
    const dir = flip ? -1 : 1;
    const fx = x + dir * this.sledW() * 0.46;
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    team.forEach((d, k) => this.rope(fx, y - 10, d.x - dir * 14, d.y - DOG_H * 0.42 - (this.time - d.hopAt < HOP ? 10 : 0), k, false));
    ctx.stroke();
  }

  /** One rope to a dog: taut while the team runs, sagging and swaying a little while it waits. */
  private rope(ax: number, ay: number, bx: number, by: number, k: number, taut: boolean) {
    const sag = taut ? 0 : 7 + Math.sin(this.time * 2.2 + k * 1.3) * 3;
    this.ctx.moveTo(ax, ay);
    this.ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by);
  }

  /** On the sled: you stand on the back of the runners, the dogs run in front. */
  protected override drawRider(x: number, gy: number, held?: () => void) {
    if (!this.driving) return super.drawRider(x, gy, held);
    const ctx = this.ctx;
    const t = this.time;
    const flip = Math.cos(this.heading) < 0;
    const dir = flip ? -1 : 1;
    const team = this.team(x, gy);
    const moving = this.p.moving;
    const dogs = this.dogs.filter((d) => d.hitched);
    const dog = (d: { x: number; y: number; flip: boolean }, k: number) => this.drawDog(dogs[k], d.x, d.y, d.flip, moving, k);
    // Dogs further up the screen than the sled are behind it.
    team.forEach((d, k) => d.y < gy - 2 && dog(d, k));
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    team.forEach((d, k) => this.rope(x + dir * this.sledW() * 0.46, gy - 10, d.x - (d.flip ? -14 : 14), d.y - DOG_H * 0.42, k, moving));
    ctx.stroke();
    const w = this.sledW();
    const bump = moving ? Math.sin(this.rideDist * 0.1) * 1.2 : 0;
    drawPerson(ctx, x - dir * w * 0.36, gy - 8 + bump, this.look, { facing: 'side', flip, phase: 0, moving: false, time: t }, held);
    this.sprite('hondenslee', x, gy + bump, SLED_H, { flip });
    team.forEach((d, k) => d.y >= gy - 2 && dog(d, k));
    if (moving && Math.random() < 0.1) this.burst(x - dir * w * 0.45, gy - 4, 2, '#ffffff');
  }
}

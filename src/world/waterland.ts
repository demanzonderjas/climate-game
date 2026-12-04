import { fmt, type Strings } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play, type Ground, type SoundName } from '../lib/sound';
import { dollTall, drawPerson, faceOf, playerKid } from './doll';
import { drawPier, ellipse, INK, type Look } from './draw';
import type { Carry, Circle, Held, Hud, Inter, IsleAct, Offer, Place, Poke, Roam } from './engine';
import type { Animal, P } from './geo';
import { drawRidge, type Ridge } from './rise';
import { IsleEngine } from './isle';
import { count } from './isles/progress';
import type { Basin, IsleDef, WaterDef, WaterTask, WaterText } from './isles/types';
import type { Style } from './looks';
import type { Passer, Roamed, Target, WaterFeature } from './water/feature';
import type { WaterThing } from './water/kit';
import { DroughtFeature } from './water/drought';
import { DrillFeature } from './water/drill';
import { DuneFeature } from './water/dune';
import { HeatFeature } from './water/heat';
import { JumpFeature } from './water/jump';
import { DikeFeature } from './water/dike';
import { RiverFeature } from './water/river';
import { RainFeature } from './water/rain';
import { SpongeFeature } from './water/sponge';
import { toLine, watersOf, type Waters } from './waterGeo';
import { fadeOf, type Wx } from './weather';

/** How high the dike stands (the child is 75 tall), and how far its foot reaches from the middle of its crest. */
const DIKE_RISE = 56;
const DIKE_FOOT = 62;

// Waterland's own engine. On top of an ordinary island it has water that moves with the weather: a river
// that swells in a storm and shrinks in a hot spell, ditches that fill and run dry, a sea that a storm
// drives up, and low places where the water comes to stand when there is more of it than the island can
// cope with. Each job of the island makes it cope with more: the same shower does less harm every time.
//
// The storms and the hot days keep coming however healthy the island is. What changes is what they do.
//
// Steps 1 and 2 of docs/waterland-plan.md are here: the map and the water, and the first two jobs (the punt
// and the height pole; the weather station and the weather diary). The later jobs are only counted so far
// (so the testing screen can show what each one does to the water).
//
// The punt goes on a little network of waterways: the dike canal from west to east, and two that branch off
// it to the north (to the weather station and to the marsh). Drawbridges lift for it with a lever, you step
// out wherever there is a bank, and from the punt you fish out the branches a storm blew into the water.

/**
 * What is saved for Waterland (IsleState.water). `v` says which version of the island the save is from.
 * Job 1: `jacket` you took a life jacket, `punt` where the punt lies along the canal, `landed` you punted to
 * the square, `pole` you measured yourself at the height pole. Job 2: `rain` and `temp` the two instruments
 * are read, `charts` how many pages of the weather diary are done. `punt` is where the punt lies, `drift` which
 * of the island's drifting branches are in the water now (their places in `WaterDef.drift`).
 */
type WaterSave = { v: number; jacket: boolean; punt: P; landed: boolean; pole: boolean; rain: boolean; temp: boolean; charts: number; drift: number[]; parts: Record<string, object> };
const WATER_V = 3;

/** What the height pole screen needs: the player as a picture. */
export type PoleSpec = { kid: string };
/** What an instrument screen shows: which one, what it reads, what is usual, and whether it was read before. */
export type MeterSpec = { kind: 'rain' | 'temp'; value: number; usual: number; again: boolean };
/** The weather diary: the page to open at (0 or 1), and whether both were done before. */
export type BookSpec = { from: number; again: boolean };
/** The branch jam screen: which branch it is (so it always lies the same) and how many branches are in its jam. */
export type JamSpec = { seed: number; n: number };
/** How long a branch takes to come out of the water and swing into the punt, in the world (seconds). */
const LIFT_T = 1.1;
/** How many pages the weather diary has. */
export const BOOK_PAGES = 2;
/** What the rain gauge holds after the last shower and what an ordinary shower gives (mm); the week's warmest day, and from where a day is called tropical (degrees). */
const RAIN_MM = 30;
const RAIN_USUAL = 5;
const TEMP_C = 35;
const TEMP_TROPICAL = 30;

/** How tall the things of the jobs are drawn. */
const RACK_H = 88;
/** The punt's picture is square with the boat across its middle: this is the picture's height, so also how long the boat is. */
const PUNT_H = 150;
const PUNT_TALL = 44;
/** The punt on a waterway that runs north-south (punter-op, its bow at the top): how long it is drawn. */
const PUNT_UP_H = 108;
/** A branch that drifted in: how big, and from how far the punt reaches it. */
const DRIFT_H = 46;
const DRIFT_REACH = 120;
/** A branch lies across the whole waterway: the punt stops this far before it (past its own half), close enough to fish it out. */
const DRIFT_STOP = 16;
/**
 * The punt's picture (320 × 320, the keel at row 205) shows a little of its inside: the far rim, then the
 * dark inside, then the near rim. `rail` is the top of the near rim from end to end, in picture pixels:
 * whoever stands in the punt is drawn over the far rim and behind this line.
 */
const PUNT_ART = {
  size: 320,
  keel: 205,
  rail: [[-10, 146], [12, 147], [40, 150], [64, 152], [90, 154], [130, 155], [180, 155], [205, 153], [225, 150], [245, 147], [262, 143], [278, 139], [290, 134], [330, 120]] as const,
};
/** In the punt: where your feet are from the canal's line, on its floor behind the near rim. */
const PUNT_FLOOR = -5;
const POLE_H = 190;
const RAIN_H = 74;
const HUT_H = 170;
const DIARY_H = 62;
/** How far from the landing counts as there, and how far from the canal's ends the punt turns back. */
const LAND_NEAR = 46;
const CANAL_END = 60;
/** What you can do without getting out of the punt first. */
const AFLOAT = new Set(['moor', 'lever', 'fish']);
/** How far past the bank a tap from the punt still means "sail there", not "step out there". */
const SHORE_TAP = 40;
/** Half the punt, for what it bumps into: a closed bridge stops it here. Lengthways, and seen from behind. */
const HULL = 70;
const HULL_TALL = 54;
/** How fast the punt picks up speed and loses it (per second). */
const PUNT_PICKUP = 2.6;
/** Steering across the waterway: from how far (ahead, behind) the punt makes for a side branch, and how near it must be to turn into it. */
const TURN_AHEAD = 120;
const TURN_BEHIND = 90;
const TURN_AT = 14;
/** A drawbridge: how long it takes to go up or down, how far its lever reaches, and how far away the punt is clear of it. */
const BRIDGE_T = 1.2;
const LEVER_REACH = 175;
const BRIDGE_CLEAR = 265;
const LEVER_H = 54;
/**
 * A stretch of waterway the punt goes on. `tall`: it runs north-south. `at`: where it lies (its x when tall,
 * else its y). `from`..`to`: how far the middle of the punt may go along it (y when tall, else x).
 */
type Reach = { tall: boolean; at: number; from: number; to: number };
/** The way the punt points. */
type Way = 'e' | 'w' | 'n' | 's';
/**
 * A bridge over a waterway that lifts for the punt. `open` runs from 0 (down: you walk over it) to 1 (up: the
 * punt goes through). `reach` is the waterway under it, `at` its middle along that waterway and `half` half
 * its width along it. (x, y, w, h) is its deck lying down; (cx, cy) the middle of that.
 */
type Bridge = { i: number; reach: Reach; at: number; half: number; x: number; y: number; w: number; h: number; cx: number; cy: number; lever: P; open: number; want: boolean; pulled: number; foot?: boolean };

/** Where the weather wants everything: the river, the ditches and the sea (0 empty, 1 to the brim), how hard it rains and how dry the ground gets. */
export type Levels = { river: number; ditch: number; sea: number; rain: number; dry: number };
export const CALM: Levels = { river: 0.36, ditch: 0.46, sea: 0.36, rain: 0, dry: 0.12 };
const WX_WATER: Record<Wx, Levels> = {
  sun: { ...CALM, dry: 0.25 },
  partly: CALM,
  cloudy: { ...CALM, river: 0.4, ditch: 0.5, dry: 0.05 },
  fog: { ...CALM, dry: 0.05 },
  smog: CALM,
  snow: CALM,
  wind: { ...CALM, sea: 0.68 },
  drizzle: { ...CALM, river: 0.42, ditch: 0.54, rain: 0.25, dry: 0 },
  rain: { river: 0.7, ditch: 0.82, sea: 0.45, rain: 0.7, dry: 0 },
  storm: { river: 1, ditch: 1, sea: 1, rain: 1, dry: 0 },
  heat: { river: 0.18, ditch: 0.1, sea: 0.3, rain: 0, dry: 1 },
};
/** How quickly water rises and falls (per second): it comes fast and goes slowly. */
const RISE = 0.04;
const FALL = 0.016;
/** How quickly a puddle grows, and how quickly it drains away again (faster when the ground is dry). */
const FILL = 0.07;
const DRAIN = 0.022;
/** From this full on, a puddle is deep enough to wade through. */
const WADE = 0.12;
/** How much slower you are in a puddle. */
const WADE_SPEED = 0.62;
/** How much of a high river the side channel takes away once it is dug, and where "high" begins. */
const HIGH = 0.55;
const ROOM = 0.55;
const GAUGE_H = 92;

type Ring = { x: number; y: number; t0: number; big: number };
const RING_T = 0.75;

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Blends two `#rrggbb` colours into a `#rrggbb` colour, so a blend can be blended again (draw.ts's `mix` gives `rgb()`). */
export const mix = (a: string, b: string, p: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const q = clamp(p);
  const c = (shift: number) => {
    const from = (pa >> shift) & 255;
    return Math.round(from + (((pb >> shift) & 255) - from) * q).toString(16).padStart(2, '0');
  };
  return `#${c(16)}${c(8)}${c(0)}`;
};
export const ease = (now: number, to: number, up: number, down: number) => now + Math.sign(to - now) * Math.min(Math.abs(to - now), to > now ? up : down);
/** A number from 0 to 1 that is always the same for the same `i`. */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * The base of Waterland's engine: the water itself and jobs 1 and 2. Every later job is a layer on top of it,
 * one class in its own file in ./water (sponge.ts, rain.ts, ...), each extending the one before; the last of
 * them is the `WaterEngine` the game runs (./water/index.ts). A layer overrides the hooks it needs (offers,
 * isleAct, job, target, solids, ambient, drawFlat, drawThings, debugJob, ...) and always calls `super`.
 */
export class WaterBase extends IsleEngine {
  wd: WaterDef;
  waters: Waters;
  wt: WaterText;
  riverPath = new Path2D();
  protected dikePath = new Path2D();
  /** The dike as raised ground: what stands on it stands higher (rise.ts). */
  dikeRidge!: Ridge;
  protected ditchPath = new Path2D();
  protected canalPath = new Path2D();
  /** The dike canal, where job 1 is: how far south it lies, from where to where, and half its width. */
  canal: { y: number; x0: number; x1: number; half: number };
  /** All the waterways the punt goes on (the dike canal first). */
  private reaches: Reach[] = [];
  protected sv: WaterSave;
  /** In the punt; the waterway it is on, how fast it goes along it, and which way it points (kept while it lies still). */
  punting = false;
  /** While looking what the pointer is on: leave stepping out of it (see findHover). */
  private noMoor = false;
  private reach: Reach;
  private puntV = 0;
  private way: Way = 'w';
  /** The bridges over the waterways: they lift for the punt. */
  protected bridges: Bridge[] = [];
  /** A tap on the land from the punt: sail as near as the water goes (`hx`, `hy`), step out and walk on to there. */
  private ashore: { x: number; y: number; hx: number; hy: number; want: string | null; px: number; py: number; since: number } | null = null;
  private bumpedAt = -9;
  /** When the water may lap against the punt again (a sound). */
  private lapAt = 0;
  /** The weather a moment ago: a storm that begins blows branches into the water. */
  private wxWas: Wx | null = null;
  /** How long the last frame took: the punt keeps its own speed. */
  private puntTick = 1 / 60;
  /** Which learning screen of a layer is open (see `openScreen`). */
  protected screen = '';
  /** The job that was just finished: its tools are put away on the next step (see `tidyUp`). */
  protected tidy: WaterTask | null = null;
  /** Which instrument the meter screen is open for. */
  protected meterKind: 'rain' | 'temp' = 'rain';
  /** The drifting branch whose jam screen is open. */
  protected jamAt = -1;
  /** Branches being lifted out of the water into the punt: from where, and since when. */
  protected lifts: { x: number; y: number; t0: number; flip: boolean }[] = [];
  /** Where everything is now; `null` until the first weather is known, so nothing has to rise from empty. */
  lv: Levels | null = null;
  /** How full each low place is (0-1), in the order of the island's basins. */
  fill: number[];
  rings: Ring[] = [];
  /** The puddle the player wades through (its place in the basins), and which ones were explained already. */
  wading = -1;
  told = new Set<string>();
  nextStep = 0;
  /** The jobs that are features of their own (water/feature.ts), in the order of the island's jobs. */
  protected features: WaterFeature[] = [];
  /** Job 3, the sponge town (water/sponge.ts). */
  readonly sponge: SpongeFeature;
  /** Job 4, rain barrels and a green roof (water/rain.ts). */
  readonly rain: RainFeature;
  /** Job 5, the dike: weak spots, sheep and the low stretch (water/dike.ts). */
  readonly dike: DikeFeature;
  readonly river: RiverFeature;
  readonly dune: DuneFeature;
  readonly heat: HeatFeature;
  readonly drought: DroughtFeature;
  readonly drill: DrillFeature;
  readonly jump: JumpFeature;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def, index);
    this.wd = def.water!;
    this.waters = watersOf(this.wd);
    // A language that has no texts for Waterland yet speaks Dutch here, rather than break.
    const nl = NL[def.id];
    this.txt = { ...nl, ...this.txt, jobs: { ...nl.jobs, ...this.txt.jobs }, water: this.txt.water ?? nl.water };
    this.wt = this.txt.water!;
    const line = this.wd.ditches[this.wd.canal.ditches[0]];
    this.canal = { y: line[0][1], x0: Math.min(line[0][0], line[line.length - 1][0]), x1: Math.max(line[0][0], line[line.length - 1][0]), half: this.wd.canal.half };
    this.reaches = this.reachesOf();
    this.reach = this.reaches[0];
    const saved = this.st.water as (Partial<Omit<WaterSave, 'punt'>> & { punt?: P | number }) | undefined;
    const fresh: WaterSave = { v: WATER_V, jacket: false, punt: [this.wd.mooring, this.canal.y], landed: false, pole: false, rain: false, temp: false, charts: 0, drift: this.wd.drift.map((_, i) => i), parts: {} };
    // A save from before the jobs were built starts them afresh.
    this.sv = { ...fresh, ...(saved?.v === WATER_V ? saved : {}), v: WATER_V } as WaterSave;
    // From when the punt only went along the dike canal, or from another map: it lies on a waterway of this one.
    const lies = this.sv.punt;
    if (typeof lies === 'number') this.sv.punt = [lies, this.canal.y];
    this.sv.punt = this.puntNear(this.sv.punt[0], this.sv.punt[1]).at;
    this.sv.drift = this.sv.drift.filter((i) => i < this.wd.drift.length);
    this.st.water = this.sv;
    this.dress();
    this.fill = this.wd.basins.map(() => 0);
    this.load(['punter', 'punter-op', 'drijftak', 'zwemvest', 'vestenrek', 'peilpaal', 'regenmeter', 'weerhut', 'weerdagboek', 'hendel']);
    // Every crossing over a waterway of the punt is a drawbridge, its lever beside it on the bank. Over the dike
    // canal it is hinged on the town side; over a waterway that runs north it is hinged on its east bank.
    this.wd.crossings.forEach((c, i) => {
      if (c.over !== 'ditch') return;
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      const reach = this.reaches.find((r) => (r.tall ? c.x < r.at && c.x + c.w > r.at && cy > r.from - 80 && cy < r.to + 80 : c.y < r.at && c.y + c.h > r.at && cx > r.from - 80 && cx < r.to + 80));
      if (!reach) return;
      const lever: P = reach.tall ? [c.x + c.w + 14, c.y + c.h + 24] : [c.x + c.w + 22, c.y + 2];
      this.bridges.push({ i, reach, at: reach.tall ? cy : cx, half: (reach.tall ? c.h : c.w) / 2, x: c.x, y: c.y, w: c.w, h: c.h, cx, cy, lever, open: 0, want: false, pulled: -9 });
    });

    const trace = (path: Path2D, line: P[]) => line.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    trace(this.riverPath, this.waters.river);
    trace(this.dikePath, this.waters.dike);
    this.dikeRidge = { line: this.waters.dike, foot: DIKE_FOOT, top: 0.35, most: DIKE_RISE * 1.1, rise: (x) => this.dikeHeight(x) };
    this.wd.ditches.forEach((d, i) => trace(this.wd.canal.ditches.includes(i) ? this.canalPath : this.ditchPath, d));

    // No grass tufts in the water, and no flowers planted in it: the water counts as a path for that.
    this.tufts = this.tufts.filter(([x, y]) => !this.waters.wet(x, y, 8) && !this.inField(x, y));
    const half = this.wd.river.half;
    for (const [x, y] of this.waters.river) for (const off of [-half * 0.7, 0, half * 0.7]) this.pathPts.push([x, y + off]);
    for (const d of this.wd.ditches) {
      const [[ax, ay], [bx, by]] = [d[0], d[d.length - 1]];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 30);
      for (let k = 0; k <= n; k++) this.pathPts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
    // Saved in a place that is water now: back to the pier.
    if (!this.walkable(this.p.x, this.p.y)) {
      this.p.x = this.st.x = def.geo.start.x;
      this.p.y = this.st.y = def.geo.start.y;
    }
    this.sponge = this.feature(new SpongeFeature(this));
    this.rain = this.feature(new RainFeature(this));
    this.dike = this.feature(new DikeFeature(this));
    this.river = this.feature(new RiverFeature(this));
    this.dune = this.feature(new DuneFeature(this));
    this.heat = this.feature(new HeatFeature(this));
    this.drought = this.feature(new DroughtFeature(this));
    this.drill = this.feature(new DrillFeature(this));
    this.jump = this.feature(new JumpFeature(this));
  }

  private feature<F extends WaterFeature>(f: F): F {
    this.features.push(f);
    return f;
  }

  // ---------- for the layers (./water) ----------

  /**
   * A layer's own part of the save, by its task name: what is saved there before, over `fresh`. Call it once,
   * in the constructor, and keep the object: changing it and calling `save()` is all it takes.
   */
  part<T extends object>(key: string, fresh: T): T {
    const part = { ...fresh, ...(this.sv.parts[key] as Partial<T> | undefined) };
    this.sv.parts[key] = part;
    return part;
  }

  /** Forgets a layer's part of the save (the testing screen jumps back): the same object, as `fresh` again. */
  resetPart<T extends object>(part: T, fresh: T): T {
    for (const k of Object.keys(part)) delete (part as Record<string, unknown>)[k];
    return Object.assign(part, structuredClone(fresh));
  }

  /** Opens a learning screen of a layer (its id in the layer's SCREENS, like 'sponge.pour'). */
  openScreen(id: string) {
    this.screen = id;
    play('tap');
    this.onPlace('water');
  }

  /** The learning screen that is open (World.tsx asks, to show it). */
  screenId(): string {
    return this.screen;
  }

  /** Where the water stands now: river, ditches and sea from 0 to 1, how hard it rains, how dry the ground is. */
  levels(): Levels {
    return this.lv ?? CALM;
  }

  /** How healthy the island is, from 0 to 1: how well it copes. */
  coping(): number {
    return Math.min(1, this.shown / 100);
  }

  /** Something to do at a place: `op` comes back in `isleAct` (prefix it with your task: 'sponge.lift'). */
  /**
   * Somebody of a job who is just about (a school child, a walker in the dunes): you can still have a chat, like
   * with the people walking about on Stadseiland. `id` is what `passerby` knows them by; drawn `scale` times as big.
   */
  offerChat(offer: Offer, id: string, x: number, y: number, look: Look, scale = 1) {
    if (this.s.carry || this.punting) return;
    offer('isle', x, y, 58, { isle: { op: 'chat', job: -1, id, label: this.t.world.actions.talk, art: faceOf(look), tall: (dollTall(look) + 6) * scale, person: true } });
  }

  /** Are you talking with this person (see `offerChat`), or on your way to? Then they stand still. */
  chattingWith(id: string): boolean {
    return (this.dialog?.who === id) || this.want?.split('|')[9] === id;
  }

  offerIsle(offer: Offer, x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: Partial<IsleAct> = {}) {
    offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, wide: this.artWide(art, tall), ...extra } });
  }

  /** Draws a thing of a job standing on the ground, wobbling when it was just used (`poked.set(key, ...)`), with a tick once it is done. */
  drawThing(add: (x: number, y: number, draw: () => void) => void, key: string, art: string, at: P, h: number, done = false, base?: number) {
    const [x, y] = at;
    add(x, y, () => {
      const w = this.wob(key);
      this.sprite(art, x, y, h, { rot: w.rot, lift: w.lift, scale: w.scale, base });
      if (done) this.drawTick(x + 18, y - h - 4, 0);
    });
  }

  /** Things that stand in the way: a circle for each `solid` or `touch` thing of a layer's map. */
  solidsOf(things: WaterThing[]): Circle[] {
    return things.filter((t) => t.r > 0).map((t) => ({ x: t.at[0], y: t.at[1] - (t.kind === 'solid' ? Math.min(22, t.r / 2) : 4), r: t.r }));
  }

  // ---------- jobs ----------

  jobOf(task: WaterTask): number {
    return this.def.jobs.findIndex((job) => job.kind === 'water' && job.task === task);
  }

  task(): WaterTask | null {
    const job = this.def.jobs[this.active()];
    return job?.kind === 'water' ? job.task : null;
  }

  /** The job for this task is the one at hand, or done already. */
  reachedTask(task: WaterTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a >= k);
  }

  /** Counts one more for the job of this task, if it is the one at hand. */
  score(task: WaterTask, x: number, y: number): boolean {
    const j = this.active();
    const job = this.def.jobs[j];
    if (job?.kind !== 'water' || job.task !== task) return false;
    this.st.jobs[j][0] += 1;
    this.reward(j, x, y);
    this.save();
    // The job is done: its tools go back to their places (a moment later, once this step has finished with them).
    if (this.guard(task) >= 1) this.tidy = task;
    return true;
  }

  /**
   * Puts away what belongs to a job that is done: a tool of it in your hands, or one you put down somewhere
   * (the layers tag what you carry with their task: 'sponge:-1:spade'). Your hands are free for the next job.
   */
  protected tidyUp() {
    const task = this.tidy;
    if (!task) return;
    this.tidy = null;
    const mine = (c: { kind: string; tag?: string } | null | undefined) => c?.kind === 'thing' && !!c.tag?.startsWith(`${task}:`);
    const s = this.s;
    const had = mine(s.carry) || !!s.dropped?.some((d) => d.isle === this.isleIndex && mine(d.carry));
    if (mine(s.carry)) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => d.isle !== this.isleIndex || !mine(d.carry));
    if (had) this.save();
  }

  /** How far the job for this task is (0 not begun, 1 done): what the island copes with grows along with it. */
  guard(task: WaterTask): number {
    const j = this.jobOf(task);
    if (j < 0) return 0;
    const [n, total] = count(this.def.jobs[j], this.st.jobs[j]);
    return total ? n / total : 0;
  }

  // ---------- the punt ----------

  /**
   * The waterways as the punt knows them. Where one runs into another the punt goes all the way to the
   * corner; where it ends in a pool, to the middle of the pool; elsewhere it turns back a little before the end.
   */
  private reachesOf(): Reach[] {
    const wd = this.wd;
    const lines = wd.canal.ditches.map((i) => wd.ditches[i]);
    return lines.map((line, n) => {
      const [a, b] = [line[0], line[line.length - 1]];
      const tall = a[0] === b[0];
      const at = tall ? a[0] : a[1];
      const ends = (tall ? [a[1], b[1]] : [a[0], b[0]]).sort((p, q) => p - q);
      const [from, to] = ends.map((v, k) => {
        const [x, y] = tall ? [at, v] : [v, at];
        if (lines.some((other, m) => m !== n && toLine(other, x, y) < 2)) return v;
        const pool = wd.pools.find((o) => ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1);
        if (pool) return Math.min(ends[1], Math.max(ends[0], tall ? pool.y : pool.x));
        return v + (k ? -CANAL_END : CANAL_END);
      });
      return { tall, at, from, to };
    });
  }

  /** Where a place lies along a waterway, and how far to the side of it. */
  private puntAlong(r: Reach, x: number, y: number): [number, number] {
    return r.tall ? [y, x - r.at] : [x, y - r.at];
  }

  private puntSpot(r: Reach, along: number): P {
    return r.tall ? [r.at, along] : [along, r.at];
  }

  /** The place on the waterways nearest to (x, y), and how far that is. */
  private puntNear(x: number, y: number): { reach: Reach; at: P; far: number } {
    let best: { reach: Reach; at: P; far: number } | null = null;
    for (const reach of this.reaches) {
      const [a] = this.puntAlong(reach, x, y);
      const at = this.puntSpot(reach, Math.min(reach.to, Math.max(reach.from, a)));
      const far = Math.hypot(x - at[0], y - at[1]);
      if (!best || far < best.far) best = { reach, at, far };
    }
    return best!;
  }

  /** Where two waterways meet, if they do. */
  private puntMeet(a: Reach, b: Reach): P | null {
    if (a.tall === b.tall) return null;
    const [t, h] = a.tall ? [a, b] : [b, a];
    return t.at >= h.from - 1 && t.at <= h.to + 1 && h.at >= t.from - 1 && h.at <= t.to + 1 ? [t.at, h.at] : null;
  }

  /** The corners to turn at on the way from one waterway to another, in order. */
  private puntVia(from: Reach, to: Reach): P[] {
    const came = new Map<Reach, { by: Reach; at: P } | null>([[from, null]]);
    const todo = [from];
    while (todo.length && !came.has(to)) {
      const r = todo.shift()!;
      for (const next of this.reaches) {
        const at = came.has(next) ? null : this.puntMeet(r, next);
        if (!at) continue;
        came.set(next, { by: r, at });
        todo.push(next);
      }
    }
    const path: P[] = [];
    for (let step = came.get(to); step; step = came.get(step.by)) path.unshift(step.at);
    return path;
  }

  /** In the punt you can only be on a waterway. */
  private onWater(x: number, y: number): boolean {
    return this.reaches.some((r) => {
      const [a, off] = this.puntAlong(r, x, y);
      return Math.abs(off) <= 16 && a >= r.from - 1 && a <= r.to + 1;
    });
  }

  /** Half the punt along the waterway it lies on. */
  private puntHull(r: Reach): number {
    return r.tall ? HULL_TALL : HULL;
  }

  /**
   * A place on the bank to step out at, as near as can be, and rather on the side of `toward` (without one:
   * the town side). A busy bank is no problem: the search goes on around the punt until there is room.
   */
  private bankNear(x: number, y: number, toward?: P): P | null {
    const solids = this.solids();
    const half = this.canal.half;
    let best: P | null = null;
    let least = Infinity;
    for (let r = half + 14; r <= half + 92; r += 13) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const bx = x + Math.cos(a) * r;
        const by = y + Math.sin(a) * r;
        if (!this.standable(bx, by, 3, solids)) continue;
        const score = r + (toward ? 0.3 * Math.hypot(bx - toward[0], by - toward[1]) : (by > y + 4 ? 14 : 0) + (bx < x - 4 ? 6 : 0));
        if (score < least) [best, least] = [[bx, by], score];
      }
    }
    return best;
  }

  /** The closed bridge the punt would lie under on this waterway, at this place along it, if any. */
  private bridgeAt(r: Reach, along: number): Bridge | undefined {
    return this.bridges.find((b) => b.reach === r && b.open < 0.92 && Math.abs(along - b.at) < b.half + this.puntHull(r));
  }

  /** Where along this waterway a drifting branch lies that the punt would run into here, if any. */
  private driftAt(r: Reach, along: number): number | undefined {
    for (const i of this.sv.drift) {
      const [x, y] = this.wd.drift[i];
      const [d, off] = this.puntAlong(r, x, y);
      if (Math.abs(off) < 40 && Math.abs(along - d) < this.puntHull(r) + DRIFT_STOP) return d;
    }
    return undefined;
  }

  /** The bridges go up and down, and come down again by themselves once the punt is through or tied up. */
  private bridgesOn(dt: number) {
    for (const b of this.bridges) {
      // Lifted from the bank it stays up until you pull the lever again or walk away; lifted from the punt it
      // comes down as soon as you step out.
      if (b.want && ((!this.punting && !b.foot) || Math.hypot(this.p.x - b.cx, this.p.y - b.cy) > BRIDGE_CLEAR)) {
        b.want = false;
        b.foot = false;
        b.pulled = this.time;
        if (this.onScreen(b.cx, b.cy)) this.sfx('creak', b.cx, b.cy, 900, { dur: BRIDGE_T });
      }
      const was = b.open;
      b.open = Math.min(1, Math.max(0, b.open + ((b.want ? 1 : -1) * dt) / BRIDGE_T));
      // Down again: it lands on the bank.
      if (was > 0 && b.open === 0) this.sfx('thump', b.cx, b.cy, 900, { vol: 0.6 });
    }
  }

  private onScreen(x: number, y: number): boolean {
    return Math.abs(x - this.p.x) < 900 && Math.abs(y - this.p.y) < 700;
  }

  /** The punt points along its waterway: if it does not (it just turned a corner), it does now. */
  private puntPoint(r: Reach, v = 0) {
    const tall = this.way === 'n' || this.way === 's';
    if (Math.abs(v) > 8) this.way = r.tall ? (v < 0 ? 'n' : 's') : v < 0 ? 'w' : 'e';
    else if (tall !== r.tall) this.way = r.tall ? 'n' : 'w';
  }

  private board() {
    const sv = this.sv;
    const H = this.wt.hints;
    if (!sv.jacket) return;
    // Both hands are for the pole.
    if (this.s.carry) return this.hint(this.handsFull());
    const lies = this.puntNear(sv.punt[0], sv.punt[1]);
    this.punting = true;
    this.ashore = null;
    this.reach = lies.reach;
    this.puntV = 0;
    this.puntPoint(this.reach);
    [this.p.x, this.p.y] = lies.at;
    this.vel = { x: 0, y: 0 };
    this.goal = null;
    this.hopAt = this.time;
    this.wading = -1;
    // Feet on the planks, and the punt dips.
    play('thump', { vol: 0.7 });
    play('splash', { vol: 0.5, at: 0.08 });
    if (this.task() === 'punt' && !sv.landed) this.note(H.toSquare ?? '');
  }

  /** Out of the punt, onto the bank (on the side of `toward`). It stays where you left it. False when there is no room to step out here. */
  private moor(toward?: P): boolean {
    if (!this.punting) return true;
    const r = this.reach;
    let [a] = this.puntAlong(r, this.p.x, this.p.y);
    // Never tied up under a bridge: the punt slides out from under it first, to the nearer side.
    for (const b of this.bridges) {
      const room = b.half + this.puntHull(r) + 10;
      if (b.reach === r && Math.abs(a - b.at) < room) a = b.at + (a < b.at ? -room : room);
    }
    const [x, y] = this.puntSpot(r, Math.min(r.to, Math.max(r.from, a)));
    this.punting = false;
    const spot = this.bankNear(x, y, toward);
    if (!spot) {
      this.punting = true;
      this.hint(this.wt.hints.noBank ?? '');
      return false;
    }
    this.sv.punt = [x, y];
    [this.p.x, this.p.y] = spot;
    this.vel = { x: 0, y: 0 };
    this.puntV = 0;
    this.goal = null;
    this.hopAt = this.time;
    // Off the planks, onto the grass.
    play('step-wood');
    play('step-grass', { at: 0.18 });
    this.save();
    return true;
  }

  /**
   * The punt goes along its waterway, however you steer. Steering across it turns into a side branch: at once
   * when one is right there, and from a little way off the punt makes for it by itself. It picks up speed
   * slowly and a closed bridge stops it.
   */
  protected override move(dx: number, dy: number) {
    if (!this.punting) return super.move(dx, dy);
    const p = this.p;
    const dt = this.puntTick;
    let r = this.reach;
    let [a] = this.puntAlong(r, p.x, p.y);
    let [step, across] = r.tall ? [dy, dx] : [dx, dy];
    // On the last stretch to a place that was tapped there is nothing left to turn into.
    const seek = !this.goal || this.goal.path.length > 0;
    if (seek && Math.abs(across) > Math.abs(step)) {
      let turn: { reach: Reach; at: number; far: number } | null = null;
      for (const next of this.reaches) {
        const at = this.puntMeet(r, next);
        if (!at) continue;
        // Does it go the way you steer from here?
        const [corner] = this.puntAlong(next, at[0], at[1]);
        if (across < 0 ? next.from > corner - 30 : next.to < corner + 30) continue;
        const [where] = this.puntAlong(r, at[0], at[1]);
        const far = where - a;
        const ahead = far * (this.puntV || step || 1) >= 0;
        if (Math.abs(far) > (ahead ? TURN_AHEAD : TURN_BEHIND)) continue;
        if (!turn || Math.abs(far) < Math.abs(turn.far)) turn = { reach: next, at: where, far };
      }
      if (turn && Math.abs(turn.far) <= TURN_AT) {
        // Round the corner: the punt stops, turns and sets off again.
        [p.x, p.y] = this.puntSpot(r, turn.at);
        r = this.reach = turn.reach;
        [a] = this.puntAlong(r, p.x, p.y);
        step = across;
        this.puntV = 0;
      } else if (turn) {
        step = Math.sign(turn.far) * Math.min(Math.abs(across), Math.abs(turn.far));
      }
    }
    // Its own speed along the waterway follows what you ask for, a little behind.
    this.puntV += (step / dt - this.puntV) * (1 - Math.exp(-dt * PUNT_PICKUP * (Math.abs(step) > 0.01 ? 1 : 1.6)));
    if (Math.abs(step) <= 0.01 && Math.abs(this.puntV) < 10) this.puntV = 0;
    let next = Math.min(r.to, Math.max(r.from, a + this.puntV * dt));
    // A closed bridge stops the punt (it may always back away from one).
    const b = this.bridgeAt(r, next);
    if (b && Math.abs(next - b.at) < Math.abs(a - b.at)) {
      next = a;
      if (this.time > this.bumpedAt + 4 && !b.want && Math.abs(a - b.at) < b.half + this.puntHull(r) + 30) {
        this.bumpedAt = this.time;
        play('thump');
        this.hint(this.wt.hints.bridgeShut ?? '');
      }
    }
    // So does a branch drifting in the water: it lies right across. Fish it out first (backing away is fine).
    const d = this.driftAt(r, next);
    if (d !== undefined && Math.abs(next - d) < Math.abs(a - d)) {
      next = a;
      if (this.time > this.bumpedAt + 4) {
        this.bumpedAt = this.time;
        play('thump');
        play('rustle', { at: 0.05 });
        this.hint(this.wt.hints.driftShut ?? '');
      }
    }
    if (next === a) this.puntV = 0;
    this.puntPoint(r, Math.abs(this.puntV) > 8 ? this.puntV : step / dt);
    [p.x, p.y] = this.puntSpot(r, next);
  }

  private puntOn(dt: number) {
    this.bridgesOn(dt);
    if (!this.punting) return;
    const c = this.canal;
    this.landOn();
    if (this.p.moving && this.time > this.nextStep) {
      // Rings behind it.
      const back = this.puntHull(this.reach) * 0.6;
      const [bx, by] = this.way === 'n' ? [0, back] : this.way === 's' ? [0, -back] : [this.way === 'w' ? back : -back, 4];
      this.rings.push({ x: this.p.x + bx, y: this.p.y + by, t0: this.time, big: 1.3 });
      this.nextStep = this.time + 0.28;
      // The water laps against the punt, with every other ring.
      if (this.time > this.lapAt) {
        play('lap', { vol: 0.5 });
        this.lapAt = this.time + 0.5;
      }
    }
    // Job 1: the ride to the square.
    const sv = this.sv;
    if (this.task() === 'punt' && sv.jacket && !sv.landed && this.reach === this.reaches[0] && Math.abs(this.p.x - this.wd.landing) < LAND_NEAR) {
      sv.landed = true;
      this.note(this.wt.hints.landed ?? '');
      if (!this.score('punt', this.p.x, c.y - 90)) this.save();
    }
  }

  /**
   * Tapped on the land while in the punt: it sails as near as the water goes, and there you step out and
   * walk on by yourself. A closed bridge on the way stops it: then the lever comes first.
   */
  private landOn() {
    const a = this.ashore;
    if (!a) return;
    if (this.want) a.want = this.want;
    // Steering yourself takes over.
    if (this.joy?.moved || this.keys.size) return void (this.ashore = null);
    const p = this.p;
    const left = Math.hypot(p.x - a.hx, p.y - a.hy);
    const there = left < 10;
    // Not there yet, and still getting nearer: sail on. (Held up, by a closed bridge: that is as far as it goes.)
    if (!there && Math.hypot(p.x - a.px, p.y - a.py) > 1.5) {
      a.px = p.x;
      a.py = p.y;
      a.since = this.time;
    }
    if (!there && this.time < a.since + 0.8) return;
    this.ashore = null;
    this.goal = null;
    this.vel = { x: 0, y: 0 };
    if (!there && left > 60) return;
    if (!this.moor([a.x, a.y])) return;
    this.goal = { x: a.x, y: a.y, stuck: 0, path: this.route(a.x, a.y), tries: 0 };
    this.want = a.want;
  }

  /** In the punt the way goes over the water: round the corners to the place nearest to where you tapped. */
  protected override route(tx: number, ty: number): [number, number][] {
    if (!this.punting) return super.route(tx, ty);
    const to = this.puntNear(tx, ty);
    // A tap near the water counts as the water: only a tap well onto the land means stepping out there.
    this.ashore = to.far > this.canal.half + SHORE_TAP ? { x: tx, y: ty, hx: to.at[0], hy: to.at[1], want: null, px: this.p.x, py: this.p.y, since: this.time } : null;
    return [...this.puntVia(this.reach, to.reach), to.at];
  }

  protected override riding(): string | null {
    return this.punting ? 'punt' : super.riding();
  }

  /**
   * Stepping out is pointed at on the punt itself, not on the water around it (the engine gives a thing some
   * room around it): a tap beside the punt means sailing there. Inside the punt: the boat as it lies.
   */
  protected override findHover(wx: number, wy: number, room = 1): Inter | null {
    const best = super.findHover(wx, wy, room);
    if (best?.isle?.op !== 'moor') return best;
    const dx = Math.abs(wx - this.p.x);
    const dy = wy - this.p.y;
    const on = this.reach.tall ? dx <= 22 * room && Math.abs(dy) <= PUNT_UP_H / 2 : dx <= (PUNT_H / 2) * room && dy >= -70 && dy <= 12;
    if (on) return best;
    this.noMoor = true;
    try {
      return super.findHover(wx, wy, room);
    } finally {
      this.noMoor = false;
    }
  }

  protected override beforeAction(a: Inter) {
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    if (this.punting && (!op || !AFLOAT.has(op))) this.moor([a.x, a.y]);
    // Done from the punt (the lever, a branch): the way there was on the water, so no stepping out after it.
    if (this.punting && op && AFLOAT.has(op)) this.ashore = null;
    if (!this.punting) super.beforeAction(a);
  }

  protected override solids(): Circle[] {
    // Nothing stands in the canal.
    if (this.punting) return [];
    const list = super.solids();
    const wd = this.wd;
    list.push({ x: wd.rack[0], y: wd.rack[1] - 4, r: 14 });
    list.push({ x: wd.pole[0], y: wd.pole[1] - 4, r: 10 });
    list.push({ x: wd.rainGauge[0], y: wd.rainGauge[1] - 4, r: 10 });
    list.push({ x: wd.hut[0], y: wd.hut[1] - 22, r: 48 });
    list.push({ x: wd.diary[0], y: wd.diary[1] - 6, r: 22 });
    for (const f of this.features) if (f.solids) list.push(...f.solids());
    return list;
  }

  protected override carrySound(item: Carry): SoundName {
    for (const f of this.features) {
      const sound = f.carrySound?.(item);
      if (sound !== undefined) return sound;
    }
    return super.carrySound(item);
  }

  protected override pickupArt(a: Inter): string | null {
    for (const f of this.features) {
      const art = f.pickupArt?.(a);
      if (art !== undefined) return art;
    }
    return super.pickupArt(a);
  }

  protected override isTool(item: Carry): boolean {
    return this.features.some((f) => f.isTool?.(item)) || super.isTool(item);
  }

  protected override heldSize(item: Held): number {
    for (const f of this.features) {
      const size = f.heldSize?.(item);
      if (size !== undefined) return size;
    }
    return super.heldSize(item);
  }

  protected override drawItem(item: Held, x: number, y: number, size = 1) {
    for (const f of this.features) if (f.drawItem?.(item, x, y, size)) return;
    super.drawItem(item, x, y, size);
  }

  // ---------- what you can do ----------

  protected override offers(given: Offer) {
    // An offer a job keeps back for now is not made (see WaterFeature.blocks).
    const offer: Offer = (kind, x, y, range, extra) => {
      const act = extra?.isle;
      if (act && this.features.some((f) => f.blocks?.(act, x, y))) return;
      given(kind, x, y, range, extra);
    };
    super.offers(offer);
    const L = this.wt.labels;
    const sv = this.sv;
    const wd = this.wd;
    const isle = (x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: Partial<IsleAct> = {}) =>
      offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, wide: this.artWide(art, tall), ...extra } });

    // The punt: in with a life jacket on, out again anywhere along the bank once it lies still.
    // (Its reach only says how it ranks: stepping out goes before somebody on the bank you could talk to.)
    // With a branch within reach, fishing it out comes first.
    const catchable = this.punting && sv.drift.some((i) => Math.hypot(wd.drift[i][0] - this.p.x, wd.drift[i][1] - this.p.y) < DRIFT_REACH);
    // And held up by a closed bridge, its lever does.
    const [here] = this.puntAlong(this.reach, this.p.x, this.p.y);
    const held = this.punting && this.bridges.some((b) => b.reach === this.reach && !b.want && b.open < 0.92 && Math.abs(here - b.at) < b.half + this.puntHull(b.reach) + 40 && (b.at - here) * (this.way === 'e' || this.way === 's' ? 1 : -1) > 0);
    // Pointed at by the punt itself, the way it lies: on a north-south waterway it is long and narrow, and
    // the water beside it is for sailing on, not stepping out.
    if (this.punting && !this.p.moving && !catchable && !held && !this.noMoor) {
      if (this.reach.tall) isle(this.p.x, this.p.y + PUNT_UP_H / 2 - 6, 70, 'moor', L.moor, 'punter', PUNT_UP_H - 12, { wide: 22 });
      else isle(this.p.x, this.p.y, 60, 'moor', L.moor, 'punter', 70, { wide: PUNT_H / 2 });
    }
    // The lever of a bridge that is down: from the punt it opens the bridge, even from a little way off.
    // Only the bridge ahead: with one behind you, stepping out is what you want. On foot it lifts the bridge
    // and lets it down again.
    for (const b of this.bridges) {
      if (b.want && this.punting) continue;
      const [a] = this.puntAlong(b.reach, this.p.x, this.p.y);
      const ahead = b.reach === this.reach && (b.at - a) * (this.way === 'e' || this.way === 's' ? 1 : -1) > 0;
      if (!this.punting || ahead) isle(b.lever[0], b.lever[1], this.punting ? LEVER_REACH : 56, 'lever', (b.want ? L.leverDown : L.lever) ?? '', 'hendel', LEVER_H, { i: b.i });
    }
    // Branches that drifted into the water: fished out from the punt. (On foot you only hear that.)
    for (const i of sv.drift) {
      const [x, y] = wd.drift[i];
      isle(x, y, this.punting ? DRIFT_REACH : 62, 'fish', L.fish ?? '', 'drijftak', DRIFT_H, { i });
    }
    if (this.reachedTask('punt')) {
      const [rx, ry] = wd.rack;
      if (!sv.jacket) isle(rx, ry, 70, 'jacket', L.jacket, 'zwemvest', RACK_H);
      // No stepping in without a life jacket: until you have one, the punt just lies there.
      if (!this.punting && sv.jacket) {
        const b = this.puntBox();
        isle(b.x, b.y, 84, 'board', L.board, b.art, b.h, { wide: b.wide, pic: b.pic });
      }
      // The height pole on its islet: from the bank across the water it is out of reach. In the punt a tap on it
      // sails there and steps out onto the islet.
      const [px, py] = wd.pole;
      if (this.punting || this.onIslet()) isle(px, py, 80, 'pole', L.pole, 'peilpaal', POLE_H);
    }
    // The weather station, and the diary on opa Koos's table.
    if (this.reachedTask('weather')) {
      const [gx, gy] = wd.rainGauge;
      isle(gx, gy, 70, 'rain', L.gauge, 'regenmeter', RAIN_H);
      const [hx, hy] = wd.hut;
      isle(hx, hy, 100, 'temp', L.temp, 'weerhut', HUT_H);
      const [dx, dy] = wd.diary;
      isle(dx, dy, 74, 'diary', L.diary, 'weerdagboek', DIARY_H);
    }
    for (const f of this.features) f.offers?.(offer);
  }

  protected override isleAct(a: Inter) {
    for (const f of this.features) if (f.act?.(a)) return;
    const act = a.isle!;
    const sv = this.sv;
    const wd = this.wd;
    const H = this.wt.hints;
    switch (act.op) {
      case 'jacket': {
        const [x, y] = wd.rack;
        this.face(x, y);
        sv.jacket = true;
        this.dress();
        // The buckle.
        play('click');
        play('good', { at: 0.15 });
        this.poked.set('rack', { t0: this.time, how: 'shake' });
        this.note(H.jacketOn ?? '');
        if (!this.score('punt', x, y - RACK_H)) this.save();
        return;
      }
      case 'board':
        return this.board();
      case 'lever': {
        const b = this.bridges.find((k) => k.i === act.i);
        if (!b) return;
        this.face(b.lever[0], b.lever[1]);
        // Not with you (or the punt) still standing on it.
        if (!b.want && this.onBridge(b, this.p.x, this.p.y, 14)) {
          play('clunk');
          return this.hint(H.leverFoot ?? '');
        }
        b.pulled = this.time;
        this.poked.set(`lever${b.i}`, { t0: this.time, how: 'shake' });
        b.want = !b.want;
        b.foot = b.want && !this.punting;
        // The lever, and the bridge groaning as it lifts.
        play('clunk');
        play('creak', { at: 0.1, dur: BRIDGE_T });
        return;
      }
      case 'fish': {
        const i = act.i ?? -1;
        if (!sv.drift.includes(i)) return;
        const [x, y] = wd.drift[i];
        // From the bank it is out of reach: the punt is how you get to it.
        if (!this.punting) {
          this.face(x, y);
          return this.hint(H.fishFoot ?? '');
        }
        // Up close: the jam of branches, to hook out one by one (DriftJam.tsx).
        this.face(x, y);
        this.jamAt = i;
        play('tap');
        return this.onPlace('jam');
      }
      case 'moor':
        this.moor();
        return;
      case 'pole': {
        const [x, y] = wd.pole;
        this.face(x, y);
        // It stands on the islet: the ride there comes first, and that is how you get to know the canal.
        if (!sv.landed || !this.onIslet()) return this.hint(H.poleLater ?? '');
        play('tap');
        return this.onPlace('pole');
      }
      case 'rain':
      case 'temp': {
        const [x, y] = act.op === 'rain' ? wd.rainGauge : wd.hut;
        this.face(x, y);
        this.meterKind = act.op;
        play('click');
        return this.onPlace('meter');
      }
      case 'diary': {
        const [x, y] = wd.diary;
        this.face(x, y);
        // The diary is for after your own measuring: then you have something to compare.
        if (!(sv.rain && sv.temp)) return this.hint(H.measureFirst ?? '');
        play('page');
        return this.onPlace('diary');
      }
      default:
        return super.isleAct(a);
    }
  }

  /**
   * The punt where you left it, as a box to tap or point at: where it stands, how high and half how wide it is.
   * On a waterway that runs north-south it lies lengthwise, so it is narrow and tall (as drawn in `drawJobs`).
   */
  private puntBox(): { art: string; x: number; y: number; h: number; wide: number; pic?: { art: string; h: number } } {
    const [x, y] = this.sv.punt;
    const r = this.puntNear(x, y).reach;
    // Drawn from half its length below where it lies to half its length above (flipped when it came going south).
    // Lengthwise it gets an outline of its own picture.
    if (r.tall) return { art: 'punter-op', x, y: this.puntLies(r, y) + PUNT_UP_H / 2, h: PUNT_UP_H, wide: 22, pic: { art: 'punter-op', h: PUNT_UP_H } };
    return { art: 'punter', x, y, h: PUNT_TALL, wide: PUNT_H / 2 };
  }

  /** Standing on the islet of the height pole (with a little room: its bank counts too). */
  private onIslet(): boolean {
    const il = this.wd.islet;
    return ((this.p.x - il.x) / (il.rx + 16)) ** 2 + ((this.p.y - il.y) / (il.ry + 16)) ** 2 <= 1;
  }

  // ---------- the learning screens ----------

  poleSpec(): PoleSpec {
    return { kid: playerKid(this.look) };
  }

  /** The height pole screen closed: `ok` when you measured yourself and saw where the sea stands. */
  poleDone(ok: boolean) {
    const [x, y] = this.wd.pole;
    this.poked.set('pole', { t0: this.time, how: 'bounce' });
    if (!ok || this.sv.pole) return;
    this.sv.pole = true;
    if (!this.score('punt', x, y - POLE_H)) this.save();
  }

  meterSpec(): MeterSpec {
    const rain = this.meterKind === 'rain';
    return { kind: this.meterKind, value: rain ? RAIN_MM : TEMP_C, usual: rain ? RAIN_USUAL : TEMP_TROPICAL, again: rain ? this.sv.rain : this.sv.temp };
  }

  jamSpec(): JamSpec {
    return { seed: this.jamAt, n: 4 + (this.jamAt % 2) };
  }

  /** The branch jam screen closed: `ok` when every branch is in the punt. Then the branch comes out of the water here too. */
  jamDone(ok: boolean) {
    const sv = this.sv;
    const wd = this.wd;
    const i = this.jamAt;
    this.jamAt = -1;
    if (!ok || !sv.drift.includes(i)) return;
    const [x, y] = wd.drift[i];
    const H = this.wt.hints;
    sv.drift = sv.drift.filter((k) => k !== i);
    this.lifts.push({ x, y, t0: this.time, flip: i % 2 === 1 });
    play('splash');
    play('drip', { at: 0.3 });
    play('thump', { at: LIFT_T - 0.1 });
    for (const big of [1.4, 2.2]) this.rings.push({ x, y: y + 4, t0: this.time, big });
    const left = sv.drift.length;
    if (!left) {
      this.note(H.allClear ?? '');
      this.earn(2, x, y - 40);
    } else this.note(fmt((left === wd.drift.length - 1 ? H.fishWhy : H.fished) ?? '', { n: left }));
    this.save();
  }

  /** An instrument screen closed: `ok` when it was read right. */
  meterDone(ok: boolean) {
    const sv = this.sv;
    const rain = this.meterKind === 'rain';
    const [x, y] = rain ? this.wd.rainGauge : this.wd.hut;
    this.poked.set(rain ? 'rain' : 'hut', { t0: this.time, how: 'bounce' });
    if (!ok || (rain ? sv.rain : sv.temp)) return;
    if (rain) sv.rain = true;
    else sv.temp = true;
    if (sv.rain && sv.temp) this.note(this.wt.hints.toKoos ?? '');
    if (!this.score('weather', x, y - (rain ? RAIN_H : HUT_H))) this.save();
  }

  bookSpec(): BookSpec {
    const again = this.sv.charts >= BOOK_PAGES;
    return { from: again ? 0 : this.sv.charts, again };
  }

  /** The weather diary closed: `pages` is how many of its pages are done now. */
  bookDone(pages: number) {
    const sv = this.sv;
    const [x, y] = this.wd.diary;
    this.poked.set('diary', { t0: this.time, how: 'bounce' });
    let changed = false;
    while (sv.charts < Math.min(pages, BOOK_PAGES)) {
      sv.charts += 1;
      changed = true;
      this.score('weather', x, y - DIARY_H);
    }
    if (changed) this.save();
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    const task = this.task();
    if (!task || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const sv = this.sv;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    if (task === 'punt') return { ...base, steps: [step(0, sv.jacket), step(1, sv.landed), step(2, sv.pole)] };
    if (task === 'weather') return { ...base, steps: [step(0, sv.rain), step(1, sv.temp), step(2, sv.charts >= BOOK_PAGES, { n: sv.charts, of: BOOK_PAGES })] };
    for (const f of this.features) {
      const card = f.job?.(base);
      if (card) return card;
    }
    return base;
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if (!task || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.sv;
    const wd = this.wd;
    if (task === 'punt') {
      if (!sv.jacket) return { x: wd.rack[0], y: wd.rack[1], h: RACK_H };
      // The pole stands on the islet: on it, the arrow shows the pole; in the punt, the jetty; anywhere else, the punt.
      if (!this.punting && this.onIslet()) return { x: wd.pole[0], y: wd.pole[1], h: POLE_H };
      if (this.punting) return { x: wd.landing, y: this.canal.y, h: 70 };
      const b = this.puntBox();
      return { x: b.x, y: b.y, h: b.h, wide: b.wide > 40 };
    }
    if (task === 'weather') {
      if (!sv.rain) return { x: wd.rainGauge[0], y: wd.rainGauge[1], h: RAIN_H };
      if (!sv.temp) return { x: wd.hut[0], y: wd.hut[1], h: HUT_H };
      return { x: wd.diary[0], y: wd.diary[1], h: DIARY_H };
    }
    for (const f of this.features) {
      const to: Target | null | undefined = f.target?.();
      if (to !== undefined) return to;
    }
    // A later job that is not built yet.
    return null;
  }

  /**
   * The life jacket is a piece of clothing: once you have taken one from the rack you wear it over your own
   * clothes, everywhere on Waterland. It is the island's, so on another island you do not have it on.
   */
  dress() {
    const { over: _, ...own } = this.look;
    this.look = this.sv?.jacket ? { ...own, over: 'vest' } : own;
    for (const f of this.features ?? []) f.dressed?.();
  }

  override setStyle(style: Style) {
    for (const f of this.features) f.restyle?.();
    super.setStyle(style);
    this.dress();
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    this.punting = false;
    super.debugJob(to);
    if (to === 'points') return;
    const past = (task: WaterTask) => to > this.jobOf(task);
    const sv = this.sv;
    sv.jacket = sv.landed = sv.pole = past('punt');
    sv.punt = [past('punt') ? this.wd.landing : this.wd.mooring, this.canal.y];
    this.puntV = 0;
    sv.rain = sv.temp = past('weather');
    sv.charts = past('weather') ? BOOK_PAGES : 0;
    this.dress();
    if (!this.walkable(this.p.x, this.p.y)) {
      this.p.x = this.g.start.x;
      this.p.y = this.g.start.y;
    }
    for (const f of this.features) f.debugJob?.(to);
    this.save();
  }

  // ---------- the water ----------

  inField(x: number, y: number): boolean {
    return this.wd.fields.some((f) => x > f.x && x < f.x + f.w && y > f.y && y < f.y + f.h);
  }

  /** You cannot walk through the river or a ditch: only over the bridge and the planks. In the punt it is the other way round. */
  /** How high the child stands off the ground (public for the jobs: the heat goggles go with it). */
  override playerLift(): number {
    return super.playerLift();
  }

  override walkable(x: number, y: number): boolean {
    if (this.punting) return this.onWater(x, y);
    // A bridge that is up (or on its way) is no way across.
    if (this.bridges.some((b) => b.open > 0 && this.onBridge(b, x, y))) return false;
    return super.walkable(x, y) && !this.waters.wet(x, y);
  }

  /** Whether (x, y) lies on the deck of bridge `b` as it lies down, `pad` wider all round. */
  private onBridge(b: Bridge, x: number, y: number, pad = 0): boolean {
    return x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad;
  }

  /** A job may send an animal somewhere of its own (heat: into the shade, the cat to her water bowl). */
  protected override roamNext(a: Animal, r: Roam, solids: Circle[]): Roamed {
    for (const f of this.features) {
      const to = f.roam?.(a, r, solids);
      if (to) return to;
    }
    return super.roamNext(a, r, solids);
  }

  override animalMay(x: number, y: number): boolean {
    return super.animalMay(x, y) && !this.waters.wet(x, y, 10);
  }

  protected override speed(): number {
    let k = 1;
    for (const g of this.features) if (g.speed) k *= g.speed();
    return super.speed() * (this.punting ? 1.15 : this.wading >= 0 ? WADE_SPEED : 1) * k;
  }

  /** In a puddle your steps slosh. */
  protected override ground(): Ground {
    for (const g of this.features) {
      const on = g.ground?.();
      if (on) return on;
    }
    return this.wading >= 0 ? 'water' : super.ground();
  }

  /** What the weather asks of the water right now, fading from the weather before; and what the jobs done change about it. */
  wanted(): Levels {
    const now = WX_WATER[this.wx ?? 'partly'];
    const before = this.wxPrev ? WX_WATER[this.wxPrev] : now;
    const a = this.wx ? fadeOf(this.wxPrev, this.wx, this.time - this.wxAt) : 1;
    const of = (k: keyof Levels) => before[k] + (now[k] - before[k]) * a;
    const want: Levels = { river: of('river'), ditch: of('ditch'), sea: of('sea'), rain: of('rain'), dry: of('dry') };
    // Room for the river: with the side channel dug, a high river spreads out and stays lower.
    if (want.river > HIGH) want.river = HIGH + (want.river - HIGH) * (1 - ROOM * this.guard('river'));
    // The weirs hold water in the ditches through a dry spell, and the wet marsh keeps the ground from drying out.
    const held = this.guard('drought');
    want.ditch = Math.max(want.ditch, 0.42 * held * want.dry);
    want.dry *= 1 - 0.85 * held;
    for (const f of this.features ?? []) f.wanted?.(want);
    return want;
  }

  /** How full the weather and the jobs want a low place to be. */
  protected basinWant(b: Basin, lv: Levels): number {
    const open = 1 - (b.fix ? this.guard(b.fix) : 0);
    if (b.from === 'rain') return lv.rain * open;
    const at = b.at ?? 0.6;
    return clamp(((b.from === 'river' ? lv.river : lv.sea) - at) / (1 - at)) * open;
  }

  /** The part of a low place that is under water now, as an oval. */
  pool(i: number): { x: number; y: number; rx: number; ry: number } {
    const b = this.wd.basins[i];
    const k = Math.sqrt(this.fill[i]);
    return { x: b.x, y: b.y, rx: b.rx * k, ry: b.ry * k };
  }

  protected poolAt(x: number, y: number): number {
    return this.wd.basins.findIndex((_, i) => {
      if (this.fill[i] < WADE) return false;
      const o = this.pool(i);
      return ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 0.85;
    });
  }

  protected waterOn(dt: number) {
    if (!this.wx) return;
    const want = this.wanted();
    if (!this.lv) {
      // Arriving: the water is where this weather has it, puddles and all.
      this.lv = { ...want };
      this.fill = this.wd.basins.map((b) => this.basinWant(b, want));
    }
    const lv = this.lv;
    lv.river = ease(lv.river, want.river, RISE * dt, FALL * dt);
    lv.ditch = ease(lv.ditch, want.ditch, RISE * dt, FALL * dt);
    lv.sea = ease(lv.sea, want.sea, RISE * dt, FALL * dt);
    lv.rain = ease(lv.rain, want.rain, 0.2 * dt, 0.2 * dt);
    lv.dry = ease(lv.dry, want.dry, 0.02 * dt, 0.05 * dt);
    this.wd.basins.forEach((b, i) => {
      this.fill[i] = ease(this.fill[i], this.basinWant(b, lv), FILL * dt, (DRAIN + 0.05 * lv.dry) * this.flow() * dt);
    });

    // Wading: slower, with rings around your feet, and the first time a word about why the water stands here.
    const was = this.wading;
    this.wading = this.punting ? -1 : this.poolAt(this.p.x, this.p.y);
    if (this.wading >= 0) {
      const b = this.wd.basins[this.wading];
      if (was < 0) play('splash');
      if (this.p.moving && this.time > this.nextStep) {
        this.rings.push({ x: this.p.x + (Math.random() - 0.5) * 10, y: this.p.y + 2, t0: this.time, big: 1.5 });
        this.nextStep = this.time + 0.22;
      }
      const why = `wade-${b.fix ?? b.from}`;
      if (!this.told.has(why) && this.wt.hints[why] && !this.dialog) {
        this.told.add(why);
        this.note(this.wt.hints[why]);
        this.toast!.until = this.time + 5;
      }
    }
    // Raindrops on the water that is in view.
    if (lv.rain > 0.05 && this.rings.length < 70) {
      const viewW = this.vw / this.zoom;
      const viewH = this.vh / this.zoom;
      for (let n = 0; n < 3; n++) {
        if (Math.random() > lv.rain * 0.7) continue;
        const x = this.cam.x + Math.random() * viewW;
        const y = this.cam.y + Math.random() * viewH;
        if (this.waters.wet(x, y, -6) || this.poolAt(x, y) >= 0 || this.inPond(x, y, -6)) this.rings.push({ x, y, t0: this.time, big: 0.7 + Math.random() * 0.5 });
      }
    }
    this.rings = this.rings.filter((r) => this.time - r.t0 < RING_T);
    this.lifts = this.lifts.filter((l) => this.time - l.t0 < LIFT_T);
  }

  protected override ambient(dt: number) {
    for (const f of this.features ?? []) f.prepare?.(dt);
    super.ambient(dt);
    this.tidyUp();
    this.puntTick = dt || this.puntTick;
    this.waterOn(dt);
    this.puntOn(dt);
    this.driftOn();
    for (const f of this.features) f.ambient?.(dt);
  }

  /** How freely the water runs off through the waterways (0.5-1): branches that drifted in hold it up. */
  private flow(): number {
    return 1 - 0.5 * (this.sv.drift.length / Math.max(1, this.wd.drift.length));
  }

  /** A storm that begins blows new branches into the water (not right under the punt). */
  private driftOn() {
    const wx = this.wx;
    if (wx === this.wxWas) return;
    const first = this.wxWas === null;
    this.wxWas = wx;
    if (wx !== 'storm' || first) return;
    const sv = this.sv;
    const back = this.wd.drift.map((_, i) => i).filter((i) => sv.drift.includes(i) || !this.punting || Math.hypot(this.wd.drift[i][0] - this.p.x, this.wd.drift[i][1] - this.p.y) > 220);
    if (back.length === sv.drift.length) return;
    sv.drift = back;
    if (sv.jacket) this.note(this.wt.hints.stormDrift ?? '');
    this.save();
  }

  /** People walking about that a job knows (the beach walkers of the dunes). */
  override passerby(who: string): Passer | null {
    for (const f of this.features) {
      const p = f.passerby?.(who);
      if (p !== undefined) return p;
    }
    return super.passerby(who);
  }

  /** The gauge in the river tells how high the water stands. */
  protected override scenery(poke: (p: Poke, range?: number) => void) {
    // A job may keep a thing from being offered for now (see WaterFeature.hidesPoke).
    const given = poke;
    poke = (p, range) => (this.features.some((f) => f.hidesPoke?.(p)) ? undefined : given(p, range));
    super.scenery(poke);
    for (const f of this.features) f.scenery?.(poke);
    const [x, y] = this.wd.gauge;
    const r = this.lv?.river ?? CALM.river;
    const say = r < 0.28 ? 'peil-laag' : r < 0.6 ? 'peil-gewoon' : r < 0.86 ? 'peil-hoog' : 'peil-vol';
    poke({ key: 'gauge', x, y, tall: GAUGE_H, art: 'water', verb: 'look', how: 'bounce', say, colour: '#5cc8f4' }, 96);
  }

  // ---------- drawing ----------

  protected override ridges(): Ridge[] {
    return this.dikeRidge ? [this.dikeRidge] : [];
  }

  /** How high the dike is at `x`: all the same, running out at its two ends. (The dike job has a low stretch.) */
  dikeHeight(x: number): number {
    const line = this.waters.dike;
    const e = Math.min(1, Math.max(0, Math.min(x - line[0][0], line[line.length - 1][0] - x) / 110));
    let h = DIKE_RISE * e * e * (3 - 2 * e);
    for (const f of this.features ?? []) if (f.dikeHeight) h = f.dikeHeight(x, h);
    return h;
  }

  protected override talk(id: string, a: Inter) {
    for (const f of this.features) if (f.talk?.(id, a)) return;
    super.talk(id, a);
  }

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    for (const f of this.features) f.drawUnder?.(inView, pulse);
    const ctx = this.ctx;
    const t = this.time;
    const h = Math.min(1, this.shown / 100);
    const th = this.g.theme;
    const lv = this.lv ?? CALM;
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    // A swollen river is brown with the earth it carries.
    const flood = clamp((lv.river - 0.6) / 0.4);
    const water = mix(tone(th.pond), '#8a8468', 0.24 * flood);
    const mud = mix('#857861', '#a58d68', h);
    const stroke = (path: Path2D, width: number, colour: string) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke(path);
    };
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.setLineDash([]);

    // The dunes: humps of sand, lighter on top, with a shaded foot.
    const sand = tone(th.sand);
    for (const d of this.wd.dunes) {
      if (!inView(d.x, d.y, d.rx)) continue;
      ctx.fillStyle = mix(sand, '#7a6a4a', 0.22);
      ellipse(ctx, d.x, d.y + 10, d.rx, d.ry);
      ctx.fill();
      ctx.fillStyle = mix(sand, '#ffffff', 0.12);
      ellipse(ctx, d.x, d.y, d.rx, d.ry);
      ctx.fill();
      ctx.fillStyle = mix(sand, '#ffffff', 0.34);
      ellipse(ctx, d.x - d.rx * 0.12, d.y - d.ry * 0.3, d.rx * 0.62, d.ry * 0.46);
      ctx.fill();
    }

    // The fields: rows of crops on dark earth. After a long dry spell the earth turns pale and cracks.
    const dry = clamp((lv.dry - 0.3) / 0.6);
    this.wd.fields.forEach((f, n) => {
      if (!inView(f.x + f.w / 2, f.y + f.h / 2, f.w)) return;
      ctx.fillStyle = mix(mix('#8f7b58', '#9a7648', h), '#d2bc8c', 0.6 * dry);
      ctx.beginPath();
      ctx.roundRect(f.x, f.y, f.w, f.h, 10);
      ctx.fill();
      ctx.strokeStyle = mix(mix('#8d9460', '#58b848', h), '#b8a866', 0.75 * dry);
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let y = f.y + 22; y < f.y + f.h - 10; y += 26) {
        ctx.moveTo(f.x + 16, y);
        ctx.lineTo(f.x + f.w - 16, y);
      }
      ctx.stroke();
      if (dry > 0.02) {
        ctx.strokeStyle = `rgba(92,70,42,${0.75 * dry})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          let x = f.x + 20 + rnd(n * 50 + k) * (f.w - 40);
          let y = f.y + 14 + rnd(n * 50 + k + 20) * (f.h - 50);
          ctx.moveTo(x, y);
          for (let s = 0; s < 3; s++) {
            x += (rnd(n * 90 + k * 7 + s) - 0.5) * 44;
            y += 8 + rnd(n * 70 + k * 5 + s) * 12;
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }
    });

    // The ditches: a dark bank, a muddy bed, and as much water as the weather left in them.
    ctx.lineCap = 'square';
    const dh = this.wd.ditchHalf;
    stroke(this.ditchPath, dh * 2 + 6, tone(th.grassEdge));
    stroke(this.ditchPath, dh * 2 - 2, mud);
    stroke(this.ditchPath, Math.max(3, (dh * 2 - 4) * clamp(lv.ditch)), water);
    // The canal: deep enough for the punt whatever the weather, so its water never goes all the way down.
    // Bank, bed and water each for all of them at once, pools and all, so they run into each other.
    const ch = this.canal.half;
    const level = 0.66 + 0.34 * clamp(lv.ditch);
    const pools = (grow: number, colour: string) => {
      ctx.fillStyle = colour;
      for (const o of this.wd.pools) {
        ellipse(ctx, o.x, o.y, o.rx + grow, o.ry + grow);
        ctx.fill();
      }
    };
    stroke(this.canalPath, ch * 2 + 6, tone(th.grassEdge));
    pools(3, tone(th.grassEdge));
    stroke(this.canalPath, ch * 2 - 2, mud);
    pools(-1, mud);
    stroke(this.canalPath, (ch * 2 - 4) * level, water);
    pools(-2 - (1 - level) * ch, water);
    // The islet of the height pole: a bank, then grass, with water all round it.
    const il = this.wd.islet;
    ctx.fillStyle = mud;
    ellipse(ctx, il.x, il.y + 3, il.rx + 5, il.ry + 5);
    ctx.fill();
    ctx.fillStyle = tone(th.grassEdge);
    ellipse(ctx, il.x, il.y + 1, il.rx + 1, il.ry + 1);
    ctx.fill();
    ctx.fillStyle = tone(th.grass);
    ellipse(ctx, il.x, il.y - 2, il.rx - 4, il.ry - 5);
    ctx.fill();
    ctx.save();
    ctx.setLineDash([18, 70]);
    ctx.lineCap = 'round';
    ctx.lineDashOffset = -t * 9;
    ctx.translate(0, -ch * 0.3);
    stroke(this.canalPath, 2.5, `rgba(255,255,255,${0.18 + 0.2 * h})`);
    ctx.restore();
    ctx.setLineDash([]);

    // The river, from coast to coast: its bed is always as wide; the water in it is not.
    ctx.save();
    ctx.clip(this.sand);
    ctx.lineCap = 'butt';
    const rh = this.wd.river.half;
    stroke(this.riverPath, rh * 2 + 12, tone(th.grassEdge));
    stroke(this.riverPath, rh * 2, mud);
    const wide = rh * 2 * (0.52 + 0.48 * clamp(lv.river));
    stroke(this.riverPath, wide, water);
    // It flows west, to the sea: light streaks drift along with it.
    ctx.setLineDash([26, 58]);
    ctx.lineCap = 'round';
    for (const [off, phase] of [[-0.26, 0], [0.05, 31], [0.3, 57]]) {
      ctx.save();
      ctx.translate(0, off * wide);
      ctx.lineDashOffset = t * (14 + 30 * lv.river) + phase;
      stroke(this.riverPath, 3.5, `rgba(255,255,255,${0.2 + 0.2 * h})`);
      ctx.restore();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // The dike: a long, high grassy bank (raised ground: what stands on it stands higher). Its slope to the
    // river faces you and lies in the shade, its crest catches the light.
    const vx0 = this.cam.x - 40;
    const vx1 = this.cam.x + this.vw / this.zoom + 40;
    drawRidge(ctx, this.dikeRidge, tone(th.grass), vx0, vx1);
    // The path climbs over it.
    for (const [x] of this.wd.dikePaths) {
      if (x < vx0 - 30 || x > vx1 + 30) continue;
      drawRidge(ctx, this.dikeRidge, tone(th.pathEdge), vx0, vx1, [x - 25, x + 25]);
      drawRidge(ctx, this.dikeRidge, tone(th.path), vx0, vx1, [x - 20, x + 20]);
    }

    // The low places: water stands where there is more than the island can cope with.
    this.wd.basins.forEach((b, i) => {
      if (this.fill[i] < 0.02 || !inView(b.x, b.y, b.rx)) return;
      const o = this.pool(i);
      const deep = this.fill[i];
      // A darker wet rim, then the water itself.
      ctx.globalAlpha = 0.6 + 0.32 * deep;
      ctx.fillStyle = mix(b.from === 'rain' ? tone(th.pond) : water, '#2f4f6e', 0.3);
      ellipse(ctx, o.x, o.y + 3, o.rx + 4, o.ry + 3);
      ctx.fill();
      ctx.fillStyle = b.from === 'rain' ? tone(th.pond) : water;
      ellipse(ctx, o.x, o.y, o.rx, o.ry);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.22 + 0.3 * h})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const [ox, oy, r] of [[-0.42, -0.2, 0.2], [0.3, 0.22, 0.16], [0.55, -0.3, 0.1]]) {
        ctx.beginPath();
        ctx.ellipse(o.x + ox * o.rx + Math.sin(t * 1.3 + ox * 9) * 3, o.y + oy * o.ry, r * o.rx, r * o.ry, 0, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
      }
    });

    // The landing stages on the canal: where the punt lies at first, and where it has to go.
    const bank = this.canal.y - this.canal.half + 2;
    const stages: { x: number; y: number; tall?: boolean }[] = [{ x: this.wd.mooring, y: bank }, { x: this.wd.landing, y: bank }, ...this.wd.stages];
    for (const g of stages) if (inView(g.x, g.y, 120)) this.drawStage(g.x, g.y, g.tall);

    // The bridge over the river and the planks over the ditches.
    this.wd.crossings.forEach((c, i) => {
      if (!inView(c.x, c.y, 200)) return;
      if (c.over === 'river') return drawPier(ctx, c.x + 4, c.y, c.w - 8, c.h);
      // The drawbridges stand up when they open: then they are drawn with the things. Down, they lie flat on
      // the ground, under whoever walks over them.
      const b = this.bridges.find((k) => k.i === i);
      if (!b) this.drawPlank(i);
      else if (b.open === 0) this.drawBridge(b);
    });

    // Rings on the water: raindrops, and your own steps when you wade.
    ctx.lineWidth = 2;
    for (const r of this.rings) {
      const q = (t - r.t0) / RING_T;
      ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`;
      ellipse(ctx, r.x, r.y, (3 + 16 * q) * r.big, (1.5 + 7 * q) * r.big);
      ctx.stroke();
    }
    ctx.restore();
    super.drawFlat(inView, pulse);
    for (const f of this.features) f.drawFlat?.(inView, pulse);
  }

  /** A plank bridge over a ditch: the boards lie across the way you walk. */
  protected drawPlank(i: number) {
    const ctx = this.ctx;
    const c = this.wd.crossings[i];
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#c6935c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4, 4);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (this.waters.across[i]) for (let y = c.y + 12; y < c.y + c.h - 6; y += 10) { ctx.moveTo(c.x + 4, y); ctx.lineTo(c.x + c.w - 4, y); }
    else for (let x = c.x + 12; x < c.x + c.w - 6; x += 10) { ctx.moveTo(x, c.y + 4); ctx.lineTo(x, c.y + c.h - 4); }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * A drawbridge over the canal, hinged on the town side. Down, it is a deck of planks with a rail on each
   * side. Going up, its far end rises: seen from where we look it gets shorter, stands on its edge, and then
   * shows its underside, standing up on the bank.
   */
  protected drawBridge(b: Bridge) {
    if (b.reach.tall) return this.drawBridgeTall(b);
    const ctx = this.ctx;
    // A soft start and stop, with a little bounce at the top.
    const q = b.open * b.open * (3 - 2 * b.open);
    const ang = q * 1.38;
    const far = b.h * (Math.cos(ang) - 0.92 * Math.sin(ang));
    const under = far < 0;
    const x0 = b.x + 2, x1 = b.x + b.w - 2;
    const yh = b.y + 2;
    const yf = yh + far + (under ? 0 : -4 * q);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    // Its shadow on the water slides away under it as it lifts.
    if (q > 0.02 && q < 0.98) {
      ctx.fillStyle = `rgba(20,40,70,${0.16 * (1 - q)})`;
      ctx.fillRect(x0 + 4, yh + 6, x1 - x0 - 8, (b.h - 8) * Math.cos(ang));
    }
    // The deck.
    ctx.fillStyle = under ? '#9a6a3c' : '#c6935c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x0, Math.min(yh, yf), x1 - x0, Math.max(3, Math.abs(yf - yh)), 3);
    ctx.fill();
    ctx.stroke();
    const top = Math.min(yh, yf), bottom = Math.max(yh, yf);
    if (bottom - top > 8) {
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (under) {
        // Two beams hold the planks together underneath.
        for (const k of [0.3, 0.7]) { const x = x0 + (x1 - x0) * k; ctx.moveTo(x, top + 3); ctx.lineTo(x, bottom - 3); }
      } else {
        const gap = 10 * Math.max(0.35, (bottom - top) / b.h);
        for (let y = top + gap; y < bottom - 3; y += gap) { ctx.moveTo(x0 + 2, y); ctx.lineTo(x1 - 2, y); }
      }
      ctx.stroke();
      // The rails along both sides.
      ctx.fillStyle = under ? '#7d5330' : '#a8763f';
      ctx.lineWidth = 2;
      for (const x of [x0 - 1, x1 - 5]) {
        ctx.beginPath();
        ctx.roundRect(x, top - 1, 6, bottom - top + 2, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    // The hinge posts on the bank, red and white so you see from afar that this bridge can move.
    for (const x of [x0 - 4, x1 - 6]) {
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x, yh - 20, 10, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#e8483f';
      ctx.fillRect(x + 1, yh - 14, 8, 6);
      ctx.beginPath();
      ctx.roundRect(x, yh - 20, 10, 24, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * The same over a waterway that runs north: hinged on its east bank, the west end rises. We look at it from
   * the south, so going up it swings in towards the bank and stands there on its edge.
   */
  protected drawBridgeTall(b: Bridge) {
    const ctx = this.ctx;
    const q = b.open * b.open * (3 - 2 * b.open);
    const ang = q * 1.38;
    const len = b.w - 4;
    const hx = b.x + b.w - 2;
    const fx = hx - len * Math.cos(ang);
    const lift = len * Math.sin(ang) * 0.92;
    const y0 = b.y + 2, y1 = b.y + b.h - 2;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    // Its shadow on the water shrinks away under it as it lifts.
    if (q > 0.02 && q < 0.98) {
      ctx.fillStyle = `rgba(20,40,70,${0.16 * (1 - q)})`;
      ctx.fillRect(fx, y0 + 6, hx - fx - 4, y1 - y0 - 2);
    }
    const deck = (drop: number) => {
      ctx.beginPath();
      ctx.moveTo(hx, y0);
      ctx.lineTo(fx, y0 - lift);
      ctx.lineTo(fx, y1 - lift + drop);
      ctx.lineTo(hx, y1 + drop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    // The side we look at, then the deck on top of it.
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#9a6a3c';
    deck(5);
    ctx.fillStyle = '#c6935c';
    deck(0);
    // The planks lie across the way you walk.
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const n = Math.round(len / 10);
    for (let k = 1; k < n; k++) {
      const x = hx + ((fx - hx) * k) / n;
      const up = (lift * k) / n;
      ctx.moveTo(x, y0 - up + 2);
      ctx.lineTo(x, y1 - up - 2);
    }
    ctx.stroke();
    // The rails along both sides.
    ctx.lineCap = 'round';
    for (const y of [y0, y1]) {
      for (const [width, colour] of [[7, INK], [3.5, '#a8763f']] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(hx - 2, y - 3);
        ctx.lineTo(fx + 2, y - lift - 3);
        ctx.stroke();
      }
    }
    // The hinge posts on the bank, red and white.
    ctx.strokeStyle = INK;
    for (const y of [y0 - 3, y1 + 5]) {
      ctx.lineWidth = 2.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(hx - 2, y - 20, 10, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#e8483f';
      ctx.fillRect(hx - 1, y - 14, 8, 6);
      ctx.beginPath();
      ctx.roundRect(hx - 2, y - 20, 10, 24, 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A little landing stage on the bank with a mooring post, its middle at (x, y). `tall`: along a waterway that runs north. */
  protected drawStage(x: number, y: number, tall = false) {
    const ctx = this.ctx;
    const [w, h] = tall ? [24, 68] : [68, 24];
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#c6935c';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, 4);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let k = -22; k <= 22; k += 11) {
      if (tall) { ctx.moveTo(x - w / 2 + 2, y + k); ctx.lineTo(x + w / 2 - 2, y + k); }
      else { ctx.moveTo(x + k, y - h / 2 + 2); ctx.lineTo(x + k, y + h / 2 - 2); }
    }
    ctx.stroke();
    // The post, with a white band so you see it from afar.
    const [px, py] = tall ? [x - 5, y - h / 2 - 24] : [x + 36, y - 28];
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.roundRect(px, py, 10, 36, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px + 1.5, py + 6, 7, 7);
    ctx.restore();
  }

  /** In the punt: you stand at the back with a life jacket on and push it along with the pole. */
  protected override drawRider(x: number, gy: number, held?: () => void) {
    if (!this.punting) return super.drawRider(x, gy, held);
    if (this.way === 'n' || this.way === 's') return this.drawRiderTall(x, gy, held);
    const ctx = this.ctx;
    const t = this.time;
    const flip = this.way === 'w';
    const dir = flip ? -1 : 1;
    const half = PUNT_H / 2;
    const bob = Math.sin(t * 2.2) * 1.2;
    const px = x - dir * half * 0.42;
    // You stand on the floor of the punt: in front of its far rim, your feet behind the near one.
    const py = gy + PUNT_FLOOR + bob;
    const base = gy + 12 + bob;
    this.sprite('punter', x, base, PUNT_H, { flip, shadow: false });
    drawPerson(ctx, px, py, this.look, { facing: 'side', flip, phase: 0, moving: false, time: t }, held);
    // The pole, held in front of you: set in the water behind the punt, pushed away until it trails; and again.
    const push = this.p.moving ? (this.rideDist * 0.012) % 1 : 0.2;
    const handX = px + dir * 8;
    const handY = py - 34;
    const footX = px - dir * (26 + 46 * push);
    const footY = gy + 14;
    const len = Math.hypot(handX - footX, handY - footY) || 1;
    const topX = handX + ((handX - footX) / len) * 58;
    const topY = handY + ((handY - footY) / len) * 58;
    // The near side again, over your feet.
    const k = PUNT_H / PUNT_ART.size;
    ctx.save();
    ctx.beginPath();
    PUNT_ART.rail.forEach(([c, r], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + dir * (c - PUNT_ART.size / 2) * k, base + (r - PUNT_ART.keel) * k));
    ctx.lineTo(x + dir * PUNT_H, base + 10);
    ctx.lineTo(x - dir * PUNT_H, base + 10);
    ctx.closePath();
    ctx.clip();
    this.sprite('punter', x, base, PUNT_H, { flip, shadow: false });
    ctx.restore();
    // The pole goes into the water on the near side, so over the hull.
    ctx.save();
    ctx.lineCap = 'round';
    for (const [width, colour] of [[7, INK], [3.5, '#d9a865']] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(footX, footY);
      ctx.lineTo(topX, topY);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Where the punt is drawn on a waterway that runs north: at the corner with the dike canal it stays clear of the far bank. */
  private puntLies(r: Reach, y: number): number {
    return r.tall ? Math.min(y, r.to - 32) : y;
  }

  /** The same on a waterway that runs north or south: we look into the punt from above, and you stand at its stern. */
  private drawRiderTall(x: number, gy: number, held?: () => void) {
    const ctx = this.ctx;
    const t = this.time;
    const north = this.way === 'n';
    const y = this.puntLies(this.reach, gy);
    const half = PUNT_UP_H / 2;
    const bob = Math.sin(t * 2.2) * 1.2;
    this.sprite('punter-op', x, y + (north ? half : -half) + bob, PUNT_UP_H, { shadow: false, squash: north ? 1 : -1 });
    // Your feet on its floor, near the stern.
    const py = y + (north ? half * 0.56 : -half * 0.08) + bob;
    // The pole on your right: set in the water behind the punt, pushed away until it trails; and again.
    const push = this.p.moving ? (this.rideDist * 0.012) % 1 : 0.2;
    const pole = () => {
      const handX = x + 12;
      const handY = py - 34;
      const footX = x + 24;
      const footY = north ? py + 22 + 32 * push : py - 78 - 20 * push;
      const len = Math.hypot(handX - footX, handY - footY) || 1;
      const reach = north ? 54 : -30;
      ctx.save();
      ctx.lineCap = 'round';
      for (const [width, colour] of [[7, INK], [3.5, '#d9a865']] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(footX, footY);
        ctx.lineTo(handX + ((handX - footX) / len) * reach, handY + ((handY - footY) / len) * reach);
        ctx.stroke();
      }
      ctx.restore();
    };
    // Going south the pole trails behind you, so it is drawn first.
    if (!north) pole();
    drawPerson(ctx, x, py, this.look, { facing: north ? 'up' : 'down', flip: false, phase: 0, moving: false, time: t }, held);
    if (north) pole();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    this.drawJobs(add);
    for (const f of this.features) f.drawThings?.(add, seeThrough, pulse);
    const ctx = this.ctx;
    const [gx, gy] = this.wd.gauge;
    add(gx, gy, () => {
      // The gauge: a striped pole in the river. The higher the water, the less of it shows.
      const lv = this.lv ?? CALM;
      const w = this.wob('gauge');
      const under = 14 + (GAUGE_H - 26) * clamp(lv.river);
      ctx.save();
      ctx.translate(gx, gy - (w.lift || 0));
      ctx.rotate(w.rot || 0);
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-7, -GAUGE_H, 14, GAUGE_H, 3);
      ctx.fill();
      ctx.fillStyle = '#e8483f';
      for (let y = 10; y < GAUGE_H - 6; y += 20) ctx.fillRect(-7, -GAUGE_H + y, 14, 10);
      ctx.beginPath();
      ctx.roundRect(-7, -GAUGE_H, 14, GAUGE_H, 3);
      ctx.stroke();
      // The part that stands in the water, and the ripple where the pole comes out of it.
      ctx.fillStyle = 'rgba(70,150,200,.62)';
      ctx.fillRect(-8.5, -under, 17, under);
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 2;
      ellipse(ctx, 0, -under, 13 + Math.sin(this.time * 2.4) * 1.5, 4.5);
      ctx.stroke();
      ctx.restore();
    });
  }

  /** The things of the jobs: the rack with life jackets, the punt at its mooring, the height pole, and the weather station. */
  protected drawJobs(add: (x: number, y: number, draw: () => void) => void) {
    const sv = this.sv;
    const wd = this.wd;
    const thing = (key: string, art: string, at: P, h: number, done: boolean, base?: number) => {
      const [x, y] = at;
      add(x, y, () => {
        const w = this.wob(key);
        this.sprite(art, x, y, h, { rot: w.rot, lift: w.lift, scale: w.scale, base });
        if (done) this.drawTick(x + 18, y - h - 4, 0);
      });
    };
    const punt = this.reachedTask('punt');
    const weather = this.reachedTask('weather');
    thing('rack', 'vestenrek', wd.rack, RACK_H, false);
    thing('pole', 'peilpaal', wd.pole, POLE_H, punt && sv.pole);
    thing('rain', 'regenmeter', wd.rainGauge, RAIN_H, weather && sv.rain);
    thing('hut', 'weerhut', wd.hut, HUT_H, weather && sv.temp, 0.08);
    thing('diary', 'weerdagboek', wd.diary, DIARY_H, weather && sv.charts >= BOOK_PAGES);
    // The punt, where you left it.
    if (!this.punting) {
      const [x, y] = sv.punt;
      const r = this.puntNear(x, y).reach;
      const bob = () => Math.sin(this.time * 1.6);
      if (r.tall) {
        const south = this.way === 's';
        const ly = this.puntLies(r, y);
        add(x, ly, () => this.sprite('punter-op', x, ly + ((south ? -1 : 1) * PUNT_UP_H) / 2 + bob(), PUNT_UP_H, { shadow: false, squash: south ? -1 : 1 }));
      } else add(x, y + 6, () => this.sprite('punter', x, y + 16 + bob(), PUNT_H, { flip: this.way !== 'e', shadow: false }));
    }
    // A branch fished out: up out of the water, dripping, and over into the punt.
    for (const l of this.lifts) {
      const k = Math.min(1, (this.time - l.t0) / LIFT_T);
      const e = k * k * (3 - 2 * k);
      const [tx, ty] = this.punting ? [this.p.x, this.p.y] : sv.punt;
      const x = l.x + (tx - l.x) * e;
      const y = l.y + (ty - l.y) * e;
      const up = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 70;
      // In front of the punt, so it lands in it.
      add(x, y + 10, () => {
        const ctx = this.ctx;
        this.sprite('drijftak', x, y + DRIFT_H * 0.45, DRIFT_H * (1 - 0.35 * e), { shadow: false, lift: up, rot: Math.sin(k * 9) * 0.12, flip: l.flip });
        // Drops falling off it while it hangs in the air.
        ctx.fillStyle = '#7cc4f2';
        for (let d = 0; d < 3 && k < 0.8; d++) {
          const f = (this.time * 2.2 + d / 3) % 1;
          ctx.globalAlpha = 1 - f;
          ellipse(ctx, x - 12 + d * 12, y + DRIFT_H * 0.2 - up + f * up, 2.2, 3.2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      });
    }
    // The branches that drifted in, bobbing on the water.
    for (const i of sv.drift) {
      const [x, y] = wd.drift[i];
      add(x, y - 34, () => {
        const t = this.time;
        this.sprite('drijftak', x + Math.sin(t * 0.9 + i) * 2, y + DRIFT_H * 0.45 + Math.sin(t * 1.7 + i * 2) * 1.2, DRIFT_H, { shadow: false, rot: Math.sin(t * 0.7 + i) * 0.05, flip: i % 2 === 1 });
      });
    }
    // The drawbridges and their levers. A lever leans the other way while its bridge is up.
    for (const b of this.bridges) {
      if (b.open > 0) add(b.cx, b.reach.tall ? b.y + b.h : b.y + 1, () => this.drawBridge(b));
      const [lx, ly] = b.lever;
      add(lx, ly, () => {
        const w = this.wob(`lever${b.i}`);
        this.sprite('hendel', lx, ly, LEVER_H, { flip: b.want, rot: w.rot, lift: w.lift, scale: w.scale });
      });
    }
  }
}

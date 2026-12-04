import { fmt, type Strings } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import { play, type Ground } from '../../lib/sound';
import { drawPerson } from '../doll';
import { ellipse, type Look } from '../draw';
import type { Circle, Hud, Inter, IsleAct, Offer, Place, Poke } from '../engine';
import type { P } from '../geo';
import { IsleEngine } from '../isle';
import { count } from '../isles/progress';
import type { IsleDef, ReefTask } from '../isles/types';
import type { Style } from '../looks';
import { grade } from '../../state/age';
import type { ReefDef, ReefText } from './types';

// The base of the Koraalzee's engine: the lagoon and how you get about on it, the dive buoys, and job 1.
// Every later job is a layer on top of it, one class in its own file in this folder, each extending the one
// before (as on Waterland); the last of them is the `ReefEngine` the game runs (./index.ts). A layer
// overrides the hooks it needs and always calls `super`; what it adds is named after its task.
//
// Getting about:
//   - Swimming. With the dive gear on (a mask with a snorkel and flippers: clothing, like Waterland's life
//     jacket) you walk into the lagoon and swim. You see your head and shoulders above the water.
//   - The canoe. An outrigger canoe you paddle over the lagoon: faster than swimming, and it can tow things.
//     Tap the land from it and you paddle to the shore and step out there.
//   - Diving. At a dive buoy you go down into the dive view (ReefDive.tsx): the reef from the side, under
//     water, with an air meter. What there is to do down there comes from the layers (`diveSpec`, `dived`).
//
// Job 1 (snorkel): take the gear from Kai's rack, swim the snorkel trail of five buoys (at each, find the
// animal of that buoy: a creature card), then dive at the reef edge and make the first count on Lani's slate.

/** What is saved for the Koraalzee (IsleState.reef). `v` says which version of the island the save is from. */
type ReefSave = {
  v: number;
  /** Job 1: the gear is on; which buoys of the trail were done; the first count (null until made). */
  gear: boolean;
  trail: boolean[];
  first: Record<string, number> | null;
  /** Where the canoe lies. */
  canoe: P;
  /** The layers' own parts of the save, by task. */
  parts: Record<string, object>;
};
const REEF_V = 1;

/** The animal you look for at each buoy of the trail (art), and the animals of the count at the reef edge. */
export const TRAIL = ['clownvis', 'papegaaivis', 'zeepaardje', 'rog', 'octopus'] as const;
export const COUNT_KINDS = ['vis-zij', 'clownvis', 'papegaaivis', 'schildpad-zij'] as const;
/** The buoy at the reef edge, where the count is: the last one. */
export const EDGE = 5;

/**
 * What a dive is about, for the dive view. `find`: the animal of a trail buoy, hiding somewhere. `count`: how
 * many of each kind swim about (all to be counted). `nets`: animals caught in nets on the reef (`scissors`:
 * whether you have the net scissors with you). Without any of them it is a look around.
 */
export type DiveSpec = {
  buoy: number;
  health: number;
  look: Look;
  seed: number;
  deep: boolean;
  find?: string;
  count?: Record<string, number>;
  nets?: string[];
  scissors?: boolean;
  /** How long the air lasts (seconds): longer for the youngest. */
  air: number;
  /** Plain sand without coral heads (the seagrass meadow). */
  flat?: boolean;
  /** Plant shoots in the sand at marked spots (the seagrass meadow, coast.ts): `n` of them, drag them from the tray. `grown`: done before, the meadow stands already. `animal` comes back once all are planted. The texts come along. */
  plant?: { art: string; n: number; grown: boolean; animal?: string; say: string; where: string; good: string; done: string };
  /** Broken coral pieces lying on the sand, to pick up and take along (the nursery, warm.ts): their pictures. The texts come along. */
  pieces?: { arts: string[]; say: string; done: string };
};
/** What came of a dive: the animal found, the count made, how many animals were cut free. `planted`: shoots planted (plant). */
export type DiveResult = { found?: boolean; tally?: Record<string, number>; freed?: number; planted?: number; pieces?: number };

/** How tall things are drawn. */
const RACK_H = 96;
const BUOY_H = 60;
/** How far up the canoe's picture its rim is (part of its height): the paddler shows above it. */
const RIM = 0.5;
const CANOE_H = 46;
/** How near a buoy you have to be to go down, and to the canoe to get in. */
const BUOY_REACH = 120;
const BOARD_REACH = 120;
/** How far from the lagoon's edge still counts as at the shore (to step out of the canoe). */
const SHORE = 90;
/** Swimming is slower than walking, paddling a little faster. */
const SWIM_SPEED = 0.72;
const PADDLE_SPEED = 1.25;
/** How the canoe picks up and loses speed (per second). */
const PADDLE_INERTIA = 3;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** Blends two `#rrggbb` colours. */
const mixHex = (a: string, b: string, p: number): string => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const q = clamp(p);
  const c = (shift: number) => {
    const from = (pa >> shift) & 255;
    return Math.round(from + (((pb >> shift) & 255) - from) * q).toString(16).padStart(2, '0');
  };
  return `#${c(16)}${c(8)}${c(0)}`;
};

export class ReefBase extends IsleEngine {
  protected rd: ReefDef;
  protected rt: ReefText;
  protected sv: ReefSave;
  /** In the canoe. */
  protected canoeing = false;
  /** A tap on the land from the canoe: paddle to `water`, then step out and walk on to `land`. */
  private ashore: { water: P; land: P; want: string | null } | null = null;
  /** Which learning screen is open (see `openScreen`), and the buoy of the dive that is open. */
  protected screen = '';
  protected diveAt = -1;
  /** The job that was just finished: its tools are put away on the next step (see `tidyUp`). */
  protected tidy: ReefTask | null = null;
  /** The player's own look, before the dive gear goes on. */
  private plain: Look | null = null;
  /** Rings on the water where somebody swims or paddles. */
  protected rings: { x: number; y: number; t0: number; big: number }[] = [];
  private nextRing = 0;
  private lapAt = 0;

  constructor(
    canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void,
    def: IsleDef, index: number,
  ) {
    super(canvas, t, style, onHud, onPlace, def, index);
    this.rd = def.reef!;
    // A language that has no texts for the new Koraalzee yet speaks Dutch here, rather than break.
    const nl = NL[def.id];
    this.txt = { ...nl, ...this.txt, jobs: { ...nl.jobs, ...this.txt.jobs }, reef: this.txt.reef ?? nl.reef };
    this.rt = this.txt.reef!;
    const saved = this.st.reef as Partial<ReefSave> | undefined;
    const fresh: ReefSave = { v: REEF_V, gear: false, trail: TRAIL.map(() => false), first: null, canoe: [...this.rd.canoe], parts: {} };
    this.sv = { ...fresh, ...(saved?.v === REEF_V ? saved : {}), v: REEF_V } as ReefSave;
    this.st.reef = this.sv;
    this.dress();
    this.load(['kano', 'peddel', 'duikboei', 'duikrek', 'koraal', 'koraal-wit', 'net', 'netschaar']);
    // No grass tufts in the water.
    this.tufts = this.tufts.filter(([x, y]) => !this.inLagoon(x, y, 20));
    // Saved in a place that is water now, without the gear to swim: back to the pier.
    if (!this.walkable(this.p.x, this.p.y)) {
      this.p.x = this.st.x = def.geo.start.x;
      this.p.y = this.st.y = def.geo.start.y;
    }
  }

  // ---------- for the layers ----------

  /** A layer's own part of the save, by its task: call it once in the constructor and keep the object. */
  protected part<T extends object>(key: string, fresh: T): T {
    const part = { ...fresh, ...(this.sv.parts[key] as Partial<T> | undefined) };
    this.sv.parts[key] = part;
    return part;
  }

  /** Forgets a layer's part of the save (the testing screen jumps back): the same object, as `fresh` again. */
  protected resetPart<T extends object>(part: T, fresh: T): T {
    for (const k of Object.keys(part)) delete (part as Record<string, unknown>)[k];
    return Object.assign(part, structuredClone(fresh));
  }

  /** Opens a learning screen ('dive', 'cut', 'scale'). */
  protected openScreen(id: string) {
    this.screen = id;
    play('tap');
    this.onPlace('reef');
  }

  /** The learning screen that is open (World.tsx asks, to show it). */
  screenId(): string {
    return this.screen;
  }

  // ---------- what one part tells the later ones (each part overrides its own) ----------

  /** How many of the plastic's sources on land are closed: 0 to 3 (the plastic part: creek boom, drain grate, bin lid). */
  sourcesClosed(): number {
    return 0;
  }

  /** How clear the lagoon's water is: 0 murky to 1 clear (the clear part: the reed filter). */
  clarity(): number {
    return 0;
  }

  /** How warm the sea is at the buoys, in degrees (the warm part). */
  seaWarmth(): number {
    return 30;
  }

  /** Something to do at a place: `op` comes back in `isleAct` (prefix it with your task: 'nets.cut'). */
  protected offerIsle(offer: Offer, x: number, y: number, range: number, op: string, label: string, art: string, tall: number, extra: Partial<IsleAct> = {}) {
    offer('isle', x, y, range, { isle: { op, job: this.active(), label, art, tall, wide: this.artWide(art, tall), ...extra } });
  }

  protected jobOf(task: ReefTask): number {
    return this.def.jobs.findIndex((job) => job.kind === 'reef' && job.task === task);
  }

  protected task(): ReefTask | null {
    const job = this.def.jobs[this.active()];
    return job?.kind === 'reef' ? job.task : null;
  }

  /** The job for this task is the one at hand, or done already. */
  protected reachedTask(task: ReefTask): boolean {
    const a = this.active();
    const k = this.jobOf(task);
    return k >= 0 && (a < 0 || a >= k);
  }

  /** Counts one more for the job of this task, if it is the one at hand. */
  protected score(task: ReefTask, x: number, y: number): boolean {
    const j = this.active();
    const job = this.def.jobs[j];
    if (job?.kind !== 'reef' || job.task !== task) return false;
    this.st.jobs[j][0] += 1;
    this.reward(j, x, y);
    this.save();
    if (this.guard(task) >= 1) this.tidy = task;
    return true;
  }

  /** How far the job for this task is (0 not begun, 1 done). */
  protected guard(task: ReefTask): number {
    const j = this.jobOf(task);
    if (j < 0) return 0;
    const [n, total] = count(this.def.jobs[j], this.st.jobs[j]);
    return total ? n / total : 0;
  }

  /** Puts away what belongs to a job that is done: a tool of it, in your hands or put down somewhere. */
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

  /** How healthy the island is, from 0 to 1. */
  protected well(): number {
    return Math.min(1, this.shown / 100);
  }

  // ---------- the lagoon ----------

  /** Inside the lagoon, `pad` further out (negative: that far in from its edge). */
  protected inLagoon(x: number, y: number, pad = 0): boolean {
    const l = this.rd.lagoon;
    return ((x - l.x) / (l.rx + pad)) ** 2 + ((y - l.y) / (l.ry + pad)) ** 2 < 1;
  }

  /** How far (x, y) lies inside the lagoon's edge (negative: outside it), roughly in world units. */
  protected depthIn(x: number, y: number): number {
    const l = this.rd.lagoon;
    const q = Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry);
    return (1 - q) * Math.min(l.rx, l.ry);
  }

  /** The point on the line from the lagoon's middle through (x, y) that lies `inset` in from its edge (negative: out on the shore). */
  protected edgeToward(x: number, y: number, inset: number): P {
    const l = this.rd.lagoon;
    const a = Math.atan2((y - l.y) / l.ry, (x - l.x) / l.rx);
    const k = (r: number) => (r - inset) / r;
    return [l.x + Math.cos(a) * l.rx * k(l.rx), l.y + Math.sin(a) * l.ry * k(l.ry)];
  }

  /** Swimming: in the lagoon and not in the canoe. */
  protected swimming(): boolean {
    return !this.canoeing && this.inLagoon(this.p.x, this.p.y, -4);
  }

  protected override walkable(x: number, y: number): boolean {
    // While the engine underneath is still being made, the island is as plain as any other.
    if (!this.rd) return super.walkable(x, y);
    const jetty = this.rd.jetty;
    const onJetty = x > jetty.x && x < jetty.x + jetty.w && y > jetty.y && y < jetty.y + jetty.h;
    // The canoe keeps to the water, clear of the shore.
    if (this.canoeing) return this.inLagoon(x, y, -36) && !onJetty;
    // With the gear on the lagoon is yours to swim in; the jetty you walk on.
    if (onJetty) return true;
    if (this.sv?.gear && this.inLagoon(x, y, 12)) return true;
    return super.walkable(x, y);
  }

  protected override speed(): number {
    return super.speed() * (this.canoeing ? PADDLE_SPEED : this.swimming() ? SWIM_SPEED : 1);
  }

  protected override inertia(): number {
    return this.canoeing ? PADDLE_INERTIA : super.inertia();
  }

  protected override riding(): string | null {
    if (this.canoeing) return 'canoe';
    if (this.swimming()) return 'swim';
    return super.riding();
  }

  protected override ground(): Ground {
    return this.canoeing || this.swimming() ? 'water' : super.ground();
  }

  protected override solids(): Circle[] {
    if (this.canoeing) return [];
    const list = super.solids();
    const [rx, ry] = this.rd.rack;
    list.push({ x: rx, y: ry - 4, r: 16 });
    return list;
  }

  /** In the canoe the way goes over the water. A tap well onto the land: paddle to the shore toward it, then step out and walk on. */
  protected override route(tx: number, ty: number): [number, number][] {
    if (!this.canoeing) return super.route(tx, ty);
    if (this.inLagoon(tx, ty, -36)) {
      this.ashore = null;
      return super.route(tx, ty);
    }
    const water = this.edgeToward(tx, ty, 44);
    this.ashore = { water, land: [tx, ty], want: null };
    return super.route(water[0], water[1]);
  }

  /** Paddled up to the shore after a tap on the land: step out, and walk on to where was tapped. */
  private ashoreOn() {
    const a = this.ashore;
    if (!a || !this.canoeing) return;
    if (this.want) a.want = this.want;
    if (this.joy?.moved || this.keys.size) return void (this.ashore = null);
    if (Math.hypot(this.p.x - a.water[0], this.p.y - a.water[1]) > 26 && this.p.moving) return;
    this.ashore = null;
    if (!this.stepOut()) return;
    this.goal = { x: a.land[0], y: a.land[1], stuck: 0, path: this.route(a.land[0], a.land[1]), tries: 0 };
    this.want = a.want;
  }

  /** Into the canoe, from the shore or from the water. */
  protected board() {
    const [x, y] = this.sv.canoe;
    this.face(x, y);
    this.canoeing = true;
    this.goal = null;
    this.vel = { x: 0, y: 0 };
    this.p.x = x;
    this.p.y = y;
    play('lap');
    play('thump', { at: 0.1, vol: 0.5 });
    this.rings.push({ x, y, t0: this.time, big: 1.6 });
  }

  /** Out of the canoe: onto the shore when it is near, else (with the gear on) into the water beside it. */
  protected stepOut(): boolean {
    const { x, y } = this.p;
    this.sv.canoe = [x, y];
    const near = this.depthIn(x, y) < SHORE;
    let spot: P | null = null;
    if (near) {
      // The nearest dry place on the shore, a little to either side if the straight way is blocked.
      for (const turn of [0, 0.08, -0.08, 0.16, -0.16, 0.26, -0.26]) {
        const l = this.rd.lagoon;
        const a = Math.atan2((y - l.y) / l.ry, (x - l.x) / l.rx) + turn;
        const out: P = [l.x + Math.cos(a) * (l.rx + 34), l.y + Math.sin(a) * (l.ry + 34)];
        this.canoeing = false;
        const ok = super.walkable(out[0], out[1]);
        this.canoeing = true;
        if (ok) {
          spot = out;
          break;
        }
      }
    } else if (this.sv.gear) {
      spot = [x + 56, y + 10];
    }
    if (!spot) {
      this.hint(this.rt.hints.noShore ?? '');
      return false;
    }
    this.canoeing = false;
    this.p.x = spot[0];
    this.p.y = spot[1];
    this.vel = { x: 0, y: 0 };
    play(near ? 'thump' : 'splash', { vol: 0.6 });
    this.rings.push({ x, y, t0: this.time, big: 1.4 });
    this.save();
    return true;
  }

  protected override beforeAction(a: Inter) {
    const op = a.kind === 'isle' ? a.isle?.op : undefined;
    // What you do from the canoe: the buoys, stepping out, and whatever a layer does from it.
    if (this.canoeing && (!op || !this.afloat(op))) {
      if (!this.stepOut()) return;
    } else if (this.canoeing) {
      // Done from the canoe (the scales tapped from the water): you stay in it, not step out on the shore after.
      this.ashore = null;
    }
    if (!this.canoeing) super.beforeAction(a);
  }

  /** What can be done from the canoe without getting out first (a layer adds its own). */
  protected afloat(op: string): boolean {
    return op === 'reef.dive' || op === 'reef.out';
  }

  // ---------- the gear ----------

  /** The dive gear is clothing: the mask with its snorkel and the flippers, everywhere on the Koraalzee once you have them. */
  protected dress() {
    if (!this.plain) this.plain = this.look;
    const own = this.plain;
    this.look = this.sv?.gear ? { ...own, hat: 'goggles', cap: own.cap ?? '#ffd23f', bottom: 'flippers' } : own;
  }

  override setStyle(style: Style) {
    super.setStyle(style);
    this.plain = this.look;
    this.dress();
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    const L = this.rt.labels;
    const sv = this.sv;
    const rd = this.rd;
    // The dive gear on Kai's rack.
    if (this.reachedTask('snorkel') && !sv.gear) this.offerIsle(offer, rd.rack[0], rd.rack[1], 80, 'reef.gear', L.gear, 'duikrek', RACK_H);
    // The canoe: in from the shore or the water once you have the gear (nobody goes on the water without it).
    const [cx, cy] = sv.canoe;
    if (!this.canoeing && sv.gear && Math.hypot(this.p.x - cx, this.p.y - cy) < BOARD_REACH * 3) {
      this.offerIsle(offer, cx, cy, BOARD_REACH, 'reef.board', L.board, 'kano', CANOE_H, { pic: { art: 'kano', h: CANOE_H } });
    }
    if (this.canoeing && !this.p.moving) {
      this.offerIsle(offer, this.p.x, this.p.y, 60, 'reef.out', this.depthIn(this.p.x, this.p.y) < SHORE ? L.out : L.jumpIn, 'kano', CANOE_H, { wide: 60 });
    }
    // The dive buoys: down you go, from the water or the canoe.
    if (sv.gear && (this.canoeing || this.swimming())) {
      rd.buoys.forEach(([x, y], i) => this.offerIsle(offer, x, y, BUOY_REACH, 'reef.dive', L.dive, 'duikboei', BUOY_H, { i }));
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const sv = this.sv;
    const H = this.rt.hints;
    switch (act.op) {
      case 'reef.gear': {
        const [x, y] = this.rd.rack;
        this.face(x, y);
        sv.gear = true;
        this.dress();
        play('click');
        play('squish', { at: 0.2 });
        play('good', { at: 0.35 });
        this.poked.set('rack', { t0: this.time, how: 'shake' });
        this.note(H.gearOn ?? '');
        if (!this.score('snorkel', x, y - RACK_H)) this.save();
        return;
      }
      case 'reef.board':
        return this.board();
      case 'reef.out':
        this.stepOut();
        return;
      case 'reef.dive': {
        const i = act.i ?? -1;
        const at = this.rd.buoys[i];
        if (!at) return;
        this.face(at[0], at[1]);
        this.diveAt = i;
        play('splash');
        play('bubble', { at: 0.2 });
        this.rings.push({ x: at[0], y: at[1], t0: this.time, big: 2 });
        return this.openScreen('dive');
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the dive ----------

  /** What the dive at the open buoy is about. Layers add what their job needs down there. */
  diveSpec(): DiveSpec {
    const i = this.diveAt;
    const sv = this.sv;
    const spec: DiveSpec = {
      buoy: i,
      health: this.shown,
      look: this.look,
      seed: i * 7 + 3,
      deep: i === EDGE,
      air: 70 * ([1.5, 1.25, 1, 1, 1][grade()] ?? 1),
    };
    // A buoy you finished plays again as often as you like (it only counts the first time), with the animal
    // hiding somewhere else and the reef laid out anew.
    if (this.reachedTask('snorkel')) {
      if (i < TRAIL.length) spec.find = TRAIL[i];
      if (i === EDGE && sv.trail.every(Boolean)) spec.count = this.countSpec();
      if ((i < TRAIL.length && sv.trail[i]) || (i === EDGE && sv.first)) spec.seed = i * 7 + 3 + 50 * (1 + Math.floor(Math.random() * 40));
    }
    return spec;
  }

  /** How many of each kind swim at the reef edge: few on a sick reef, more as it heals; a few more for older children. */
  protected countSpec(): Record<string, number> {
    const h = this.well();
    const more = Math.min(2, Math.floor(grade() / 2));
    const n = (sick: number, well: number) => Math.round(sick + (well - sick) * h) + more;
    return { 'vis-zij': n(3, 6), clownvis: n(1, 4), papegaaivis: n(1, 3), 'schildpad-zij': Math.round(h * 2) };
  }

  /** The dive view closed. */
  diveDone(r: DiveResult) {
    const i = this.diveAt;
    this.diveAt = -1;
    this.screen = '';
    const at = this.rd.buoys[i];
    if (!at) return;
    play('splash', { vol: 0.7 });
    this.rings.push({ x: at[0], y: at[1], t0: this.time, big: 1.8 });
    this.dived(i, r);
  }

  /** What a dive did: layers handle their own part and call `super`. */
  protected dived(i: number, r: DiveResult) {
    const sv = this.sv;
    const [x, y] = this.rd.buoys[i];
    const H = this.rt.hints;
    if (r.found && i < TRAIL.length && !sv.trail[i] && this.reachedTask('snorkel')) {
      sv.trail[i] = true;
      const left = sv.trail.filter((d) => !d).length;
      this.note(left ? fmt(H.trailLeft ?? '', { n: left }) : (H.trailDone ?? ''));
      if (!this.score('snorkel', x, y - BUOY_H)) this.save();
    }
    if (r.tally && i === EDGE && !sv.first && sv.trail.every(Boolean)) {
      sv.first = r.tally;
      this.note(H.firstCount ?? '');
      if (!this.score('snorkel', x, y - BUOY_H)) this.save();
    }
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    const task = this.task();
    if (!task || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    const sv = this.sv;
    if (task === 'snorkel') {
      const n = sv.trail.filter(Boolean).length;
      return { ...base, steps: [step(0, sv.gear), step(1, n >= TRAIL.length, { n, of: TRAIL.length }), step(2, !!sv.first)] };
    }
    return base;
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if (!task || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.sv;
    const rd = this.rd;
    if (task === 'snorkel') {
      if (!sv.gear) return { x: rd.rack[0], y: rd.rack[1], h: RACK_H };
      const k = sv.trail.findIndex((d) => !d);
      const i = k >= 0 ? k : EDGE;
      return { x: rd.buoys[i][0], y: rd.buoys[i][1], h: BUOY_H };
    }
    // The jobs that are not built yet.
    return null;
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    this.tidyUp();
    this.ashoreOn();
    const p = this.p;
    // Rings behind whoever swims or paddles, and the water lapping.
    if ((this.canoeing || this.swimming()) && p.moving && this.time > this.nextRing) {
      this.rings.push({ x: p.x, y: p.y, t0: this.time, big: this.canoeing ? 1.4 : 1 });
      this.nextRing = this.time + (this.canoeing ? 0.3 : 0.42);
      if (this.time > this.lapAt) {
        play(this.canoeing ? 'lap' : 'slosh', { vol: 0.4 });
        this.lapAt = this.time + (this.canoeing ? 0.6 : 0.8);
      }
    }
    this.rings = this.rings.filter((r) => this.time - r.t0 < 1.2);
  }

  /**
   * The coral heads in the lagoon can be looked at when you swim or paddle over them: white while the water is too
   * warm, in colour again once the island is well enough (the Doe-boek's "admire the coral" is the coloured kind).
   */
  protected override scenery(poke: (p: Poke, range?: number) => void) {
    super.scenery(poke);
    this.rd.coral.forEach((c, i) => {
      const art = this.shown >= c.at ? 'koraal' : 'koraal-wit';
      poke({ key: `coral:${i}`, x: c.x, y: c.y, tall: c.h, art, verb: 'look', how: 'bounce', say: art, colour: art === 'koraal' ? '#ff8a5c' : '#ffffff' }, c.h * 0.5 + 40);
    });
  }

  // ---------- drawing ----------

  /** The coral under the water, then the water over it: the lagoon's own colour, see-through. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const h = this.well();
    const l = this.rd.lagoon;
    const th = this.g.theme;
    ctx.save();
    ellipse(ctx, l.x, l.y, l.rx - 3, l.ry - 3);
    ctx.clip();
    // Murky water hides the coral more.
    ctx.globalAlpha = 0.42 + h * 0.4;
    for (const c of this.rd.coral) {
      if (!inView(c.x, c.y)) continue;
      this.sprite(this.shown >= c.at ? 'koraal' : 'koraal-wit', c.x, c.y, c.h, { shadow: false });
    }
    ctx.globalAlpha = 0.34 - h * 0.16;
    ctx.fillStyle = mixHex(th.pond[0], th.pond[1], h);
    ctx.fillRect(l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2);
    ctx.globalAlpha = 1;
    // Rings on the water.
    for (const r of this.rings) {
      const q = (this.time - r.t0) / 1.2;
      ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - q)})`;
      ctx.lineWidth = 2.5;
      ellipse(ctx, r.x, r.y + 2, (14 + q * 30) * r.big, (5 + q * 11) * r.big);
      ctx.stroke();
    }
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const sv = this.sv;
    const rd = this.rd;
    const t = this.time;
    // The gear rack, empty once you took the gear.
    const [rx, ry] = rd.rack;
    add(rx, ry, () => {
      const w = this.wob('rack');
      this.sprite('duikrek', rx, ry, RACK_H, { rot: w.rot, lift: w.lift, scale: w.scale, alpha: sv.gear ? 0.75 : 1 });
    });
    // The jetty by the boathouse: planks on posts, from the shore into the lagoon.
    const j = rd.jetty;
    add(j.x + j.w / 2, j.y + 2, () => this.drawJetty(j.x, j.y, j.w, j.h));
    // The dive buoys, bobbing; a tick on the ones of the trail that are done.
    rd.buoys.forEach(([x, y], i) => {
      add(x, y, () => {
        const bob = Math.sin(t * 2 + i) * 2;
        this.sprite('duikboei', x, y + 14 + bob, BUOY_H, { shadow: false });
        if (i < TRAIL.length && sv.trail[i]) this.drawTick(x + 22, y - BUOY_H + 8, pulse);
        if (i === EDGE && sv.first) this.drawTick(x + 22, y - BUOY_H + 8, pulse);
      });
    });
    // The canoe where it lies, when nobody is in it.
    if (!this.canoeing) {
      const [cx, cy] = sv.canoe;
      add(cx, cy, () => this.drawCanoe(cx, cy, false));
    }
  }

  /** The jetty: a plank deck on posts. */
  private drawJetty(x: number, y: number, w: number, h: number) {
    const ctx = this.ctx;
    ctx.fillStyle = '#7a5434';
    for (const py of [y + 20, y + h * 0.5, y + h - 14]) {
      ctx.fillRect(x - 3, py, 7, 22);
      ctx.fillRect(x + w - 4, py, 7, 22);
    }
    ctx.fillStyle = '#c79a62';
    ctx.strokeStyle = '#2a2140';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42,33,64,0.45)';
    ctx.lineWidth = 2;
    for (let py = y + 16; py < y + h - 4; py += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 2, py);
      ctx.lineTo(x + w - 2, py);
      ctx.stroke();
    }
  }

  /** The canoe on the water at (x, y), going left or right; `ridden`: with the paddler in it. */
  protected drawCanoe(x: number, y: number, ridden: boolean, held?: () => void) {
    const ctx = this.ctx;
    const t = this.time;
    const bob = Math.sin(t * 2.2) * 1.5;
    const flip = ridden ? this.p.flip : false;
    if (ridden) {
      // Sitting in it, the paddle going in on one side and then the other.
      // Only above the rim: the legs (and flippers) are down inside the hull, out of sight.
      const pose = { ...this.p, facing: 'side' as const, ride: true };
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 200, y - 400, 400, 400 + 14 + bob - CANOE_H * RIM);
      ctx.clip();
      drawPerson(ctx, x - (flip ? -6 : 6), y - 6 + bob, this.look, pose, held);
      ctx.restore();
    }
    this.sprite('kano', x, y + 14 + bob, CANOE_H, { flip, shadow: false });
    if (ridden) {
      const stroke = this.p.moving ? Math.sin(t * 5) : 0.3;
      ctx.save();
      ctx.translate(x + (flip ? -8 : 8), y - 34 + bob);
      ctx.rotate((flip ? -1 : 1) * (0.5 + stroke * 0.5));
      this.sprite('peddel', 0, 46, 62, { shadow: false });
      ctx.restore();
    }
  }

  protected override drawRider(x: number, gy: number, held?: () => void) {
    if (this.canoeing) return this.drawCanoe(x, gy - 4, true, held);
    if (this.swimming()) return this.drawSwimmer(x, gy, held);
    super.drawRider(x, gy, held);
  }

  /** In the water: only the head and shoulders show, with a ring of water around them. */
  private drawSwimmer(x: number, gy: number, held?: () => void) {
    const ctx = this.ctx;
    const t = this.time;
    const bob = Math.sin(t * 3) * 1.6;
    const line = gy - 8 + bob;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 80, line - 140, 160, 140);
    ctx.clip();
    drawPerson(ctx, x, gy + 20 + bob, this.look, this.p, held);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ellipse(ctx, x, line, 26, 7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, x, line + 2, 34 + Math.sin(t * 3) * 3, 10);
    ctx.stroke();
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    this.canoeing = false;
    super.debugJob(to);
    if (to === 'points') return;
    const past = (task: ReefTask) => to > this.jobOf(task);
    const sv = this.sv;
    sv.gear = past('snorkel');
    sv.trail = TRAIL.map(() => past('snorkel'));
    sv.first = past('snorkel') ? this.countSpec() : null;
    sv.canoe = [...this.rd.canoe];
    this.dress();
    if (!this.walkable(this.p.x, this.p.y)) {
      this.p.x = this.g.start.x;
      this.p.y = this.g.start.y;
    }
    this.save();
  }
}

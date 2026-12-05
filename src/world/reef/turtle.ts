import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import type { Carry, Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { CoastLayer } from './coast';
import { onShore, shore, TIDE_LINE, TURTLE } from './turtle-map';

// Job 9 (`schildpad`): the turtle beach, the rising sea and warm sand. See docs/koraalzee-plan.md.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members `turtle...`, ops 'turtle.x', save part 'turtle').
// Its places on the map are in ./turtle-map.ts, its screens in ./turtle-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-turtle.ts.
//
// The tide of the beach (a system of its own, always running): the sea comes up the turtle beach and goes back
// every few minutes. On a sick island it comes higher, over the three lowest nests; it leaves a line of seaweed
// where it came highest.
//
// What the child does (the job darkens the turtle beach while it runs; the island has no day and night):
//   - Mark the tide line (TurtleTide.tsx): watch the waves come up and drag sticks onto the highest line.
//     Three nests lie below it.
//   - Move those nests up the beach: dig each one open with the spade, lay its eggs into the bucket as a picture,
//     like ironing beads (NestCount.tsx), put the spade down, carry the bucket to a safe place near the grass and bury them.
//   - Read each moved nest's warmth with the probe thermometer (TurtleProbe.tsx): the warmth of the sand decides
//     boy or girl. Then lay palm-leaf shade over the hot ones (TurtleShade.tsx).
//   - Put shields on the street lamps (TurtleLamps.tsx): hatchlings crawl to the brightest light.
//   - The eggs hatch: walk with the hatchlings down the beach to the moonlit sea.
//
// It counts ten things: the tide line, three nests moved, three measured, the shade, the lamps, the hatchlings.

/** What is saved. `dug`: each low nest, 0 closed, 1 dug and counted (the bucket of eggs stands by it), 2 moved. `spot`: which nest each safe place holds (-1: none). `temp`: what each safe place measured (0: not yet). */
type TurtleSave = { tide: boolean; dug: number[]; spot: number[]; temp: number[]; shaded: boolean[]; lamps: boolean; hatched: boolean };

/** The texts of this layer: `ReefText['turtle']`, in src/i18n/reef/<nl|en>-turtle.ts. */
export type TurtleText = {
  labels: { sticks: string; spade: string; probe: string; dig: string; bucket: string; bury: string; measure: string; leaves: string; lamp: string };
  hints: {
    tideFirst: string;
    tideDone: string;
    spade: string;
    needSpade: string;
    eggsFirst: string;
    dropSpade: string;
    carry: string;
    taken: string;
    moved: string;
    movedAll: string;
    probe: string;
    needProbe: string;
    notYet: string;
    measured: string;
    measuredAll: string;
    shadeFirst: string;
    shadeDone: string;
    lampsDone: string;
    hatch: string;
    walk: string;
    swim: string;
    hatchDone: string;
  };
  /** Marking the tide line. */
  tide: { title: string; back: string; watch: string; mark: string; tooLow: string; tooHigh: string; placed: string; below: string; why: string; past: string; now: string; done: string; next: string };
  /** The eggs into the bucket as a picture of ironing beads. `right`: `{name}` is one of `names` (turtle, fish, starfish). */
  count: { title: string; back: string; how: string; fix: string; right: string; names: string[]; carry: string };
  /** The warmth of a nest. `{n}` degrees; `{g}` of ten are girls. */
  probe: { title: string; back: string; how: string; read: string; wrong: string; right: string; split: string; why: string; cool: string; boys: string; girls: string; boy: string; girl: string; done: string };
  /** Shade over the hot nests. */
  shade: { title: string; back: string; how: string; cool: string; placed: string; done: string; hot: string };
  /** Shields on the street lamps. */
  lamps: { title: string; back: string; how: string; placed: string; done: string; why: string };
};

const SPADE = 'turtle:-1:spade';
const PROBE = 'turtle:-1:probe';
const EGGS = 'turtle:eggs:';
/** How tall things are drawn on the map. */
const NEST_H = 26;
const BUCKET_H = 26;
const SPADE_H = 64;
const PROBE_H = 50;
const STICK_H = 44;
const LAMP_H = 130;
const SHADE_H = 48;
const KID_H = 18;
/** One turn of the tide: in and out (seconds). */
const TIDE_TURN = 150;
/** The water's edge at low tide, and at high tide on a healthy island (inset; see turtle-map.ts). */
const TIDE_LOW = -12;
const TIDE_HIGH_WELL = 30;
/** Hot sand: from here on almost only girls hatch. */
export const HOT = 30;
/** How many hatchlings come out of each nest, and how fast they crawl (inset per second). */
const KIDS = 5;
const CRAWL = 18;
/** How near you have to be for the hatchlings to go on crawling: you walk with them. */
const ESCORT = 240;

/** What the tide screen needs. */
export type TurtleTideSpec = { grade: number; sick: number };
/** What the egg picture needs: which nest (each makes its own picture) and the child's grade (small or big picture). */
export type NestCountSpec = { nest: number; grade: number };
/** What the probe screen needs: how warm the sand is, and whether it lies in a palm's shade. */
export type TurtleProbeSpec = { warmth: number; shade: boolean; grade: number };
/** What the shade screen needs: each moved nest's warmth as measured. */
export type TurtleShadeSpec = { warmth: number[] };

/** How many girls of ten hatchlings, at this warmth (rounded, from the real curve of green turtles). */
export function girlsOf(deg: number): number {
  const q = 1 / (1 + Math.exp(-(deg - 29.2) * 1.1));
  return Math.max(0, Math.min(10, Math.round(q * 10)));
}

export class TurtleLayer extends CoastLayer {
  private turtle: TurtleSave;
  private turtleFresh = (done = false): TurtleSave => ({
    tide: done,
    dug: TURTLE.low.map(() => (done ? 2 : 0)),
    spot: TURTLE.spots.map((_, k) => (done ? k : -1)),
    temp: TURTLE.spots.map((_, k) => (done ? TURTLE.warmth[k] : 0)),
    shaded: TURTLE.warmth.map((w) => done && w >= HOT),
    lamps: done,
    hatched: done,
  });
  /** The low nest whose eggs are being counted, the safe place being measured. */
  private turtleDigAt = -1;
  private turtleProbeAt = -1;
  /** The hatchlings on their way to the sea: where they are (angle, inset), and when they reached the water (-1: not yet). */
  private turtleKids: { deg: number; inset: number; wob: number; gone: number }[] = [];
  private turtleSaid = false;

  constructor(...args: ConstructorParameters<typeof CoastLayer>) {
    super(...args);
    this.turtle = this.part('turtle', this.turtleFresh());
    this.load(['nestheuvel', 'schildpadnest', 'eieremmer', 'graafschep', 'prikthermometer', 'palmscherm', 'straatlamp', 'straatlamp-kap', 'schildpadje', 'getijstok']);
  }

  // ---------- the tide ----------

  /** How far the tide is in: 0 low, 1 high. */
  protected turtleTide(): number {
    return 0.5 - 0.5 * Math.cos(((this.time / TIDE_TURN) % 1) * Math.PI * 2);
  }

  /** How high the sea comes at high tide (inset): higher on a sick island, up to the line of seaweed. */
  private tideTop(): number {
    return TIDE_HIGH_WELL + (TIDE_LINE - 2 - TIDE_HIGH_WELL) * (1 - this.well());
  }

  /** Where the water's edge is now at this angle (inset); at the ends of the turtle beach it meets the plain coast. */
  private tideEdge(deg: number, t = this.time): number {
    const q = Math.min(1, Math.max(0, (deg - TURTLE.from + 4) / (TURTLE.to - TURTLE.from + 8)));
    const taper = Math.sin(q * Math.PI) ** 0.6;
    const wave = Math.sin(deg * 0.5 + t * 1.7) * 3 + Math.sin(deg * 1.3 - t * 1.1) * 2;
    return (TIDE_LOW + (this.tideTop() - TIDE_LOW) * this.turtleTide() + wave) * taper;
  }

  // ---------- small helpers ----------

  private turtleHolds(tag: string): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === tag;
  }

  /** The eggs of which nest you carry (-1: none). */
  private turtleEggs(): number {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag.startsWith(EGGS) ? Number(c.tag.slice(EGGS.length)) : -1;
  }

  /** Where a tool of this job was put down, if it was. */
  private turtleDropped(tag: string): P | null {
    const d = this.droppedHere().find((n) => n.carry.kind === 'thing' && n.carry.tag === tag);
    return d ? [d.x, d.y] : null;
  }

  /** Takes a thing of this job out of your hands and off the ground (a new one is taken, or it is not needed any more). */
  private turtleClear(tag: string) {
    const s = this.s;
    if (s.carry?.kind === 'thing' && s.carry.tag === tag) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag === tag));
  }

  /** The bucket of eggs of this nest stands beside it (dug and counted, not taken away yet). */
  private bucketAt(i: number): boolean {
    const tag = `${EGGS}${i}`;
    return this.turtle.dug[i] === 1 && !this.turtleHolds(tag) && !this.turtleDropped(tag);
  }

  private moved(): number {
    return this.turtle.spot.filter((n) => n >= 0).length;
  }

  private measured(): number {
    return this.turtle.temp.filter((n) => n > 0).length;
  }

  private shadeDone(): boolean {
    const t = this.turtle;
    return this.measured() >= TURTLE.spots.length && t.spot.every((n, k) => n < 0 || TURTLE.warmth[k] < HOT || t.shaded[k]);
  }

  /** The job is at its last step: the eggs hatch. */
  private hatchTime(): boolean {
    const t = this.turtle;
    return this.task() === 'turtle' && t.tide && this.moved() >= 3 && this.measured() >= 3 && this.shadeDone() && t.lamps && !t.hatched;
  }

  /** While the job runs, its own beach is dark (the island has no night). */
  private turtleNight(): boolean {
    return this.task() === 'turtle' && !this.turtle.hatched;
  }

  protected override isTool(item: Carry): boolean {
    return (item.kind === 'thing' && (item.tag === SPADE || item.tag === PROBE)) || super.isTool(item);
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.canoeing) return list;
    for (const [x, y] of TURTLE.lamps) list.push({ x, y: y - 3, r: 9 });
    return list;
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (this.task() !== 'turtle' || this.canoeing || this.swimming()) return;
    const L = this.rt.turtle.labels;
    const t = this.turtle;
    const k = TURTLE.kit;
    if (!t.tide) this.offerIsle(offer, k.sticks[0], k.sticks[1], 80, 'turtle.tide', L.sticks, 'getijstok', STICK_H, { pic: { art: 'getijstok', h: STICK_H } });
    // The spade while there is a nest to dig; the probe while there is one to measure (they lie by the grass until taken).
    if (t.dug.some((d) => d === 0) && !this.turtleHolds(SPADE) && !this.turtleDropped(SPADE)) {
      this.offerIsle(offer, k.spade[0], k.spade[1], 80, 'turtle.spade', L.spade, 'graafschep', SPADE_H, { pic: { art: 'graafschep', h: SPADE_H } });
    }
    if (this.measured() < 3 && !this.turtleHolds(PROBE) && !this.turtleDropped(PROBE)) {
      this.offerIsle(offer, k.probe[0], k.probe[1], 80, 'turtle.probe', L.probe, 'prikthermometer', PROBE_H, { pic: { art: 'prikthermometer', h: PROBE_H } });
    }
    TURTLE.low.forEach(([x, y], i) => {
      if (t.dug[i] === 0) this.offerIsle(offer, x, y, 90, 'turtle.dig', L.dig, 'nestheuvel', NEST_H, { i });
      if (this.bucketAt(i)) this.offerIsle(offer, x + 26, y + 4, 80, 'turtle.bucket', L.bucket, 'eieremmer', BUCKET_H, { i });
    });
    const eggs = this.turtleEggs() >= 0;
    TURTLE.spots.forEach(([x, y], s) => {
      if (t.spot[s] < 0 && eggs) this.offerIsle(offer, x, y, 90, 'turtle.bury', L.bury, 'nestheuvel', NEST_H, { i: s });
      if (t.spot[s] >= 0 && !t.temp[s]) this.offerIsle(offer, x, y, 90, 'turtle.measure', L.measure, 'nestheuvel', NEST_H, { i: s });
    });
    if (!this.shadeDone() || this.measured() < 3) {
      this.offerIsle(offer, k.leaves[0], k.leaves[1], 80, 'turtle.shade', L.leaves, 'palmscherm', SHADE_H, { pic: { art: 'palmscherm', h: SHADE_H } });
    }
    if (!t.lamps) TURTLE.lamps.forEach(([x, y], i) => this.offerIsle(offer, x, y, 90, 'turtle.lamp', L.lamp, 'straatlamp', LAMP_H, { i, pic: { art: 'straatlamp', h: LAMP_H } }));
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('turtle.')) return super.isleAct(a);
    const H = this.rt.turtle.hints;
    const t = this.turtle;
    const s = this.s;
    const i = act.i ?? -1;
    const k = TURTLE.kit;
    switch (act.op) {
      case 'turtle.tide':
        this.face(k.sticks[0], k.sticks[1]);
        play('rustle');
        return this.openScreen('turtle-tide');
      case 'turtle.spade':
      case 'turtle.probe': {
        const spade = act.op === 'turtle.spade';
        const [x, y] = spade ? k.spade : k.probe;
        this.face(x, y);
        if (s.carry) return this.hint(this.handsFull());
        const tag = spade ? SPADE : PROBE;
        this.turtleClear(tag);
        this.pickUp({ kind: 'thing', art: spade ? 'graafschep' : 'prikthermometer', tag }, x, y - 30);
        return this.note(spade ? H.spade : H.probe);
      }
      case 'turtle.dig': {
        const [x, y] = TURTLE.low[i] ?? [this.p.x, this.p.y];
        this.face(x, y);
        if (t.dug[i] !== 0) return;
        if (!t.tide) return this.hint(H.tideFirst);
        if (t.dug.some((d) => d === 1)) return this.hint(H.eggsFirst);
        if (!this.turtleHolds(SPADE)) return this.hint(s.carry ? this.handsFull(undefined, false) : H.needSpade);
        if (this.anim) return;
        this.turtleDigAt = i;
        // The spade stays in your hands while you dig: taken out of them, it would be back on its stand for a moment.
        this.act('dig', 0.9, { kind: 'tool', art: 'graafschep' }, () => {
          this.openScreen('turtle-count');
        });
        return;
      }
      case 'turtle.bucket': {
        const [x, y] = TURTLE.low[i] ?? [this.p.x, this.p.y];
        this.face(x, y);
        if (s.carry) return this.hint(this.handsFull(this.turtleHolds(SPADE) ? H.dropSpade : undefined));
        this.pickUp({ kind: 'thing', art: 'eieremmer', tag: `${EGGS}${i}` }, x + 26, y - 10);
        return this.note(H.carry);
      }
      case 'turtle.bury': {
        const [x, y] = TURTLE.spots[i] ?? [this.p.x, this.p.y];
        this.face(x, y);
        const n = this.turtleEggs();
        if (n < 0) return;
        if (t.spot[i] >= 0) return this.hint(H.taken);
        this.putDown(`turtle-spot-${i}`, x, y - 8, () => {
          t.spot[i] = n;
          t.dug[n] = 2;
          play('dig');
          play('good', { at: 0.3 });
          this.burst(x, y - 10, 8, '#fff0bf');
          const left = 3 - this.moved();
          this.note(left ? fmt(H.moved, { n: left }) : H.movedAll);
          // Every nest dug: the spade is not needed any more.
          if (!t.dug.some((d) => d === 0)) this.turtleClear(SPADE);
          if (!this.score('turtle', x, y - NEST_H)) this.save();
        });
        return;
      }
      case 'turtle.measure': {
        const [x, y] = TURTLE.spots[i] ?? [this.p.x, this.p.y];
        this.face(x, y);
        if (!this.turtleHolds(PROBE)) return this.hint(s.carry ? this.handsFull(undefined, false) : H.needProbe);
        this.turtleProbeAt = i;
        play('crunch', { vol: 0.6 });
        return this.openScreen('turtle-probe');
      }
      case 'turtle.shade':
        this.face(k.leaves[0], k.leaves[1]);
        if (this.measured() < 3) return this.hint(H.shadeFirst);
        play('leaves');
        return this.openScreen('turtle-shade');
      case 'turtle.lamp': {
        const [x, y] = TURTLE.lamps[i] ?? [this.p.x, this.p.y];
        this.face(x, y);
        if (!t.tide) return this.hint(H.tideFirst);
        play('clang', { vol: 0.5 });
        return this.openScreen('turtle-lamps');
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the screens ----------

  turtleTideSpec(): TurtleTideSpec {
    return { grade: grade(), sick: 1 - this.well() };
  }

  /** The tide screen closed: `ok` when the sticks stand on the line. */
  turtleTideDone(ok: boolean) {
    this.screen = '';
    const t = this.turtle;
    if (!ok || t.tide) return;
    t.tide = true;
    play('good');
    const [x, y] = TURTLE.sticks[1];
    this.note(this.rt.turtle.hints.tideDone);
    if (!this.score('turtle', x, y - STICK_H)) this.save();
  }

  nestCountSpec(): NestCountSpec {
    return { nest: Math.max(0, this.turtleDigAt), grade: grade() };
  }

  /** The egg picture closed: `ok` when all the eggs are in the bucket. The bucket now stands by the nest. */
  nestCountDone(ok: boolean) {
    const i = this.turtleDigAt;
    this.turtleDigAt = -1;
    this.screen = '';
    const t = this.turtle;
    if (!ok || i < 0 || t.dug[i] !== 0) return;
    t.dug[i] = 1;
    const [x, y] = TURTLE.low[i];
    play('clink');
    this.burst(x + 26, y - 10, 6, '#ffffff');
    this.note(this.rt.turtle.hints.dropSpade);
    this.save();
  }

  turtleProbeSpec(): TurtleProbeSpec {
    const k = Math.max(0, this.turtleProbeAt);
    return { warmth: TURTLE.warmth[k], shade: k === 0, grade: grade() };
  }

  /** The probe screen closed: `ok` when the warmth was read. */
  turtleProbeDone(ok: boolean) {
    const k = this.turtleProbeAt;
    this.turtleProbeAt = -1;
    this.screen = '';
    const t = this.turtle;
    if (!ok || k < 0 || t.temp[k]) return;
    t.temp[k] = TURTLE.warmth[k];
    const H = this.rt.turtle.hints;
    const left = 3 - this.measured();
    this.note(left ? fmt(H.measured, { n: left }) : H.measuredAll);
    if (!left) this.turtleClear(PROBE);
    const [x, y] = TURTLE.spots[k];
    if (!this.score('turtle', x, y - NEST_H)) this.save();
  }

  turtleShadeSpec(): TurtleShadeSpec {
    return { warmth: TURTLE.spots.map((_, k) => this.turtle.temp[k] || TURTLE.warmth[k]) };
  }

  /** The shade screen closed: `ok` when every hot nest has its shade. */
  turtleShadeDone(ok: boolean) {
    this.screen = '';
    const t = this.turtle;
    if (!ok || this.shadeDone()) return;
    t.shaded = TURTLE.warmth.map((w) => w >= HOT);
    play('leaves');
    this.note(this.rt.turtle.hints.shadeDone);
    const [x, y] = TURTLE.spots[2];
    if (!this.score('turtle', x, y - SHADE_H)) this.save();
  }

  /** The lamps screen closed: `ok` when every lamp has its shield. */
  turtleLampsDone(ok: boolean) {
    this.screen = '';
    const t = this.turtle;
    if (!ok || t.lamps) return;
    t.lamps = true;
    play('clang', { vol: 0.5 });
    this.note(this.rt.turtle.hints.lampsDone);
    const [x, y] = TURTLE.lamps[1];
    if (!this.score('turtle', x, y - LAMP_H)) this.save();
  }

  // ---------- the hatchlings ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    if (!this.hatchTime() || this.screen) {
      if (!this.hatchTime()) this.turtleKids = [];
      return;
    }
    // The eggs hatch: out of every moved nest come the little turtles.
    if (!this.turtleKids.length) {
      TURTLE.spots.forEach(([x, y], s) => {
        const at = onShore(x, y);
        for (let n = 0; n < KIDS; n++) this.turtleKids.push({ deg: at.deg + (n - 2) * 0.7, inset: at.inset - n * 3, wob: n * 1.7 + s, gone: -1 });
      });
      play('crunch');
      play('pop', { at: 0.2 });
      this.note(this.rt.turtle.hints.hatch);
      this.turtleSaid = false;
      return;
    }
    // They crawl down to the water while you walk with them; once there, they swim away.
    let near = false;
    for (const k of this.turtleKids) {
      if (k.gone >= 0) continue;
      const [x, y] = shore(k.deg, k.inset);
      if (Math.hypot(x - this.p.x, y - this.p.y) <= ESCORT) {
        near = true;
        k.inset -= CRAWL * dt * (0.8 + 0.4 * Math.sin(k.wob * 3));
      }
      if (k.inset <= this.tideEdge(k.deg) + 2) {
        k.gone = this.time;
        play('splash', { vol: 0.25, rate: 1.6 });
      }
    }
    if (near && !this.turtleSaid) {
      this.turtleSaid = true;
      this.note(this.rt.turtle.hints.swim);
    }
    const last = Math.max(...this.turtleKids.map((k) => k.gone));
    if (this.turtleKids.every((k) => k.gone >= 0) && this.time - last > 1.2) {
      const t = this.turtle;
      t.hatched = true;
      this.turtleKids = [];
      play('win');
      this.note(this.rt.turtle.hints.hatchDone);
      const [x, y] = shore(57, 20);
      if (!this.score('turtle', x, y - 30)) this.save();
    }
  }

  // ---------- the job card, the arrow and the tips ----------

  protected override job(): ReturnType<CoastLayer['job']> {
    const base = super.job();
    if (this.task() !== 'turtle' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const t = this.turtle;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return {
      ...base,
      steps: [
        step(0, t.tide),
        step(1, this.moved() >= 3, { n: this.moved(), of: 3 }),
        step(2, this.measured() >= 3, { n: this.measured(), of: 3 }),
        step(3, this.measured() >= 3 && this.shadeDone()),
        step(4, t.lamps),
        step(5, t.hatched),
      ],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'turtle' || this.s.carry?.kind === 'seed') return super.target();
    const t = this.turtle;
    const k = TURTLE.kit;
    const near = (list: { x: number; y: number }[]) => list.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
    const tool = (tag: string, at: P, h: number) => {
      const d = this.turtleDropped(tag) ?? at;
      return { x: d[0], y: d[1], h };
    };
    if (!t.tide) return { x: k.sticks[0], y: k.sticks[1], h: STICK_H };
    if (this.moved() < 3) {
      if (this.turtleEggs() >= 0) {
        const free = TURTLE.spots.map(([x, y], s) => ({ x, y, s })).filter((p) => t.spot[p.s] < 0);
        return { ...near(free), h: NEST_H };
      }
      const b = t.dug.findIndex((d, i) => d === 1 && this.bucketAt(i));
      if (b >= 0) return { x: TURTLE.low[b][0] + 26, y: TURTLE.low[b][1] + 4, h: BUCKET_H };
      if (t.dug.some((d) => d === 1)) return super.target();
      if (!this.turtleHolds(SPADE)) return tool(SPADE, k.spade, SPADE_H);
      const low = TURTLE.low.map(([x, y], i) => ({ x, y, i })).filter((p) => t.dug[p.i] === 0);
      return { ...near(low), h: NEST_H };
    }
    if (this.measured() < 3) {
      if (!this.turtleHolds(PROBE)) return tool(PROBE, k.probe, PROBE_H);
      const open = TURTLE.spots.map(([x, y], s) => ({ x, y, s })).filter((p) => !t.temp[p.s]);
      return { ...near(open), h: NEST_H };
    }
    if (!this.shadeDone()) return { x: k.leaves[0], y: k.leaves[1], h: SHADE_H };
    if (!t.lamps) return { ...near(TURTLE.lamps.map(([x, y]) => ({ x, y }))), h: LAMP_H };
    const kids = this.turtleKids.filter((n) => n.gone < 0).map((n) => {
      const [x, y] = shore(n.deg, n.inset);
      return { x, y };
    });
    if (kids.length) return { ...near(kids), h: KID_H + 10 };
    return null;
  }

  /** What the arrow alone does not say: put the spade down for the bucket, walk with the hatchlings. */
  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t0 = super.tip();
    if (t0 || this.task() !== 'turtle') return t0;
    const H = this.rt.turtle.hints;
    const t = this.turtle;
    if (t.dug.some((d, i) => d === 1 && this.bucketAt(i)) && this.s.carry) return { key: 'turtle.drop', pages: [H.dropSpade], keep: true };
    if (this.hatchTime() && this.turtleKids.length) return { key: 'turtle.walk', pages: [H.walk], keep: true };
    return null;
  }

  // ---------- drawing ----------

  /** The tide coming up the turtle beach, the nests that lie flat in the sand, and the line of seaweed. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const mid = shore((TURTLE.from + TURTLE.to) / 2, 40);
    if (!inView(mid[0], mid[1], 700)) return;
    const ctx = this.ctx;
    const t = this.turtle;
    const busy = this.task() === 'turtle';
    // The line of seaweed, where the highest tide came: little dark strands along the beach.
    ctx.save();
    ctx.lineCap = 'round';
    for (let d = TURTLE.from + 1; d < TURTLE.to - 1; d += 0.9) {
      const [x, y] = shore(d, TIDE_LINE + Math.sin(d * 3.1) * 2.5);
      const r = (Math.sin(d * 7.3) + 1) * 0.5;
      ctx.strokeStyle = r > 0.6 ? '#4f6b3a' : '#6d7f45';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 6 - r * 4, y + r * 2);
      ctx.quadraticCurveTo(x, y - 3, x + 6 + r * 3, y + 1);
      ctx.stroke();
    }
    ctx.restore();
    // The low nests, and what is left once dug: a hollow in the sand.
    TURTLE.low.forEach(([x, y], i) => {
      if (t.dug[i] === 0) this.sprite('nestheuvel', x, y, NEST_H, { shadow: false });
      else {
        ctx.fillStyle = 'rgba(120,95,55,0.28)';
        ctx.beginPath();
        ctx.ellipse(x, y - 4, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // The safe places by the grass: a circle drawn in the sand until a nest is there.
    if (busy) {
      TURTLE.spots.forEach(([x, y], s) => {
        if (t.spot[s] >= 0 || !t.tide) return;
        ctx.save();
        ctx.strokeStyle = `rgba(110,80,40,${0.45 + pulse * 0.25})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.ellipse(x, y - 4, 20, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }
    TURTLE.spots.forEach(([x, y], s) => {
      if (t.spot[s] >= 0) this.sprite('nestheuvel', x, y, NEST_H, { shadow: false });
    });
    // The sea, up the beach as far as the tide has come.
    const from = TURTLE.from - 4;
    const to = TURTLE.to + 4;
    const edge: P[] = [];
    for (let d = from; d <= to; d += 0.6) edge.push(shore(d, this.tideEdge(d)));
    const sea = this.g.theme.sea;
    ctx.save();
    ctx.beginPath();
    for (let d = from; d <= to; d += 2) {
      const [x, y] = shore(d, -30);
      if (d === from) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let n = edge.length - 1; n >= 0; n--) ctx.lineTo(edge[n][0], edge[n][1]);
    ctx.closePath();
    ctx.fillStyle = sea[1];
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.globalAlpha = 1;
    // The wet sand just above the water, and the foam at its edge.
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120,100,60,0.16)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    edge.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const t = this.turtle;
    const time = this.time;
    // The street lamps, always: with their shields once they have them.
    TURTLE.lamps.forEach(([x, y]) => add(x, y, () => this.sprite(t.lamps ? 'straatlamp-kap' : 'straatlamp', x, y, LAMP_H, { alpha: seeThrough(x, y, LAMP_H) })));
    // The shades over the hot nests.
    TURTLE.spots.forEach(([x, y], s) => {
      if (t.shaded[s] && t.spot[s] >= 0) add(x, y + 2, () => this.sprite('palmscherm', x, y + 8, SHADE_H));
    });
    // The tide line's sticks.
    if (t.tide) TURTLE.sticks.forEach(([x, y]) => add(x, y, () => this.sprite('getijstok', x, y, STICK_H)));
    if (this.task() !== 'turtle') return;
    // Kai's things by the grass, until they are taken or not needed any more.
    const k = TURTLE.kit;
    if (!t.tide) add(k.sticks[0], k.sticks[1], () => this.sprite('getijstok', k.sticks[0], k.sticks[1], STICK_H, { rot: -0.1 }));
    if (t.dug.some((d) => d === 0) && !this.turtleHolds(SPADE) && !this.turtleDropped(SPADE)) add(k.spade[0], k.spade[1], () => this.sprite('graafschep', k.spade[0], k.spade[1], SPADE_H, { rot: 0.14 }));
    if (this.measured() < 3 && !this.turtleHolds(PROBE) && !this.turtleDropped(PROBE)) add(k.probe[0], k.probe[1], () => this.sprite('prikthermometer', k.probe[0], k.probe[1], PROBE_H, { rot: -0.08 }));
    if (!this.shadeDone() || this.measured() < 3) add(k.leaves[0], k.leaves[1], () => this.sprite('palmscherm', k.leaves[0], k.leaves[1], SHADE_H * 0.8));
    // The buckets of eggs by the nests they came out of.
    TURTLE.low.forEach(([x, y], i) => {
      if (this.bucketAt(i)) add(x + 26, y + 4, () => this.sprite('eieremmer', x + 26, y + 4, BUCKET_H));
    });
    // The hatchlings crawling down to the sea, and swimming off.
    for (const n of this.turtleKids) {
      const [x, y] = shore(n.deg, n.inset);
      const [ox, oy] = shore(n.deg, n.inset - 10);
      const rot = Math.atan2(oy - y, ox - x) + Math.PI / 2 + Math.sin(time * 9 + n.wob) * 0.12;
      if (n.gone < 0) add(x, y, () => this.sprite('schildpadje', x, y + KID_H / 2, KID_H, { rot, shadow: false }));
      else if (time - n.gone < 1.2) {
        const q = (time - n.gone) / 1.2;
        const [sx, sy] = shore(n.deg, n.inset - q * 40);
        add(sx, sy, () => this.sprite('schildpadje', sx, sy + KID_H / 2, KID_H * (1 - q * 0.4), { rot, alpha: 1 - q, shadow: false }));
      }
    }
    // The night over the turtle beach, the moon's path on the water, and the lamps' light until they are shielded.
    if (!this.turtleNight()) return;
    const z = this.zoom;
    const vw = this.vw / z;
    const vh = this.vh / z;
    const cam = this.cam;
    add(cam.x + vw / 2, cam.y + vh + 300, () => this.drawNight(cam.x, cam.y, vw, vh));
  }

  /** A small label with a number on it (the warmth of a nest): red while it is too hot. */
  private turtleLabel(x: number, y: number, text: string, hot: boolean) {
    const ctx = this.ctx;
    ctx.font = "700 18px 'Fredoka Variable', sans-serif";
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = hot ? '#ff8a6b' : '#ffffff';
    ctx.strokeStyle = '#1f3350';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 13, w, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1f3350';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }

  /** Night over the turtle beach: dark around it, fading out further away. */
  private drawNight(vx: number, vy: number, vw: number, vh: number) {
    const ctx = this.ctx;
    const [cx, cy] = shore((TURTLE.from + TURTLE.to) / 2, 60);
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 1150);
    g.addColorStop(0, 'rgba(8,18,60,0.72)');
    g.addColorStop(0.55, 'rgba(8,18,60,0.66)');
    g.addColorStop(1, 'rgba(8,18,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(vx - 50, vy - 50, vw + 100, vh + 100);
    ctx.globalCompositeOperation = 'lighter';
    // The moon's path on the sea, off the turtle beach: silver glints that come and go.
    const time = this.time;
    for (let n = 0; n < 34; n++) {
      const d = 57 + Math.sin(n * 2.7) * (1.5 + n * 0.12);
      const [x, y] = shore(d, -40 - n * 14);
      const a = 0.35 + 0.35 * Math.sin(time * 2.4 + n * 1.9);
      ctx.strokeStyle = `rgba(220,230,255,${Math.max(0, a)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 10 - (n % 3) * 4, y);
      ctx.lineTo(x + 10 + (n % 2) * 5, y);
      ctx.stroke();
    }
    // The lamps: bright and wide until they have their shields, then only a small pool of light under them.
    for (const [x, y] of TURTLE.lamps) {
      const lx = x;
      const ly = y - LAMP_H * 0.88;
      const big = !this.turtle.lamps;
      const r = big ? 240 : 60;
      const at: P = big ? [lx, ly] : [x, y - 4];
      const lg = ctx.createRadialGradient(at[0], at[1], 0, at[0], at[1], r);
      lg.addColorStop(0, `rgba(255,214,120,${big ? 0.42 : 0.3})`);
      lg.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(at[0] - r, at[1] - r, r * 2, r * 2);
    }
    ctx.restore();
    // The measured warmth of each nest, over the dark so it can be read.
    const t = this.turtle;
    TURTLE.spots.forEach(([x, y], s) => {
      const deg = t.temp[s];
      if (deg) this.turtleLabel(x, y - NEST_H - 14, `${deg}°`, deg >= HOT && !t.shaded[s]);
    });
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.turtle, this.turtleFresh(to > this.jobOf('turtle')));
    this.turtleClear(SPADE);
    this.turtleClear(PROBE);
    this.turtleKids = [];
    this.turtleDigAt = this.turtleProbeAt = -1;
    this.save();
  }

  /** For testing: the tide turned in (high) or out (low). */
  debugTurtleTide(): number {
    return this.turtleTide();
  }
}

import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import { ellipse } from '../draw';
import type { Carry, Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import type { DiveResult, DiveSpec } from './base';
import { PLACES } from './places';
import { WarmLayer } from './warm';

// Job 8 (`kust`): mangroves along the creek and seagrass in the meadow. See docs/koraalzee-plan.md.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members `coast...`, ops 'coast.x', save part 'coast').
// Its places on the map are in ./coast-map.ts, its screens in ./coast-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-coast.ts.
//
// What the child does:
//   - Take a tray of young mangroves from the crate by the creek. The creek has a tide of its own: at low tide
//     its mud banks show. Then, at each of three stretches of the creek, plant the seedlings on both banks
//     (CoastPlant.tsx): on the wet mud, not up on the dry sand and not down in the water. The tide comes in
//     over them. On the map they grow, in under a minute, into grown mangroves on their stilt roots.
//   - Swim to the buoy over the seagrass meadow and dive: plant seagrass shoots in the sand (the dive view's
//     `plant` mode). The seahorse comes back to the meadow.
//   - At high tide, look between the roots of the grown mangroves: find the young fish hiding there (CoastRoots.tsx).
//   - At low tide, with the spade, dig a mud sample by the mangroves and say how old each layer is (CoastMud.tsx):
//     the mud keeps old leaves, and the carbon in them, for a very long time.
//
// It counts six things: three stretches of bank, the meadow, the fish and the mud.
//
// The tide of the creek is this part's own (the turtle part has the tide of the beach). A child by the creek
// waiting for the other tide, with something to do, sees it turn three times as fast; once it is there it stays
// while they work.

/** What is saved. `banks`: how long each stretch has been growing, in game seconds plus one (0: not planted yet). The others: done. */
type CoastSave = { banks: number[]; meadow: boolean; fish: boolean; mud: boolean };

/** The texts of this layer: `ReefText['coast']`, in src/i18n/reef/<nl|en>-coast.ts. */
export type CoastText = {
  labels: { tray: string; plant: string; bank: string; dive: string; roots: string; spade: string; dig: string };
  hints: {
    tray: string;
    needTray: string;
    waitLow: string;
    waitHigh: string;
    growing: string;
    planted: string;
    banksDone: string;
    meadowDone: string;
    fishDone: string;
    spade: string;
    mudDone: string;
    toMeadow: string;
    toRoots: string;
  };
  /** The planting screen. `{n}`: seedlings left. */
  plant: { title: string; back: string; how: string; dry: string; deep: string; full: string; close: string; good: string; tide: string; why: string };
  /** The seagrass dive. */
  meadow: { say: string; where: string; good: string; done: string };
  /** The fish in the roots. `{n}` of `{of}` found. */
  roots: { title: string; back: string; how: string; found: string; shark: string; done: string };
  /** The mud sample: the layers' ages, from the top down. */
  mud: { title: string; back: string; how: string; wrong: string; right: string; ages: string[]; agesYoung: string[]; done: string };
};

/** The three stretches of the creek where mangroves are planted: how far along it, from its head (0) to its mouth (1).
 * Below the beach hut: by the creek's head stand the hut, the drain and the reed filter. */
const STRETCHES = [0.47, 0.66, 0.85];
/** Where the seedlings stand on each bank, along the stretch (world units either side of its middle). */
const ROW = [-46, 0, 46];
/** The tray crate and the spade, on the north bank. */
const CRATE: P = [650, 1188];
const SPADE: P = [722, 1222];
const CRATE_H = 54;
const SPADE_H = 70;
/** The buoy over the seagrass meadow, and the dive there (its number, past the buoys of the reef). */
const MEADOW_BUOY: P = [1900, 420];
export const MEADOW_DIVE = 90;
const BUOY_H = 60;
/** How long a mangrove takes to grow up on the map (game seconds, so it grows while you play), and how tall it is then. */
const GROW = 40;
const SEEDLING_H = 34;
const GROWN_H = 96;
/** The tide of the creek: one turn (seconds). Low below `LOW`, high above `HIGH`. */
const TIDE = 40;
const LOW = 0.35;
const HIGH = 0.65;
/** How near the middle of a stretch you have to stand to work there. */
const BANK_REACH = 140;
/** How near a tree (or a planting spot) on the bank you have to stand to work at it. */
const SPOT_REACH = 60;
const TRAY = 'coast:-1:tray';
const SPADE_TAG = 'coast:-1:spade';
const MUD = '#7d6a55';

/** What the planting screen needs: how many seedlings each bank takes, and which stretch. */
export type CoastPlantSpec = { stretch: number; perBank: number };
/** What the roots screen needs: how many fish hide there, and a seed for where. */
export type CoastRootsSpec = { fish: string[]; seed: number };
/** What the mud screen needs: how many layers to name. */
export type CoastMudSpec = { layers: number[]; young: boolean };

/** A point on the creek's line, `t` of the way from its head to its mouth, and the way it runs there. */
function onCreek(t: number): { x: number; y: number; dx: number; dy: number } {
  const line = PLACES.creek.line;
  const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  let left = Math.max(0, Math.min(1, t)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] || i === lens.length - 1) {
      const [ax, ay] = line[i];
      const [bx, by] = line[i + 1];
      const q = Math.min(1, left / lens[i]);
      return { x: ax + (bx - ax) * q, y: ay + (by - ay) * q, dx: (bx - ax) / lens[i], dy: (by - ay) / lens[i] };
    }
    left -= lens[i];
  }
  const [x, y] = line[line.length - 1];
  return { x, y, dx: -1, dy: 0 };
}

/** Where the seedlings of a stretch stand: both banks, a row on each. */
function bankSpots(k: number): P[] {
  const c = onCreek(STRETCHES[k]);
  const off = PLACES.creek.width + 24;
  const out: P[] = [];
  for (const side of [-1, 1]) {
    for (const a of ROW) out.push([Math.round(c.x + c.dx * a - c.dy * off * side), Math.round(c.y + c.dy * a + c.dx * off * side)]);
  }
  return out;
}

export class CoastLayer extends WarmLayer {
  private coast: CoastSave;
  private coastFresh = (done = false): CoastSave => ({ banks: STRETCHES.map(() => (done ? GROW + 1 : 0)), meadow: done, fish: done, mud: done });
  /** The creek's tide: where in its turn it is (0..1, 0 = low). */
  private coastPhase = 0;
  /** The stretch whose planting screen is open. */
  private coastAt = -1;
  /** When each stretch was planted this visit (they pop in). */
  private coastPop = new Map<number, number>();

  constructor(...args: ConstructorParameters<typeof WarmLayer>) {
    super(...args);
    this.coast = this.part('coast', this.coastFresh());
    if (this.coast.banks.length !== STRETCHES.length) this.coast.banks = STRETCHES.map((_, i) => this.coast.banks[i] ?? 0);
    // A save from before the mangroves grew on the game clock held a date: those are grown.
    this.coast.banks = this.coast.banks.map((b) => (b > GROW + 1 ? GROW + 1 : b));
    this.load(['mangrove-kiem', 'g-mangrove', 'mangrove-bak', 'graafschep', 'zeegras', 'zeepaardje', 'duikboei']);
  }

  // ---------- the tide and the mangroves ----------

  /** How high the creek's water is: 0 low (the mud shows) to 1 high. */
  protected coastTide(): number {
    return 0.5 - 0.5 * Math.cos(this.coastPhase * Math.PI * 2);
  }

  /** How grown the mangroves of a stretch are: 0 just planted to 1 grown (-1: not planted). */
  private coastGrown(k: number): number {
    const at = this.coast.banks[k];
    return at ? Math.min(1, Math.max(0, (at - 1) / GROW)) : -1;
  }

  /** The picture of the tree at a spot of a stretch (see `bankSpots`), as it is drawn now. */
  private coastTree(k: number, i: number): { art: string; h: number } {
    const g = Math.max(0, this.coastGrown(k));
    if (g < 0.45) return { art: 'mangrove-kiem', h: SEEDLING_H + g * 30 };
    return { art: 'g-mangrove', h: GROWN_H * (0.55 + 0.45 * Math.min(1, (g - 0.45) / 0.55)) + (i % 3) * 4 };
  }

  /** The spot on the banks of a stretch nearest to you. */
  private coastSpotNear(k: number): { x: number; y: number; i: number } {
    const spots = bankSpots(k).map(([x, y], i) => ({ x, y, i }));
    return spots.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
  }

  private coastBanksDone(): boolean {
    return this.coast.banks.every((b) => b > 0);
  }

  /** A stretch with grown mangroves, the nearest; or -1. */
  private coastGrownNear(): number {
    let best = -1;
    let d = Infinity;
    STRETCHES.forEach((_, k) => {
      if (this.coastGrown(k) < 1) return;
      const c = onCreek(STRETCHES[k]);
      const dd = Math.hypot(c.x - this.p.x, c.y - this.p.y);
      if (dd < d) {
        d = dd;
        best = k;
      }
    });
    return best;
  }

  private coastHolds(tag: string): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === tag;
  }

  /** Takes a tool of this job out of your hands and off the ground (when it is not needed any more, or a new one is taken). */
  private coastClear(tag: string) {
    const s = this.s;
    if (s.carry?.kind === 'thing' && s.carry.tag === tag) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag === tag));
  }

  protected override isTool(item: Carry): boolean {
    return (item.kind === 'thing' && (item.tag === TRAY || item.tag === SPADE_TAG)) || super.isTool(item);
  }

  protected override afloat(op: string): boolean {
    return op === 'coast.dive' || super.afloat(op);
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.canoeing || !this.reachedTask('coast')) return list;
    list.push({ x: CRATE[0], y: CRATE[1] - 4, r: 20 });
    return list;
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (!this.reachedTask('coast')) return;
    const L = this.rt.coast.labels;
    const c = this.coast;
    const busy = this.task() === 'coast';
    // The crate of young mangroves, while there is a bank to plant.
    if (busy && !this.coastBanksDone() && !this.coastHolds(TRAY) && !this.canoeing) {
      this.offerIsle(offer, CRATE[0], CRATE[1], 80, 'coast.tray', L.tray, 'mangrove-bak', CRATE_H, { pic: { art: 'mangrove-bak', h: CRATE_H } });
    }
    // The spade, once the mangroves stand.
    if (busy && this.coastBanksDone() && !c.mud && !this.coastHolds(SPADE_TAG) && !this.canoeing) {
      this.offerIsle(offer, SPADE[0], SPADE[1], 70, 'coast.spade', L.spade, 'graafschep', SPADE_H, { pic: { art: 'graafschep', h: SPADE_H } });
    }
    if (!this.canoeing && !this.swimming()) {
      // Every tree (or planting spot) on both banks is a thing of its own: you tap the tree itself and walk
      // up to it on the bank, not to the middle of the creek between the banks.
      STRETCHES.forEach((_, k) => {
        bankSpots(k).forEach(([x, y], j) => {
          const id = String(j);
          if (!c.banks[k]) {
            if (busy) this.offerIsle(offer, x, y, SPOT_REACH, this.coastHolds(TRAY) ? 'coast.plant' : 'coast.bank', this.coastHolds(TRAY) ? L.plant : L.bank, 'mangrove-kiem', 30, { i: k, id, wide: 22 });
            return;
          }
          // Grown mangroves: look between their roots (as often as you like), or dig in their mud.
          if (this.coastGrown(k) < 1 && !busy) return;
          const tree = this.coastTree(k, j);
          const on = { i: k, id, pic: tree };
          if (this.coastHolds(SPADE_TAG)) this.offerIsle(offer, x, y, SPOT_REACH, 'coast.dig', L.dig, 'graafschep', tree.h, on);
          else this.offerIsle(offer, x, y, SPOT_REACH, 'coast.roots', L.roots, 'g-mangrove', tree.h, on);
        });
      });
    }
    // The meadow: dive from the buoy over it.
    if (this.sv.gear && (this.canoeing || this.swimming())) {
      this.offerIsle(offer, MEADOW_BUOY[0], MEADOW_BUOY[1], 120, 'coast.dive', L.dive, 'duikboei', BUOY_H);
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('coast.')) return super.isleAct(a);
    const H = this.rt.coast.hints;
    const c = this.coast;
    const s = this.s;
    const k = act.i ?? -1;
    const at = k >= 0 ? onCreek(STRETCHES[k]) : null;
    if (at) this.face(at.x, at.y);
    switch (act.op) {
      case 'coast.tray': {
        this.face(CRATE[0], CRATE[1]);
        if (s.carry) return this.hint(this.handsFull());
        this.coastClear(TRAY);
        this.poked.set('coast-crate', { t0: this.time, how: 'shake' });
        this.pickUp({ kind: 'thing', art: 'mangrove-bak', tag: TRAY }, CRATE[0], CRATE[1] - CRATE_H * 0.6);
        play('rustle', { at: 0.1 });
        return this.note(H.tray);
      }
      case 'coast.spade': {
        this.face(SPADE[0], SPADE[1]);
        if (s.carry) return this.hint(this.handsFull());
        this.coastClear(SPADE_TAG);
        this.pickUp({ kind: 'thing', art: 'graafschep', tag: SPADE_TAG }, SPADE[0], SPADE[1] - SPADE_H * 0.6);
        return this.note(H.spade);
      }
      case 'coast.bank':
        play('squish', { vol: 0.5 });
        return this.hint(H.needTray);
      case 'coast.plant': {
        if (c.banks[k] || !this.coastHolds(TRAY)) return;
        if (this.coastTide() > LOW) return this.hint(H.waitLow);
        play('squish');
        this.coastAt = k;
        return this.openScreen('coast-plant');
      }
      case 'coast.roots': {
        if (this.coastGrown(k) < 1) return this.hint(H.growing);
        if (this.coastTide() < HIGH) return this.hint(H.waitHigh);
        play('splash', { vol: 0.5 });
        this.coastAt = k;
        return this.openScreen('coast-roots');
      }
      case 'coast.dig': {
        if (this.coastGrown(k) < 1) return this.hint(H.growing);
        if (this.coastTide() > LOW) return this.hint(H.waitLow);
        if (!this.coastHolds(SPADE_TAG) || this.anim) return;
        this.coastAt = k;
        // The spade stays in your hands while you dig: taken out of them, it would be back on its stand for a moment.
        this.act('dig', 0.9, { kind: 'tool', art: 'graafschep' }, () => {
          play('squish');
          this.openScreen('coast-mud');
        });
        return;
      }
      case 'coast.dive': {
        this.face(MEADOW_BUOY[0], MEADOW_BUOY[1]);
        this.diveAt = MEADOW_DIVE;
        play('splash');
        play('bubble', { at: 0.2 });
        this.rings.push({ x: MEADOW_BUOY[0], y: MEADOW_BUOY[1], t0: this.time, big: 2 });
        return this.openScreen('dive');
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the screens ----------

  coastPlantSpec(): CoastPlantSpec {
    return { stretch: this.coastAt, perBank: grade() <= 1 ? 2 : 3 };
  }

  /** The planting screen closed: `ok` when both banks of the stretch are planted. */
  coastPlantDone(ok: boolean) {
    const k = this.coastAt;
    this.coastAt = -1;
    this.screen = '';
    const c = this.coast;
    if (!ok || k < 0 || c.banks[k]) return;
    c.banks[k] = 1;
    this.coastPop.set(k, this.time);
    const m = onCreek(STRETCHES[k]);
    play('grow');
    play('good', { at: 0.2 });
    this.burst(m.x, m.y - 20, 10, '#5cc46a');
    const left = c.banks.filter((b) => !b).length;
    if (!left) this.coastClear(TRAY);
    this.note(left ? fmt(this.rt.coast.hints.planted, { n: left }) : this.rt.coast.hints.banksDone);
    if (!this.score('coast', m.x, m.y - 40)) this.save();
  }

  coastRootsSpec(): CoastRootsSpec {
    const g = grade();
    const fish = ['jonge-vis', 'jonge-vis', 'jonge-baars', 'rifhaai', 'jonge-vis', 'jonge-baars', 'jonge-vis', 'vis-zij'];
    return { fish: fish.slice(0, 5 + Math.min(3, g)), seed: Math.floor(Math.random() * 1000) };
  }

  /** The roots screen closed: `ok` when every young fish was found. */
  coastRootsDone(ok: boolean) {
    const k = this.coastAt;
    this.coastAt = -1;
    this.screen = '';
    const c = this.coast;
    if (!ok || c.fish) return;
    c.fish = true;
    const m = onCreek(STRETCHES[Math.max(0, k)]);
    this.note(this.rt.coast.hints.fishDone);
    if (!this.score('coast', m.x, m.y - GROWN_H)) this.save();
  }

  coastMudSpec(): CoastMudSpec {
    const young = grade() <= 1;
    return { layers: young ? [0, 1, 3] : [0, 1, 2, 3], young };
  }

  /** The mud screen closed: `ok` when every layer has its age. The spade goes back. */
  coastMudDone(ok: boolean) {
    const k = this.coastAt;
    this.coastAt = -1;
    this.screen = '';
    const c = this.coast;
    if (!ok || c.mud) return;
    c.mud = true;
    this.coastClear(SPADE_TAG);
    const m = onCreek(STRETCHES[Math.max(0, k)]);
    this.note(this.rt.coast.hints.mudDone);
    if (!this.score('coast', m.x, m.y - 40)) this.save();
  }

  // ---------- the dive in the meadow ----------

  override diveSpec(): DiveSpec {
    const spec = super.diveSpec();
    if (this.diveAt !== MEADOW_DIVE) return spec;
    const T = this.rt.coast.meadow;
    spec.flat = true;
    delete spec.find;
    delete spec.count;
    delete spec.nets;
    spec.plant = { art: 'zeegras', n: 4 + Math.min(2, grade()), grown: this.coast.meadow, animal: 'zeepaardje', say: T.say, where: T.where, good: T.good, done: T.done };
    return spec;
  }

  override diveDone(r: DiveResult) {
    if (this.diveAt !== MEADOW_DIVE) return super.diveDone(r);
    this.diveAt = -1;
    this.screen = '';
    const [x, y] = MEADOW_BUOY;
    play('splash', { vol: 0.7 });
    this.rings.push({ x, y, t0: this.time, big: 1.8 });
    const c = this.coast;
    if (!r.planted || c.meadow || !this.reachedTask('coast')) return;
    c.meadow = true;
    this.note(this.rt.coast.hints.meadowDone);
    if (!this.score('coast', x, y - BUOY_H)) this.save();
  }

  // ---------- the job card, the arrow and the tips ----------

  protected override job(): ReturnType<WarmLayer['job']> {
    const base = super.job();
    if (this.task() !== 'coast' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const c = this.coast;
    const n = c.banks.filter(Boolean).length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return { ...base, steps: [step(0, n >= STRETCHES.length, { n, of: STRETCHES.length }), step(1, c.meadow), step(2, c.fish), step(3, c.mud)] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'coast' || this.s.carry?.kind === 'seed') return super.target();
    const c = this.coast;
    if (!this.coastBanksDone()) {
      if (!this.coastHolds(TRAY)) return { x: CRATE[0], y: CRATE[1], h: CRATE_H };
      const open = STRETCHES.map((_, k) => this.coastSpotNear(k)).filter((_, k) => !c.banks[k]);
      const m = open.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
      return { x: m.x, y: m.y, h: 30 };
    }
    if (!c.meadow) {
      if (!this.canoeing && !this.swimming() && !this.coastHolds(TRAY) && this.s.carry) return super.target();
      return { x: MEADOW_BUOY[0], y: MEADOW_BUOY[1], h: BUOY_H };
    }
    // No arrow while the mangroves are still growing: there is nothing to do yet (the tip says to wait).
    if (!c.fish && this.coastGrownNear() < 0) return null;
    const k = Math.max(0, this.coastGrownNear());
    const m = this.coastSpotNear(k);
    const h = this.coastTree(k, m.i).h;
    if (!c.fish) return { x: m.x, y: m.y, h };
    if (!c.mud) {
      if (!this.coastHolds(SPADE_TAG)) return { x: SPADE[0], y: SPADE[1], h: SPADE_H };
      return { x: m.x, y: m.y, h };
    }
    return null;
  }

  /** Waiting for the tide, or where the job goes on when the arrow alone does not say what to do. */
  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    if (t || this.task() !== 'coast') return t;
    const c = this.coast;
    const H = this.rt.coast.hints;
    const near = this.coastNearBank();
    if (near && this.coastWaits() === 'low') return { key: 'coast.low', pages: [H.waitLow], keep: true };
    if (near && this.coastWaits() === 'high') return { key: 'coast.high', pages: [H.waitHigh], keep: true };
    if (this.coastBanksDone() && !c.meadow && !this.canoeing && !this.swimming()) return { key: 'coast.meadow', pages: [H.toMeadow], keep: true };
    if (c.meadow && !c.fish && this.coastGrownNear() < 0) return { key: 'coast.grow', pages: [H.growing], keep: true };
    if (c.meadow && !c.fish && this.coastGrownNear() >= 0 && !this.s.carry) return { key: 'coast.roots', pages: [H.toRoots], keep: true };
    return null;
  }

  /** Standing by the creek. */
  private coastNearBank(): boolean {
    return STRETCHES.some((t) => {
      const m = onCreek(t);
      return Math.hypot(m.x - this.p.x, m.y - this.p.y) < BANK_REACH * 1.6;
    });
  }

  /** Which tide the child needs now: low (to plant or dig) or high (to see the fish). */
  private coastWants(): 'low' | 'high' | null {
    if (this.task() !== 'coast') return null;
    const c = this.coast;
    if ((this.coastHolds(TRAY) && !this.coastBanksDone()) || (this.coastHolds(SPADE_TAG) && !c.mud && this.coastGrownNear() >= 0)) return 'low';
    if (c.meadow && !c.fish && !this.s.carry && this.coastGrownNear() >= 0) return 'high';
    return null;
  }

  /** What the child, by the creek, is waiting for: the tide it needs, while the other one is there. */
  private coastWaits(): 'low' | 'high' | null {
    const want = this.coastWants();
    const tide = this.coastTide();
    if (want === 'low') return tide > LOW ? 'low' : null;
    if (want === 'high') return tide < HIGH ? 'high' : null;
    return null;
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    // The planted mangroves grow; saved once a stretch is grown up.
    const banks = this.coast.banks;
    for (let k = 0; k < banks.length; k++) {
      if (!banks[k] || banks[k] >= GROW + 1) continue;
      banks[k] = Math.min(GROW + 1, banks[k] + dt);
      if (banks[k] >= GROW + 1) this.save();
    }
    const before = this.coastTide();
    // By the creek with work to do, the tide turns quickly to the one you need, and then stays while you work.
    const near = this.coastNearBank();
    const hurry = !near || !this.coastWants() ? 1 : this.coastWaits() ? 3 : 0;
    this.coastPhase = (this.coastPhase + (dt * hurry) / TIDE) % 1;
    const after = this.coastTide();
    // The water turning: a slosh as it comes in, a squelch as the mud shows.
    if (before <= HIGH && after > HIGH && this.coastNearBank()) play('slosh', { vol: 0.5 });
    if (before >= LOW && after < LOW && this.coastNearBank()) play('squish', { vol: 0.4 });
  }

  // ---------- drawing ----------

  /** The creek's mud banks at low tide (the water covers them at high tide), and the seagrass in the meadow. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const low = 1 - this.coastTide();
    const { line, width } = PLACES.creek;
    if (low > 0.02 && line.some(([x, y]) => inView(x, y, 200))) {
      const path = () => {
        ctx.beginPath();
        line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      };
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // The mud, as wide as the creek and its banks; then the water that is left in the middle.
      ctx.globalAlpha = Math.min(1, low * 1.4) * 0.95;
      ctx.strokeStyle = MUD;
      ctx.lineWidth = width * 2 + 34;
      path();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 18]);
      path();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = this.g.theme.pond[1];
      ctx.lineWidth = width * (2 - low * 1.3);
      path();
      ctx.stroke();
      ctx.restore();
    }
    if (!this.reachedTask('coast')) return;
    // The bare banks still to plant: a patch of churned mud where each seedling goes, while the job is on.
    if (this.task() === 'coast') {
      STRETCHES.forEach((_, k) => {
        if (this.coast.banks[k]) return;
        bankSpots(k).forEach(([x, y], i) => {
          if (!inView(x, y, 40)) return;
          ctx.fillStyle = 'rgba(74,58,42,0.55)';
          ellipse(ctx, x, y, 15, 6);
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(this.time * 3 + i)})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ellipse(ctx, x, y, 18, 8);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      });
    }
    // The meadow under the water: a few tufts at first, a whole meadow once planted, and the seahorse back in it.
    const m = PLACES.meadow;
    if (!inView(m.x, m.y, m.rx)) return;
    const l = this.rd.lagoon;
    ctx.save();
    ellipse(ctx, l.x, l.y, l.rx - 3, l.ry - 3);
    ctx.clip();
    // Seen through the water: faint, like the coral.
    ctx.globalAlpha = 0.42;
    const n = this.coast.meadow ? 22 : 5;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt((i + 0.5) / 22);
      const x = m.x + Math.cos(a) * m.rx * 0.85 * r;
      const y = m.y + Math.sin(a) * m.ry * 0.8 * r;
      this.sprite('zeegras', x, y, 26 + (i % 3) * 5, { shadow: false, rot: Math.sin(this.time * 1.3 + i) * 0.06 });
    }
    if (this.coast.meadow) {
      const t = this.time;
      this.sprite('zeepaardje', m.x + Math.sin(t * 0.4) * 60, m.y + Math.cos(t * 0.5) * 20, 34, { shadow: false, flip: Math.cos(t * 0.4) < 0, lift: Math.sin(t * 2) * 3 });
    }
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    if (!this.reachedTask('coast')) return;
    const c = this.coast;
    const t = this.time;
    const tide = this.coastTide();
    // The crate of young mangroves by the creek, while there is a bank to plant; the spade stuck in the sand beside it.
    if (!this.coastBanksDone()) {
      add(CRATE[0], CRATE[1], () => {
        const w = this.wob('coast-crate');
        this.sprite('mangrove-bak', CRATE[0], CRATE[1], CRATE_H, { rot: w.rot, lift: w.lift });
      });
    }
    const spadeOut = this.coastHolds(SPADE_TAG) || this.droppedHere().some((d) => d.carry.kind === 'thing' && d.carry.tag === SPADE_TAG);
    if (!c.mud && !spadeOut) add(SPADE[0], SPADE[1], () => this.sprite('graafschep', SPADE[0], SPADE[1], SPADE_H, { rot: 0.12 }));
    // The mangroves along both banks: seedlings that grow into trees on stilt roots. At high tide the water stands round them.
    STRETCHES.forEach((_, k) => {
      const g = this.coastGrown(k);
      if (g < 0) return;
      const pop = this.pop(this.coastPop.get(k) ?? -9, 1.6);
      bankSpots(k).forEach(([x, y], i) => {
        add(x, y, () => {
          const sway = Math.sin(t * 1.2 + i + k) * 0.03;
          const tree = this.coastTree(k, i);
          this.sprite(tree.art, x, y, tree.h * pop, { rot: g < 0.45 ? sway : sway * 0.5 });
          if (tide > 0.55) {
            const ctx = this.ctx;
            ctx.strokeStyle = `rgba(255,255,255,${(tide - 0.55) * 1.6})`;
            ctx.lineWidth = 2.5;
            ellipse(ctx, x, y + 2, 20 + Math.sin(t * 2 + i) * 2, 6);
            ctx.stroke();
          }
        });
      });
    });
    // The buoy over the meadow.
    const [bx, by] = MEADOW_BUOY;
    add(bx, by, () => {
      this.sprite('duikboei', bx, by + 14 + Math.sin(t * 2 + 3) * 2, BUOY_H, { shadow: false });
      if (c.meadow) this.drawTick(bx + 22, by - BUOY_H + 8, pulse);
    });
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.coast, this.coastFresh(to > this.jobOf('coast')));
    this.coastAt = -1;
    this.save();
  }

  /** For testing: the mangroves grown at once, and the tide turned low or high. */
  debugCoast(what: 'grow' | 'low' | 'high') {
    if (what === 'grow') this.coast.banks = this.coast.banks.map((b) => (b ? GROW + 1 : 0));
    else this.coastPhase = what === 'low' ? 0 : 0.5;
    this.save();
  }
}

import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import type { Carry, Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { NetLayer } from './nets';
import { PLACES } from './places';
import { BEACH_BINS, BIN, BOOM_SPOTS, DRAIN, FLOAT_PILE, LITTER_SPOTS, SCOOP, SIEVE_HOME, VILLAGE_KIT } from './plastic-map';

// Jobs 3 and 4 (`bron`, `kruimels`): where sea plastic comes from, and that it only gets smaller. Also the
// drifting-plastic system. See docs/koraalzee-plan.md, and src/world/reef/nets.ts for how a layer is made.
//
// The drifting plastic. Plastic comes from three sources on land and one at sea: the village's overflowing
// bin (the wind blows bags out of it into the street), the drain (what lies in the street washes down it into
// the creek), the creek itself (it carries all that down to the sea) and the open sea. Bottles, bags, straws and
// slippers float down the creek and wash up on the west beach on a slow clock. Each source the child closes
// (a lid on the bin, a grate on the drain, the floating boom across the creek's mouth) makes less come; the
// open sea always brings a little. `sourcesClosed()` tells the later parts (0-3).
//
// Job 3 (source): clean the beach into the bins. Then it is dirty again: follow one bottle back up the creek
// to the drain and the bin (BottleTrail.tsx). Then stop it there: carry the floats one by one to the creek's
// mouth and lay the boom across it, fit the grate on the drain and the lid on the bin.
//
// Job 4 (crumbs): take Lani's sieve from beside the reef lab, scoop sand at the tide line on the south beach
// and bring it to the lab: sieve it and sort what is left under the magnifier (Sieve.tsx). Then the food chain
// (FoodChain.tsx) and the time line (TimeLine.tsx), also in the lab.

/** The texts of this layer: `ReefText['plastic']`, in src/i18n/reef/<nl|en>-plastic.ts. */
export type PlasticText = {
  labels: Record<string, string>;
  hints: Record<string, string>;
  trail: TrailText;
  sieve: SieveText;
  chain: ChainText;
  line: LineText;
};

/** Following the bottle back (BottleTrail.tsx). The dead ends by their kind; `{n}`: how many forks to go. */
export type TrailText = {
  title: string;
  back: string;
  how: string;
  clue: string;
  wrong: string;
  ends: Record<'palms' | 'rocks' | 'well', string>;
  drain: string;
  bin: string;
  replay: string;
  done: string;
};
/** Sieving and sorting (Sieve.tsx). The four kinds by their key. `{n}` plastic crumbs in one scoop. */
export type SieveText = {
  title: string;
  back: string;
  shake: string;
  shook: string;
  sort: string;
  kinds: Record<'sand' | 'shell' | 'animal' | 'plastic', string>;
  right: Record<'sand' | 'shell' | 'animal' | 'plastic', string>;
  wrong: string;
  count: string;
  countWrong: string;
  done: string;
};
/** The food chain (FoodChain.tsx): the animals, then the crumbs that go up. */
export type ChainText = {
  title: string;
  back: string;
  build: string;
  /** A wrong animal on the bottom step, and on a step higher up. */
  first: string;
  wrong: string;
  built: string;
  names: Record<'plankton' | 'small' | 'big' | 'pelican', string>;
  /** `{a}` eats `{n}` of `{b}`: how many crumbs are in it now? */
  eats: string;
  sumWrong: string;
  sumRight: string;
  done: string;
};
/** The time line (TimeLine.tsx): three scales, each thing by its key. */
export type LineText = {
  title: string;
  back: string;
  how: string;
  scales: [string, string, string];
  marks: [string[], string[], string[]];
  things: Record<'banana' | 'paper' | 'wood' | 'can' | 'bottle' | 'net', string>;
  /** How long each thing stays, in words: no exact numbers. */
  takes: Record<'banana' | 'paper' | 'wood' | 'can' | 'bottle' | 'net', string>;
  /** After a guess ({thing}, {takes}): near, it stays longer, it goes sooner. */
  close: string;
  longer: string;
  shorter: string;
  /** Zooming out to the next line ({scale}; {before}: the line before). */
  zoomAsk: string;
  zoomOut: string;
  zoom: string;
  crumbs: string;
  done: string;
};

/** What the screens need. */
export type TrailSpec = { grade: number };

/** A piece of plastic lying on the beach. */
type Litter = { id: number; x: number; y: number; art: string };

/** What is saved. */
type PlasticSave = {
  /** The plastic lying on the beach now, and the next piece's number. */
  beach: Litter[];
  next: number;
  /** Job 3: pieces of the first lot put in the bins; the first lot gone; it came back (the bottle to follow lies at the mouth); followed. */
  binned: number;
  cleaned: boolean;
  back: boolean;
  trail: boolean;
  /** The three fixes: the floats of the boom laid, the grate, the lid. */
  floats: boolean[];
  grate: boolean;
  lid: boolean;
  /** Job 4: the three screens in the lab. */
  sieve: boolean;
  chain: boolean;
  line: boolean;
};

const LITTER_ART = ['bottle', 'zak', 'rietje', 'slipper'];
const LITTER_H: Record<string, number> = { bottle: 30, zak: 32, rietje: 30, slipper: 24 };
/** How many lie on the beach at first: the lot the child cleans up. */
const FIRST = 6;
/** Tags of what you carry. Litter keeps its tag after the job (it keeps washing up); the job's tools are put away when it is done. */
const LITTER = 'plastic:-1:litter';
const FLOAT = 'source:-1:float';
const GRATE = 'source:-1:grate';
const LID = 'source:-1:lid';
const SIEVE = 'crumbs:-1:sieve';
const SAND = 'crumbs:-1:sand';
/** How tall things are drawn. */
const DRAIN_H = 66;
const BIN_H = 74;
const FLOAT_H = 26;
const KIT_H = 34;
const SIEVE_H = 36;
const LAB_H = 150;
const BIN_BEACH_H = 62;
/** Seconds between two pieces washing up when only the open sea brings plastic; with every source open, four times as often. */
const WASH = 80;
/** The second lot, after the first beach clean: how soon, and how many. */
const BACK_AFTER = 3;
const BACK_N = 4;

const fresh = (source: boolean, crumbs: boolean): PlasticSave => ({
  beach: source ? [] : LITTER_SPOTS.slice(0, FIRST).map(([x, y], i) => ({ id: i, x, y, art: LITTER_ART[i % LITTER_ART.length] })),
  next: FIRST,
  binned: source ? FIRST : 0,
  cleaned: source,
  back: source,
  trail: source,
  floats: BOOM_SPOTS.map(() => source),
  grate: source,
  lid: source,
  sieve: crumbs,
  chain: crumbs,
  line: crumbs,
});

/** Something drifting (drawn only): from the bin into the street, out of the drain, down the creek. */
type Drift = { art: string; t0: number; kind: 'blow' | 'drop' | 'creek'; stop?: number };

/** A point along a line of points, `q` from 0 (its start) to 1 (its end). */
function along(line: P[], q: number): P {
  const lens = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1]));
  let d = Math.max(0, Math.min(1, q)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(1, d / lens[i]) : 0;
      return [line[i][0] + (line[i + 1][0] - line[i][0]) * k, line[i][1] + (line[i + 1][1] - line[i][1]) * k];
    }
    d -= lens[i];
  }
  return line[line.length - 1];
}

/** Blends two `#rrggbb` colours. */
function mix(a: string, b: string, p: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const q = Math.min(1, Math.max(0, p));
  const c = (shift: number) => {
    const from = (pa >> shift) & 255;
    return Math.round(from + (((pb >> shift) & 255) - from) * q).toString(16).padStart(2, '0');
  };
  return `#${c(16)}${c(8)}${c(0)}`;
}

/** The creek from its head to a little past its mouth (into the sea), and how far along it the boom lies. */
const CREEK: P[] = [...PLACES.creek.line, [10, 1004]];
const BOOM_AT = 0.74;

export class PlasticLayer extends NetLayer {
  private pl: PlasticSave;
  /** Pieces that just washed up (id -> when): they slide in from the sea. */
  private plWashed = new Map<number, number>();
  private plClock = 0;
  private plBackAt = -1;
  private plDrifts: Drift[] = [];
  private plNextBlow = 4;
  private plNextDrop = 2;
  private plNextCreek = 1;

  constructor(...args: ConstructorParameters<typeof NetLayer>) {
    super(...args);
    this.pl = this.part('plastic', fresh(false, false));
    this.load([
      'bottle', 'zak', 'rietje', 'slipper', 'bin-pmd', 'dorphuis', 'dorphuis-b', 'dorphuis-c', 'regenput', 'regenput-rooster', 'rooster',
      'vuilbak-vol', 'vuilbak-dicht', 'deksel', 'drijver', 'zeef', 'zeef-zand', 'riflab',
    ]);
  }

  // ---------- what the later parts read ----------

  override sourcesClosed(): number {
    const p = this.pl;
    return (p.floats.every(Boolean) ? 1 : 0) + (p.grate ? 1 : 0) + (p.lid ? 1 : 0);
  }

  // ---------- what you hold ----------

  private plHolds(tag: string): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === tag;
  }

  /** Something of this kind put down somewhere on the island. */
  private plLying(tag: string): { x: number; y: number } | undefined {
    return this.droppedHere().find((d) => d.carry.kind === 'thing' && d.carry.tag === tag);
  }

  protected override isTool(item: Carry): boolean {
    return (item.kind === 'thing' && item.tag === SIEVE) || super.isTool(item);
  }

  private plBoomDone(): boolean {
    return this.pl.floats.every(Boolean);
  }

  /** Floats still on the pile: the ones laid, in your hands or put down somewhere are not. */
  private plOnPile(): number {
    const lying = this.droppedHere().filter((d) => d.carry.kind === 'thing' && d.carry.tag === FLOAT).length;
    return this.pl.floats.filter((f) => !f).length - (this.plHolds(FLOAT) ? 1 : 0) - lying;
  }

  /** The bottle to follow back: at the creek's mouth, once the plastic came back. */
  private plBottle(): P | null {
    const p = this.pl;
    return p.back && !p.trail && this.reachedTask('source') ? [BOOM_SPOTS[0][0] - 20, BOOM_SPOTS[0][1] + 34] : null;
  }

  // ---------- what you can do ----------

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.canoeing) return list;
    list.push({ x: BIN[0], y: BIN[1] - 4, r: 16 });
    return list;
  }

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (this.canoeing) return;
    const L = this.rt.plastic.labels;
    const p = this.pl;
    const source = this.reachedTask('source');
    if (source) {
      const litter = this.plHolds(LITTER);
      // The plastic on the beach, and the bins it goes in.
      if (!this.s.carry) p.beach.forEach((l) => this.offerIsle(offer, l.x, l.y, 70, 'plastic.pick', L.pick, l.art, LITTER_H[l.art] ?? 30, { i: l.id }));
      if (litter) {
        BEACH_BINS.forEach(([x, y], k) => this.offerIsle(offer, x, y, 80, 'plastic.bin', L.bin, 'bin-pmd', BIN_BEACH_H, { i: k }));
        if (p.lid) this.offerIsle(offer, BIN[0], BIN[1], 80, 'plastic.bin', L.bin, 'vuilbak-dicht', BIN_H, { i: -1 });
      }
      const bottle = this.plBottle();
      if (bottle) this.offerIsle(offer, bottle[0], bottle[1], 80, 'plastic.follow', L.follow, 'bottle', 34);
    }
    if (source && p.trail && this.task() === 'source') {
      // The floats of the boom, one at a time from their pile to their place across the creek's mouth.
      if (!this.plBoomDone()) {
        if (!this.s.carry && this.plOnPile() > 0) this.offerIsle(offer, FLOAT_PILE[0], FLOAT_PILE[1], 80, 'plastic.float', L.float, 'drijver', FLOAT_H * 1.6);
        if (this.plHolds(FLOAT)) {
          BOOM_SPOTS.forEach(([x, y], i) => {
            if (!p.floats[i] && !this.landing(`plastic-float-${i}`)) this.offerIsle(offer, x, y, 110, 'plastic.lay', L.lay, 'drijver', FLOAT_H, { i });
          });
        }
      }
      // The grate and the lid, ready in the village.
      const [kx, ky] = VILLAGE_KIT;
      if (!p.grate && !this.s.carry && !this.plLying(GRATE)) this.offerIsle(offer, kx - 22, ky, 70, 'plastic.take', L.grate, 'rooster', KIT_H, { i: 0 });
      if (!p.lid && !this.s.carry && !this.plLying(LID)) this.offerIsle(offer, kx + 26, ky + 6, 70, 'plastic.take', L.lid, 'deksel', KIT_H, { i: 1 });
      if (!p.grate && !this.landing('plastic-grate')) this.offerIsle(offer, DRAIN[0], DRAIN[1], 90, 'plastic.grate', L.fitGrate, 'regenput', DRAIN_H);
      if (!p.lid && !this.landing('plastic-lid')) this.offerIsle(offer, BIN[0], BIN[1], 80, 'plastic.lid', L.fitLid, 'vuilbak-vol', BIN_H);
    }
    if (this.task() === 'crumbs') {
      const [sx, sy] = SIEVE_HOME;
      const sieveOut = this.plHolds(SIEVE) || this.plHolds(SAND) || !!this.plLying(SIEVE) || !!this.plLying(SAND);
      if (!p.sieve && !this.s.carry && !sieveOut) this.offerIsle(offer, sx, sy, 70, 'plastic.sieve', L.sieve, 'zeef', SIEVE_H);
      if (this.plHolds(SIEVE)) this.offerIsle(offer, SCOOP[0], SCOOP[1], 80, 'plastic.scoop', L.scoop, 'zeef-zand', 24);
      const [lx, ly] = this.rd.lab;
      if ((!p.sieve && this.plHolds(SAND)) || (p.sieve && (!p.chain || !p.line))) this.offerIsle(offer, lx, ly, 120, 'plastic.lab', L.lab, 'riflab', LAB_H);
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('plastic.')) return super.isleAct(a);
    const p = this.pl;
    const H = this.rt.plastic.hints;
    const i = act.i ?? -1;
    switch (act.op) {
      case 'plastic.pick': {
        const k = p.beach.findIndex((l) => l.id === i);
        const l = p.beach[k];
        if (!l) return;
        this.face(l.x, l.y);
        if (this.s.carry) return this.hint(this.handsFull());
        p.beach.splice(k, 1);
        this.pickUp({ kind: 'thing', art: l.art, tag: LITTER }, l.x, l.y - 12);
        play('rustle', { vol: 0.6 });
        if (!p.cleaned) this.note(H.toBin ?? '');
        this.save();
        return;
      }
      case 'plastic.bin': {
        const [x, y] = i < 0 ? BIN : BEACH_BINS[i] ?? BEACH_BINS[0];
        this.face(x, y);
        if (!this.plHolds(LITTER)) return;
        this.putDown(`plastic-bin-${i}`, x, y - BIN_BEACH_H * 0.8, () => {
          play('clunk');
          this.poked.set(`plastic-bin-${i}`, { t0: this.time, how: 'bounce' });
          this.plBinned(x, y);
        });
        return;
      }
      case 'plastic.follow': {
        const b = this.plBottle();
        if (!b) return;
        this.face(b[0], b[1]);
        return this.openScreen('plastic-trail');
      }
      case 'plastic.float': {
        const [x, y] = FLOAT_PILE;
        this.face(x, y);
        if (this.s.carry) return this.hint(this.handsFull());
        this.poked.set('plastic-pile', { t0: this.time, how: 'shake' });
        this.pickUp({ kind: 'thing', art: 'drijver', tag: FLOAT }, x, y - 20);
        play('thump', { vol: 0.6 });
        this.note(H.floatTaken ?? '');
        return;
      }
      case 'plastic.lay': {
        if (!this.plHolds(FLOAT) || p.floats[i]) return;
        const [x, y] = BOOM_SPOTS[i];
        this.face(x, y);
        this.putDown(`plastic-float-${i}`, x, y - 6, () => {
          p.floats[i] = true;
          play('splash', { vol: 0.6 });
          play('lap', { at: 0.15, vol: 0.5 });
          this.rings.push({ x, y, t0: this.time, big: 1.2 });
          const left = p.floats.filter((f) => !f).length;
          if (left) {
            this.note(fmt(H.floatLaid ?? '', { n: left }));
            this.save();
            return;
          }
          play('good', { at: 0.2 });
          this.plFixed(x, y - 40, H.boomDone ?? '');
        });
        return;
      }
      case 'plastic.take': {
        const [kx, ky] = VILLAGE_KIT;
        this.face(kx, ky);
        if (this.s.carry) return this.hint(this.handsFull());
        if (i === 0) this.pickUp({ kind: 'thing', art: 'rooster', tag: GRATE }, kx - 22, ky - 14);
        else this.pickUp({ kind: 'thing', art: 'deksel', tag: LID }, kx + 26, ky - 10);
        play('clank', { vol: 0.6 });
        this.note((i === 0 ? H.grateTaken : H.lidTaken) ?? '');
        return;
      }
      case 'plastic.grate': {
        const [x, y] = DRAIN;
        this.face(x, y);
        if (!this.plHolds(GRATE)) return this.hint(H.needGrate ?? '');
        this.putDown('plastic-grate', x, y - DRAIN_H * 0.5, () => {
          p.grate = true;
          play('clang');
          play('ratchet', { at: 0.2, dur: 0.4 });
          this.burst(x, y - DRAIN_H * 0.5, 8, '#cfd6dd');
          this.plFixed(x, y - DRAIN_H, H.grateDone ?? '');
        });
        return;
      }
      case 'plastic.lid': {
        const [x, y] = BIN;
        this.face(x, y);
        if (!this.plHolds(LID)) return this.hint(H.needLid ?? '');
        this.putDown('plastic-lid', x, y - BIN_H, () => {
          p.lid = true;
          play('clunk');
          play('click', { at: 0.15 });
          this.burst(x, y - BIN_H, 8, '#7ccf6a');
          this.plFixed(x, y - BIN_H, H.lidDone ?? '');
        });
        return;
      }
      case 'plastic.sieve': {
        const [x, y] = SIEVE_HOME;
        this.face(x, y);
        if (this.s.carry) return this.hint(this.handsFull());
        this.pickUp({ kind: 'thing', art: 'zeef', tag: SIEVE }, x, y - 16);
        this.note(H.sieveTaken ?? '');
        return;
      }
      case 'plastic.scoop': {
        const [x, y] = SCOOP;
        this.face(x, y);
        if (!this.plHolds(SIEVE)) return;
        play('dig');
        play('crunch', { at: 0.2, vol: 0.5 });
        this.burst(x, y - 6, 8, '#f3deaa');
        this.s.carry = { kind: 'thing', art: 'zeef-zand', tag: SAND };
        this.note(H.scooped ?? '');
        this.save();
        return;
      }
      case 'plastic.lab': {
        const [x, y] = this.rd.lab;
        this.face(x, y);
        if (!p.sieve) {
          if (!this.plHolds(SAND)) return this.hint(H.needSand ?? '');
          return this.openScreen('plastic-sieve');
        }
        return this.openScreen(!p.chain ? 'plastic-chain' : 'plastic-line');
      }
      default:
        return super.isleAct(a);
    }
  }

  /** A piece of plastic went in a bin. */
  private plBinned(x: number, y: number) {
    const p = this.pl;
    const H = this.rt.plastic.hints;
    if (p.cleaned || this.task() !== 'source') return this.save();
    p.binned = Math.min(FIRST, p.binned + 1);
    const left = FIRST - p.binned;
    if (left > 0 && p.beach.length) {
      this.note(fmt(H.binLeft ?? '', { n: left }));
      return this.save();
    }
    // The first lot is gone: the beach is clean, for a moment.
    p.cleaned = true;
    p.binned = FIRST;
    this.plBackAt = this.time + BACK_AFTER;
    play('good');
    this.note(H.clean ?? '');
    if (!this.score('source', x, y - 60)) this.save();
  }

  /** One of the three fixes is done. */
  private plFixed(x: number, y: number, said: string) {
    const left = 3 - this.sourcesClosed();
    this.note(left ? `${said} ${fmt(this.rt.plastic.hints.fixLeft ?? '', { n: left })}` : said);
    if (!this.score('source', x, y)) this.save();
  }

  // ---------- the screens ----------

  plasticSpec(): TrailSpec {
    return { grade: grade() };
  }

  /** The trail screen closed: `ok` when the bottle was followed all the way to the bin. You pick the bottle up. */
  plasticTrailDone(ok: boolean) {
    this.screen = '';
    const p = this.pl;
    if (!ok || p.trail) return;
    p.trail = true;
    const at = this.plBottle() ?? BOOM_SPOTS[0];
    if (!this.s.carry) this.pickUp({ kind: 'thing', art: 'bottle', tag: LITTER }, at[0], at[1] - 14);
    this.note(this.rt.plastic.hints.followed ?? '');
    if (!this.score('source', at[0], at[1] - 60)) this.save();
  }

  /** A lab screen of job 4 closed: `ok` when it was finished. */
  plasticDone(which: 'sieve' | 'chain' | 'line', ok: boolean) {
    this.screen = '';
    const p = this.pl;
    if (!ok || p[which]) return;
    p[which] = true;
    // The sieve stays in the lab: Lani keeps it.
    if (which === 'sieve' && (this.plHolds(SAND) || this.plHolds(SIEVE))) this.s.carry = null;
    const H = this.rt.plastic.hints;
    this.note((which === 'sieve' ? H.sieved : which === 'chain' ? H.chained : H.lined) ?? '');
    const [x, y] = this.rd.lab;
    if (!this.score('crumbs', x, y - LAB_H)) this.save();
  }

  // ---------- the job card, the arrow and the tips ----------

  protected override job(): ReturnType<NetLayer['job']> {
    const base = super.job();
    const task = this.task();
    if ((task !== 'source' && task !== 'crumbs') || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const p = this.pl;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    if (task === 'source') {
      const laid = p.floats.filter(Boolean).length;
      return {
        ...base,
        steps: [
          step(0, p.cleaned, { n: p.binned, of: FIRST }),
          step(1, p.trail),
          step(2, this.plBoomDone(), { n: laid, of: p.floats.length }),
          step(3, p.grate),
          step(4, p.lid),
        ],
      };
    }
    return { ...base, steps: [step(0, p.sieve), step(1, p.chain), step(2, p.line)] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if ((task !== 'source' && task !== 'crumbs') || this.s.carry?.kind === 'seed') return super.target();
    const p = this.pl;
    const at = ([x, y]: P, h: number) => ({ x, y, h });
    const near = (list: P[]) => list.slice().sort((a, b) => Math.hypot(a[0] - this.p.x, a[1] - this.p.y) - Math.hypot(b[0] - this.p.x, b[1] - this.p.y))[0];
    if (this.canoeing) return null;
    if (this.plHolds(LITTER)) return at(near(p.lid ? [...BEACH_BINS, BIN] : BEACH_BINS), BIN_BEACH_H);
    if (task === 'source') {
      if (!p.cleaned) {
        const l = near(p.beach.map((b) => [b.x, b.y] as P));
        return l ? at(l, 30) : null;
      }
      const bottle = this.plBottle();
      if (bottle) return at(bottle, 34);
      if (!p.trail) return null;
      if (this.plHolds(FLOAT)) {
        const open = BOOM_SPOTS.filter((_, i) => !p.floats[i]);
        return open.length ? at(near(open), FLOAT_H) : null;
      }
      if (this.plHolds(GRATE)) return at(DRAIN, DRAIN_H);
      if (this.plHolds(LID)) return at(BIN, BIN_H);
      if (!this.plBoomDone() && this.plOnPile() > 0) return at(FLOAT_PILE, FLOAT_H * 1.6);
      // The grate or the lid still waiting: at the very thing (they lie apart, left and right of
      // the kit's spot), or where the player put it down.
      const [kx, ky] = VILLAGE_KIT;
      if (!p.grate) return this.plLying(GRATE) ? { ...this.plLying(GRATE)!, h: KIT_H } : at([kx - 22, ky], KIT_H);
      if (!p.lid) return this.plLying(LID) ? { ...this.plLying(LID)!, h: KIT_H } : at([kx + 26, ky + 6], KIT_H * 0.8);
      return null;
    }
    if (!p.sieve) {
      if (this.plHolds(SAND)) return at(this.rd.lab, LAB_H);
      if (this.plHolds(SIEVE)) return at(SCOOP, 24);
      const out = this.plLying(SIEVE) ?? this.plLying(SAND);
      if (out) return { x: out.x, y: out.y, h: SIEVE_H };
      return at(SIEVE_HOME, SIEVE_H);
    }
    return at(this.rd.lab, LAB_H);
  }

  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    if (t || this.canoeing) return t;
    const task = this.task();
    const p = this.pl;
    const H = this.rt.plastic.hints;
    if (task === 'source') {
      if (this.plBottle() && !this.s.carry) return { key: 'source.follow', pages: [H.follow ?? ''], keep: true };
      if (p.trail && !this.s.carry && this.sourcesClosed() === 0 && !p.floats.some(Boolean)) return { key: 'source.fix', pages: [H.fix ?? ''], keep: true };
    }
    if (task === 'crumbs') {
      if (this.plHolds(SIEVE)) return { key: 'crumbs.scoop', pages: [H.toScoop ?? ''], keep: true };
      if (this.plHolds(SAND)) return { key: 'crumbs.lab', pages: [H.toLab ?? ''], keep: true };
    }
    return null;
  }

  // ---------- every frame: the plastic drifts ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const p = this.pl;
    const t = this.time;
    // The second lot, right after the first beach clean: the sea brings it back.
    if (this.plBackAt >= 0 && t >= this.plBackAt) {
      this.plBackAt = -1;
      for (let k = 0; k < BACK_N; k++) this.plWashUp();
      p.back = true;
      this.sfx('splash', LITTER_SPOTS[0][0], LITTER_SPOTS[0][1], 1200);
      this.note(this.rt.plastic.hints.back ?? '');
      this.save();
    }
    if (p.cleaned && !p.back && this.plBackAt < 0) this.plBackAt = t + BACK_AFTER;
    // After that, plastic keeps washing up on a slow clock: faster the more sources are open.
    if (p.back) {
      const open = 4 - this.sourcesClosed();
      const cap = 2 + open * 2;
      this.plClock += dt * open;
      if (this.plClock >= WASH) {
        this.plClock = 0;
        if (p.beach.length < cap) {
          this.plWashUp();
          this.save();
        }
      }
    }
    // What drifts: bags blown out of the open bin, bottles out of the open drain, plastic down the creek.
    if (!p.lid && t > this.plNextBlow) {
      this.plDrifts.push({ art: Math.random() < 0.6 ? 'zak' : 'rietje', t0: t, kind: 'blow' });
      this.plNextBlow = t + 7 + Math.random() * 5;
    }
    if (!p.grate && t > this.plNextDrop) {
      this.plDrifts.push({ art: Math.random() < 0.6 ? 'bottle' : 'zak', t0: t, kind: 'drop' });
      this.plNextDrop = t + 6 + Math.random() * 5;
    }
    if (t > this.plNextCreek) {
      // Down the creek: what came out of the drain, and a little from further up.
      const stuck = this.plDrifts.filter((d) => d.stop !== undefined).length;
      if (!this.plBoomDone() || stuck < 3) this.plDrifts.push({ art: LITTER_ART[Math.floor(Math.random() * 4)], t0: t, kind: 'creek', ...(this.plBoomDone() ? { stop: BOOM_AT - stuck * 0.012 } : {}) });
      this.plNextCreek = t + (p.grate ? 16 : 8) + Math.random() * 6;
    }
    this.plDrifts = this.plDrifts.filter((d) => {
      const age = t - d.t0;
      if (d.kind === 'blow') return age < 3;
      if (d.kind === 'drop') return age < 1.2;
      return d.stop !== undefined ? this.plBoomDone() || age < 40 : age < 28;
    });
    // A boom taken away (testing): what it held drifts on.
    if (!this.plBoomDone()) for (const d of this.plDrifts) if (d.stop !== undefined) delete d.stop;
  }

  /** One piece of plastic washes up on a free spot of the beach. */
  private plWashUp() {
    const p = this.pl;
    const free = LITTER_SPOTS.filter(([x, y]) => !p.beach.some((l) => Math.hypot(l.x - x, l.y - y) < 20));
    if (!free.length) return;
    const [x, y] = free[Math.floor(Math.random() * free.length)];
    const id = p.next++;
    p.beach.push({ id, x: x + Math.round((Math.random() - 0.5) * 16), y: y + Math.round((Math.random() - 0.5) * 10), art: LITTER_ART[Math.floor(Math.random() * LITTER_ART.length)] });
    this.plWashed.set(id, this.time);
    this.sfx('lap', x, y, 900, { vol: 0.6 });
  }

  /** Where a drifting thing is now, and how it lies. */
  private plDriftAt(d: Drift): { x: number; y: number; rot: number; alpha: number; float: boolean } {
    const age = this.time - d.t0;
    if (d.kind === 'blow') {
      // Out of the bin, over the street, down by the drain.
      const q = age / 3;
      const x = BIN[0] + (DRAIN[0] + 30 - BIN[0]) * q;
      const y = BIN[1] - BIN_H + (DRAIN[1] - (BIN[1] - BIN_H)) * q - Math.sin(q * Math.PI) * 60;
      return { x, y, rot: Math.sin(age * 5) * 0.6, alpha: q > 0.85 ? (1 - q) / 0.15 : 1, float: false };
    }
    if (d.kind === 'drop') {
      const q = age / 1.2;
      return { x: DRAIN[0] - 10 - q * 16, y: DRAIN[1] - DRAIN_H * 0.4 + q * q * 40, rot: q * 2, alpha: 1, float: false };
    }
    const q = Math.min(d.stop ?? 1, age / 26);
    const [x, y] = along(CREEK, q);
    const wob = Math.sin(age * 2 + d.t0) * 3;
    return { x: x + wob, y: y + 2, rot: Math.sin(age * 1.3 + d.t0) * 0.4, alpha: q > 0.95 ? (1 - q) / 0.05 : 1, float: true };
  }

  // ---------- drawing ----------

  /** The creek as a stream flowing from the village to the sea, over the row of pools the map makes it of; the boom's rope; the tide line. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const th = this.g.theme;
    const h = this.well();
    const w = PLACES.creek.width;
    const line = CREEK;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(line[0][0], line[0][1]);
      for (let i = 1; i < line.length - 1; i++) {
        const mx = (line[i][0] + line[i + 1][0]) / 2;
        const my = (line[i][1] + line[i + 1][1]) / 2;
        ctx.quadraticCurveTo(line[i][0], line[i][1], mx, my);
      }
      const end = line[line.length - 1];
      ctx.lineTo(end[0], end[1]);
    };
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // The banks, the water, a lighter middle where it runs fastest.
    trace();
    ctx.strokeStyle = mix(th.pondEdge[0], th.pondEdge[1], h);
    ctx.lineWidth = w * 2 + 22;
    ctx.stroke();
    trace();
    ctx.strokeStyle = mix(th.pond[0], th.pond[1], h);
    ctx.lineWidth = w * 2 - 4;
    ctx.stroke();
    trace();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = w * 0.8;
    ctx.stroke();
    // The current: little white strokes running down to the sea.
    trace();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 44]);
    ctx.lineDashOffset = -this.time * 30;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // The boom's rope across the mouth, from float to float.
    const laid = BOOM_SPOTS.filter((_, i) => this.pl.floats[i]);
    if (laid.length > 1) {
      ctx.strokeStyle = '#e8c23a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      laid.forEach(([x, y], k) => (k ? ctx.lineTo(x, y + 4) : ctx.moveTo(x, y + 4)));
      ctx.stroke();
    }
    // The tide line on the south beach: dried seaweed with tiny coloured crumbs in it.
    const [sx, sy] = SCOOP;
    if (inView(sx, sy, 120)) {
      for (let k = 0; k < 26; k++) {
        const x = sx - 110 + k * 8.5 + Math.sin(k * 7.3) * 4;
        const y = sy + Math.sin(k * 0.6) * 6 + Math.cos(k * 3.1) * 3;
        ctx.fillStyle = k % 4 === 0 ? ['#e0453a', '#2f8fe0', '#ffd23f', '#4bb857'][k % 3] : '#6e6a3c';
        ctx.beginPath();
        ctx.ellipse(x, y, k % 4 === 0 ? 2.2 : 4, k % 4 === 0 ? 2.2 : 1.6, k, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const p = this.pl;
    const t = this.time;
    // The plastic on the beach; what just washed up slides in from the sea.
    for (const l of p.beach) {
      const since = this.plWashed.get(l.id);
      const q = since === undefined ? 1 : Math.min(1, (t - since) / 1.6);
      if (q >= 1) this.plWashed.delete(l.id);
      const out = 1 - q;
      const dx = l.x < 1400 ? -60 * out : 60 * out;
      const x = l.x + dx;
      const y = l.y + out * 20;
      add(x, y, () => this.sprite(l.art, x, y, LITTER_H[l.art] ?? 30, { rot: ((l.id * 37) % 9) / 10 - 0.4, alpha: 0.4 + q * 0.6, shadow: false }));
    }
    // The bottle to follow, shining a little.
    const bottle = this.plBottle();
    if (bottle) {
      const [x, y] = bottle;
      add(x, y, () => this.sprite('bottle', x, y, 34, { rot: -0.5 + Math.sin(t * 2) * 0.08, scale: 1 + pulse * 0.06 }));
    }
    // The village's drain at the creek's head, and its bin: open and overflowing, or closed.
    const [dx, dy] = DRAIN;
    add(dx, dy, () => this.sprite(p.grate ? 'regenput-rooster' : 'regenput', dx, dy, DRAIN_H));
    const [bx, by] = BIN;
    add(bx, by, () => {
      const w = this.wob('plastic-bin--1');
      this.sprite(p.lid ? 'vuilbak-dicht' : 'vuilbak-vol', bx, by, BIN_H, { rot: w.rot, lift: w.lift });
    });
    // The grate and the lid, ready in the village (once you know where they go).
    if (p.trail) {
      const [kx, ky] = VILLAGE_KIT;
      if (!p.grate && !this.plHolds(GRATE) && !this.plLying(GRATE) && !this.landing('plastic-grate')) add(kx - 22, ky, () => this.sprite('rooster', kx - 22, ky, KIT_H));
      if (!p.lid && !this.plHolds(LID) && !this.plLying(LID) && !this.landing('plastic-lid')) add(kx + 26, ky + 6, () => this.sprite('deksel', kx + 26, ky + 6, KIT_H * 0.8));
    }
    // The floats: on their pile by the creek, then bobbing in a row across its mouth.
    const pile = Math.max(0, this.plOnPile());
    if (pile && p.trail && !this.plBoomDone()) {
      const [fx, fy] = FLOAT_PILE;
      add(fx, fy, () => {
        const w = this.wob('plastic-pile');
        for (let k = 0; k < pile; k++) this.sprite('drijver', fx + (k % 2) * 22 - 11, fy - Math.floor(k / 2) * 14, FLOAT_H, { rot: w.rot, shadow: k < 2 });
      });
    }
    // Where the floats go: every empty place across the mouth has a dashed ring on the water with a
    // faint float in it, from the moment you know about the boom; brighter while you carry one.
    if (p.trail && !this.plBoomDone()) {
      const holding = this.plHolds(FLOAT);
      const ctx = this.ctx;
      BOOM_SPOTS.forEach(([x, y], i) => {
        if (p.floats[i] || this.landing(`plastic-float-${i}`)) return;
        // Sorted as lying on the water: behind whoever stands there.
        add(x, y - 30, () => {
          const glow = holding ? 0.55 + pulse * 0.4 : 0.4;
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(x, y + 8, 33 + (holding ? pulse * 3 : 0), 13, 0, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${glow * 0.3})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${glow + 0.1})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([7, 6]);
          ctx.lineDashOffset = -t * 10;
          ctx.stroke();
          ctx.restore();
          this.sprite('drijver', x, y + 8, FLOAT_H, { alpha: holding ? 0.35 : 0.2, shadow: false });
        });
      });
    }
    BOOM_SPOTS.forEach(([x, y], i) => {
      if (!p.floats[i] || this.landing(`plastic-float-${i}`)) return;
      add(x, y, () => this.sprite('drijver', x, y + 8 + Math.sin(t * 2 + i) * 1.5, FLOAT_H, { shadow: false, rot: Math.sin(t + i) * 0.05 }));
    });
    // Lani's sieve beside the lab.
    if (this.reachedTask('crumbs') && !p.sieve && !this.plHolds(SIEVE) && !this.plHolds(SAND) && !this.plLying(SIEVE) && !this.plLying(SAND)) {
      const [sx, sy] = SIEVE_HOME;
      add(sx, sy, () => this.sprite('zeef', sx, sy, SIEVE_H));
    }
    // Drifting plastic.
    for (const d of this.plDrifts) {
      const a = this.plDriftAt(d);
      add(a.x, a.y, () => this.sprite(d.art, a.x, a.y + (a.float ? 8 : 0), (LITTER_H[d.art] ?? 30) * (a.float ? 0.8 : 0.9), { rot: a.rot, alpha: a.alpha, shadow: false }));
    }
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.pl, fresh(to > this.jobOf('source'), to > this.jobOf('crumbs')));
    this.plWashed.clear();
    this.plDrifts = [];
    this.plBackAt = -1;
    this.save();
  }

  /** The steps of job `bron`: everything before it done, and you standing where it happens. */
  override debugSteps() {
    const step = (label: string, [x, y]: P, change: Partial<PlasticSave>) => ({
      label,
      go: () => {
        this.debugJob(this.jobOf('source'));
        Object.assign(this.pl, change);
        // The points of the job so far: the beach, the bottle, and each of the three fixes.
        const p = this.pl;
        this.st.jobs[this.jobOf('source')][0] = (p.cleaned ? 1 : 0) + (p.trail ? 1 : 0) + this.sourcesClosed();
        this.p.x = x;
        this.p.y = y;
        this.save();
      },
    });
    const clean = { beach: [], binned: FIRST, cleaned: true, back: true };
    const followed = { ...clean, trail: true };
    const boom = { ...followed, floats: BOOM_SPOTS.map(() => true) };
    const by = ([x, y]: P): P => [x + 30, y + 24];
    return [
      ...super.debugSteps(),
      step('Plastic: strand opruimen', by(LITTER_SPOTS[0]), {}),
      step('Plastic: fles volgen', [BOOM_SPOTS[0][0] + 10, BOOM_SPOTS[0][1] + 44], clean),
      step('Plastic: drijvers leggen', by(FLOAT_PILE), followed),
      step('Plastic: rooster en deksel', by(VILLAGE_KIT), boom),
    ];
  }
}

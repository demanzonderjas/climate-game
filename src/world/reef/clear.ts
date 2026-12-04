import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { ellipse } from '../draw';
import type { Carry, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { grade } from '../../state/age';
import { PlasticLayer } from './plastic';
import { PLACES } from './places';

// Job 5 (`water`): dirty water from the drain, the reed filter, and the clear-or-murky lagoon.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'clear.x', save part 'clear').
// Its places on the map are in ./clear-map.ts, its screens in ./clear-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-clear.ts.
//
// The system (plan: "Clear or murky"): the village's drain pipe pours dirty water into the creek's head. It runs
// down the creek to the sea and into the lagoon: the lagoon is drawn greener, and green algae grow on the coral.
// `clarity()` says how clear the water is (0 murky, 1 clear). Once the pipe runs through the reed filter the water
// clears step by step, a fifth every few seconds, and the green and the algae fade away. Clean water helps the reef
// cope; it does not cool the sea (that is the warm part's thread).
//
// What the child does:
//   1. The filter test in Lani's lab (ClearFilter.tsx): guess which filter makes murky water clearest, pour the jug
//      through gravel, sand, reeds and nothing, and see.
//   2. The reed filter in the field by the creek's head (PLACES.filter), each step a thing in your hands: take the
//      spade and dig the pit (a few spits); put the spade down, carry the bucket of gravel to the pit, then the bucket
//      of sand; lift three young reeds out of the reed bed and plant each in the sand, rooted. Last, carry the pipe
//      to the drain and fit it: the dirty water now runs through the filter before it reaches the creek.
//
// It counts eight things: the test, the pit, the gravel, the sand, three reeds and the pipe.

/** The texts of this layer: `ReefText['clear']`, in src/i18n/reef/<nl|en>-clear.ts. */
export type ClearText = {
  labels: { test: string; spade: string; dig: string; gravel: string; sand: string; pour: string; reed: string; plant: string; pipe: string; fit: string };
  hints: {
    spade: string;
    needSpade: string;
    digMore: string;
    dug: string;
    gravelFirst: string;
    gravelIn: string;
    sandFirst: string;
    sandIn: string;
    reedFirst: string;
    planted: string;
    allPlanted: string;
    pipeFirst: string;
    pipeOn: string;
    clearing: string;
    clearNow: string;
    toField: string;
    testFirst: string;
    putDown: string;
  };
  /** The filter test (ClearFilter.tsx). `{what}`: the name of a filter. */
  test: {
    title: string;
    back: string;
    guess: string;
    guessed: string;
    pour: string;
    pouring: string;
    pick: string;
    order: string;
    orderNext: string;
    right: string;
    wrong: string;
    guessRight: string;
    guessWrong: string;
    why: string;
    build: string;
    names: { gravel: string; sand: string; reed: string; none: string };
  };
};

/** What is saved. `test`: the filter test done. `spits`: how far the pit is dug. `gravel`, `sand`: in the pit. `reeds`: which are planted. `piped`: the pipe runs through the filter. `clear`: how clear the water is now (0-1). */
type ClearSave = { test: boolean; spits: number; gravel: boolean; sand: boolean; reeds: boolean[]; piped: boolean; clear: number };

/** The things of this job you hold: the spade (a tool), the two buckets, a reed, the pipe. */
const TAG = {
  spade: 'water:-1:spade',
  gravel: 'water:-1:gravel',
  sand: 'water:-1:sand',
  reed: 'water:-1:reed',
  pipe: 'water:-1:pipe',
} as const;
type Held = keyof typeof TAG;

/** Where things are, around the field of the filter (PLACES.filter). */
const BED = PLACES.filter;
const DRAIN = PLACES.drain;
/** The drain's mouth at the creek's head (the plastic part draws the drain itself), where the dirty water comes out. */
const MOUTH: P = [DRAIN[0], DRAIN[1]];
/** The pipe from the drain to the filter's east end, once it is fitted. */
const PIPE_FROM: P = [DRAIN[0] - 6, DRAIN[1] - 14];
const PIPE_TO: P = [BED[0] + 42, BED[1] - 30];
const SPADE: P = [800, 1628];
const GRAVEL: P = [846, 1642];
const SAND: P = [890, 1632];
const REEDS_FROM: P = [585, 1600];
const PIPE: P = [770, 1668];
/** Where the clean water runs out of the filter into the creek. */
const OUTFLOW: P = [722, 1404];
/** Where the reeds go in the filter, from its middle. */
const REED_SPOTS: P[] = [[-26, -16], [4, -32], [30, -20]];
/** How many spits of earth the pit takes. */
const SPITS = 4;
const BED_H = 96;
const REED_H = 58;
const BUCKET_H = 44;
const SPADE_H = 74;
const PIPE_H = 18;
/** The water clears a fifth every so many seconds once the filter runs. */
const STEP_S = 7;

export class ClearLayer extends PlasticLayer {
  private clearSv: ClearSave;
  private clearFresh = (done = false): ClearSave => ({
    test: done,
    spits: done ? SPITS : 0,
    gravel: done,
    sand: done,
    reeds: REED_SPOTS.map(() => done),
    piped: done,
    clear: done ? 1 : 0,
  });
  /** How clear the water looks right now: follows `clear` softly. */
  private clearShown = 0;
  private clearNext = 0;
  private clearSaid = false;

  constructor(...args: ConstructorParameters<typeof PlasticLayer>) {
    super(...args);
    this.clearSv = this.part('clear', this.clearFresh());
    this.clearShown = this.clearSv.clear;
    this.load(['filterput', 'filterput-grind', 'filterput-zand', 'riet', 'rietbed', 'graafschep', 'emmer-grind', 'emmer-zand', 'pijpstuk', 'algen']);
  }

  // ---------- for the other parts ----------

  override clarity(): number {
    return this.clearSv?.clear ?? 0;
  }

  // ---------- helpers ----------

  private clearHolds(what: Held): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === TAG[what];
  }

  protected override isTool(item: Carry): boolean {
    return (item.kind === 'thing' && item.tag === TAG.spade) || super.isTool(item);
  }

  /** A thing of this job lies on the ground somewhere (put down by the player). */
  private clearLying(what: Held): boolean {
    return this.droppedHere().some((d) => d.carry.kind === 'thing' && d.carry.tag === TAG[what]);
  }

  /** Have it in your hands, or lying about: then the heap does not give you another. */
  private clearHas(what: Held): boolean {
    return this.clearHolds(what) || this.clearLying(what);
  }

  private clearDug(): boolean {
    return this.clearSv.spits >= SPITS;
  }

  private clearPlanted(): number {
    return this.clearSv.reeds.filter(Boolean).length;
  }

  private reedAt(i: number): P {
    const [dx, dy] = REED_SPOTS[i];
    return [BED[0] + dx, BED[1] + dy];
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (!this.reachedTask('water') || this.task() !== 'water') return;
    const L = this.rt.clear.labels;
    const c = this.clearSv;
    const rd = this.rd;
    if (!c.test) {
      this.offerIsle(offer, rd.lab[0], rd.lab[1], 110, 'clear.test', L.test, 'riflab', 150, { wide: this.artWide('riflab', 150) });
      return;
    }
    const zone = { x: BED[0], y: BED[1] - 28, rx: 64, ry: 38 };
    // The spade, while there is digging to do.
    if (!this.clearDug() && !this.clearHas('spade')) this.offerIsle(offer, SPADE[0], SPADE[1], 70, 'clear.spade', L.spade, 'graafschep', SPADE_H);
    if (!this.clearDug()) {
      this.offerIsle(offer, BED[0], BED[1], 90, 'clear.dig', L.dig, 'filterput', BED_H, { zone });
      return;
    }
    // Gravel first, then sand: each from its bucket into the pit (not while a bucket is on its way there).
    if (this.landing('clear-bed') || this.landing('clear-pipe')) return;
    if (!c.gravel) {
      if (!this.clearHas('gravel')) this.offerIsle(offer, GRAVEL[0], GRAVEL[1], 70, 'clear.gravel', L.gravel, 'emmer-grind', BUCKET_H);
      if (this.clearHolds('gravel')) this.offerIsle(offer, BED[0], BED[1], 90, 'clear.pour', L.pour, 'filterput', BED_H, { zone });
      return;
    }
    if (!c.sand) {
      if (!this.clearHas('sand')) this.offerIsle(offer, SAND[0], SAND[1], 70, 'clear.sand', L.sand, 'emmer-zand', BUCKET_H);
      if (this.clearHolds('sand')) this.offerIsle(offer, BED[0], BED[1], 90, 'clear.pour', L.pour, 'filterput-grind', BED_H, { zone });
      return;
    }
    // The reeds: one at a time from the reed bed, each into its own spot in the sand.
    if (this.clearPlanted() < REED_SPOTS.length) {
      if (!this.clearHas('reed')) this.offerIsle(offer, REEDS_FROM[0], REEDS_FROM[1], 80, 'clear.reed', L.reed, 'rietbed', 60);
      if (this.clearHolds('reed')) {
        c.reeds.forEach((done, i) => {
          if (done || this.landing(`clear-reed-${i}`)) return;
          const [x, y] = this.reedAt(i);
          this.offerIsle(offer, x, y, 60, 'clear.plant', L.plant, 'riet', 30, { i });
        });
      }
      return;
    }
    // Last, the pipe: from where it lies to the drain's mouth.
    if (!c.piped) {
      if (!this.clearHas('pipe')) this.offerIsle(offer, PIPE[0], PIPE[1], 70, 'clear.pipe', L.pipe, 'pijpstuk', PIPE_H, { wide: this.artWide('pijpstuk', PIPE_H) });
      if (this.clearHolds('pipe')) this.offerIsle(offer, MOUTH[0], MOUTH[1], 90, 'clear.fit', L.fit, 'regenput', 66);
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('clear.')) return super.isleAct(a);
    const c = this.clearSv;
    const H = this.rt.clear.hints;
    const take = (what: Held, art: string, [x, y]: P, h: number, say?: string) => {
      this.face(x, y);
      if (this.s.carry) return this.hint(this.handsFull());
      this.pickUp({ kind: 'thing', art, tag: TAG[what] }, x, y - h * 0.5);
      if (say) this.note(say);
    };
    switch (act.op) {
      case 'clear.test':
        this.face(this.rd.lab[0], this.rd.lab[1]);
        return this.openScreen('clear-test');
      case 'clear.spade':
        return take('spade', 'graafschep', SPADE, SPADE_H, H.spade);
      case 'clear.dig': {
        const [x, y] = BED;
        this.face(x, y);
        if (!this.clearHolds('spade')) return this.hint(H.needSpade);
        if (this.anim) return;
        this.act('dig', 0.55, { kind: 'tool', art: 'graafschep' }, () => {
          c.spits += 1;
          this.burst(x + (Math.random() - 0.5) * 60, y - 8, 9, '#8a6a48');
          play('thud', { vol: 0.6 });
          if (!this.clearDug()) {
            if (c.spits === 1) this.note(H.digMore);
            return this.save();
          }
          this.poked.set('clear-bed', { t0: this.time, how: 'bounce' });
          this.note(H.dug);
          if (!this.score('water', x, y - BED_H)) this.save();
        });
        return;
      }
      case 'clear.gravel':
        return take('gravel', 'emmer-grind', GRAVEL, BUCKET_H);
      case 'clear.sand':
        if (!c.gravel) return this.hint(H.gravelFirst);
        return take('sand', 'emmer-zand', SAND, BUCKET_H);
      case 'clear.pour': {
        const [x, y] = BED;
        this.face(x, y);
        const gravel = !c.gravel;
        if (!this.clearHolds(gravel ? 'gravel' : 'sand')) return this.hint(gravel ? H.gravelFirst : H.sandFirst);
        // The bucket goes over the pit and is emptied into it.
        this.putDown('clear-bed', x, y - 14, () => {
          if (gravel) c.gravel = true;
          else c.sand = true;
          play(gravel ? 'crunch' : 'rustle');
          play(gravel ? 'clatter' : 'pour', { at: 0.1, vol: 0.6, dur: 0.6 });
          this.burst(x, y - 10, 14, gravel ? '#9a9a96' : '#f1d98c');
          this.poked.set('clear-bed', { t0: this.time, how: 'bounce' });
          this.note(gravel ? H.gravelIn : H.sandIn);
          if (!this.score('water', x, y - BED_H)) this.save();
        });
        return;
      }
      case 'clear.reed':
        if (!c.sand) return this.hint(H.reedFirst);
        this.poked.set('clear-reeds', { t0: this.time, how: 'shake' });
        return take('reed', 'riet', REEDS_FROM, 60);
      case 'clear.plant': {
        const i = act.i ?? -1;
        if (i < 0 || c.reeds[i] || !this.clearHolds('reed')) return;
        const [x, y] = this.reedAt(i);
        this.face(x, y);
        this.putDown(`clear-reed-${i}`, x, y - 10, () => {
          c.reeds[i] = true;
          this.appeared.set(`clear-reed-${i}`, this.time);
          play('dig', { vol: 0.6 });
          play('rustle', { at: 0.15 });
          play('grow', { at: 0.3, vol: 0.6 });
          this.burst(x, y - 20, 10, '#7ccf5a');
          const left = REED_SPOTS.length - this.clearPlanted();
          this.note(left ? fmt(H.planted, { n: left }) : H.allPlanted);
          if (!this.score('water', x, y - REED_H)) this.save();
        });
        return;
      }
      case 'clear.pipe':
        return take('pipe', 'pijpstuk', PIPE, PIPE_H, H.pipeOn);
      case 'clear.fit': {
        const [x, y] = MOUTH;
        this.face(x, y);
        if (!this.clearHolds('pipe')) return this.hint(H.pipeFirst);
        this.putDown('clear-pipe', x, y - 10, () => {
          c.piped = true;
          this.clearNext = this.time + STEP_S;
          play('clunk');
          play('clank', { at: 0.2 });
          play('gurgle', { at: 0.5 });
          this.burst(x, y - 10, 12, '#ffffff');
          this.note(H.clearing);
          if (!this.score('water', x, y - 60)) this.save();
        });
        return;
      }
    }
  }

  // ---------- the screen ----------

  /** What the filter test needs: how old the player is (the oldest put all four jars in order). */
  clearTestSpec(): { grade: number } {
    return { grade: grade() };
  }

  /** The filter test closed: `ok` when it was done to the end. */
  clearTestDone(ok: boolean) {
    this.screen = '';
    const c = this.clearSv;
    if (!ok || c.test) return;
    c.test = true;
    // Where to go now is the tip above the spade (see `tip`).
    const [x, y] = this.rd.lab;
    if (!this.score('water', x, y - 150)) this.save();
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const c = this.clearSv;
    // With the filter in, the water clears a step at a time.
    if (c.piped && c.clear < 1 && this.time > this.clearNext) {
      if (this.clearNext > 0) {
        c.clear = Math.min(1, Math.round((c.clear + 0.2) * 10) / 10);
        play('sparkle', { vol: 0.4 });
        if (c.clear >= 1 && !this.clearSaid) {
          this.clearSaid = true;
          this.note(this.rt.clear.hints.clearNow);
        }
        this.save();
      }
      this.clearNext = this.time + STEP_S;
    }
    this.clearShown += (c.clear - this.clearShown) * Math.min(1, dt * 0.8);
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<PlasticLayer['job']> {
    const base = super.job();
    if (this.task() !== 'water' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const c = this.clearSv;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    const filled = (c.gravel ? 1 : 0) + (c.sand ? 1 : 0);
    const n = this.clearPlanted();
    return {
      ...base,
      steps: [
        step(0, c.test),
        step(1, this.clearDug()),
        step(2, filled >= 2, { n: filled, of: 2 }),
        step(3, n >= REED_SPOTS.length, { n, of: REED_SPOTS.length }),
        step(4, c.piped),
      ],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'water' || this.s.carry?.kind === 'seed') return super.target();
    const c = this.clearSv;
    const bed = { x: BED[0], y: BED[1], h: BED_H };
    if (!c.test) return { x: this.rd.lab[0], y: this.rd.lab[1], h: 150 };
    // Holding something of another step: put it down first (the arrow points at your feet's spot: no arrow).
    if (!this.clearDug()) return this.clearHolds('spade') ? bed : this.clearLyingAt('spade') ?? { x: SPADE[0], y: SPADE[1], h: SPADE_H };
    if (this.clearHolds('spade')) return null;
    if (!c.gravel) return this.clearHolds('gravel') ? bed : this.clearLyingAt('gravel') ?? { x: GRAVEL[0], y: GRAVEL[1], h: BUCKET_H };
    if (!c.sand) return this.clearHolds('sand') ? bed : this.clearLyingAt('sand') ?? { x: SAND[0], y: SAND[1], h: BUCKET_H };
    if (this.clearPlanted() < REED_SPOTS.length) {
      if (this.clearHolds('reed')) {
        const i = c.reeds.findIndex((d) => !d);
        const [x, y] = this.reedAt(i);
        return { x, y, h: 30 };
      }
      return this.clearLyingAt('reed') ?? { x: REEDS_FROM[0], y: REEDS_FROM[1], h: 60 };
    }
    if (!c.piped) return this.clearHolds('pipe') ? { x: MOUTH[0], y: MOUTH[1], h: 66 } : this.clearLyingAt('pipe') ?? { x: PIPE[0], y: PIPE[1], h: PIPE_H };
    return null;
  }

  private clearLyingAt(what: Held): { x: number; y: number; h: number } | null {
    const d = this.droppedHere().find((n) => n.carry.kind === 'thing' && n.carry.tag === TAG[what]);
    return d ? { x: d.x, y: d.y, h: 40 } : null;
  }

  /** What to do next, above the goal: the way from the lab to the field, and putting the spade down. */
  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    if (t || this.task() !== 'water' || this.canoeing) return t;
    const c = this.clearSv;
    const H = this.rt.clear.hints;
    if (c.test && c.spits === 0 && !this.clearHolds('spade')) return { key: 'clear.field', pages: [H.toField], keep: true };
    if (this.clearDug() && this.clearHolds('spade')) return { key: 'clear.spade', pages: [H.putDown], keep: true };
    return null;
  }

  // ---------- drawing ----------

  /** The creek and the lagoon, murky green while dirty water comes in; the filter pit lies flat in the field. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const murk = 1 - this.clearShown;
    const t = this.time;
    if (murk > 0.01) {
      // The lagoon: green, and green algae on the coral heads.
      const l = this.rd.lagoon;
      ctx.save();
      ellipse(ctx, l.x, l.y, l.rx - 3, l.ry - 3);
      ctx.clip();
      ctx.globalAlpha = murk * 0.85;
      for (const [k, h] of this.rd.coral.entries()) {
        if (!inView(h.x, h.y)) continue;
        this.sprite('algen', h.x + (k % 2 ? 6 : -5), h.y - h.h * 0.12, h.h * 0.62, { shadow: false, rot: Math.sin(t * 0.8 + k) * 0.05 });
      }
      ctx.globalAlpha = murk * 0.3;
      ctx.fillStyle = '#6f8f2e';
      ctx.fillRect(l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2);
      ctx.restore();
      // The creek: brown-green water from the drain all the way down to the sea, and a green plume at its mouth.
      const { line, width } = PLACES.creek;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(line[0][0], line[0][1]);
      for (let i = 1; i < line.length - 1; i++) ctx.quadraticCurveTo(line[i][0], line[i][1], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2);
      ctx.lineTo(line[line.length - 1][0], line[line.length - 1][1]);
      ctx.globalAlpha = murk * 0.5;
      ctx.strokeStyle = '#6f8a3a';
      ctx.lineWidth = width * 2 - 8;
      ctx.stroke();
      const [mx, my] = line[line.length - 1];
      const g = ctx.createRadialGradient(mx - 40, my, 10, mx - 40, my, 230);
      g.addColorStop(0, 'rgba(111,143,46,0.85)');
      g.addColorStop(1, 'rgba(111,143,46,0)');
      ctx.fillStyle = g;
      ctx.globalAlpha = murk * 0.7;
      ellipse(ctx, mx - 40, my, 230, 150);
      ctx.fill();
      ctx.restore();
      // Where the drain pours in, while nothing stops it: a brown cloud in the water, swirling.
      if (!this.clearSv.piped) {
        const [hx, hy] = line[0];
        ctx.save();
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#6b5428';
        for (let k = 0; k < 5; k++) {
          const a = t * 0.9 + k * 1.3;
          ellipse(ctx, hx - 14 + Math.cos(a) * 12 - k * 6, hy - 4 + Math.sin(a) * 6 - k * 5, 16 - k * 1.5, 9 - k);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    // The filter pit, as far as it is dug and filled.
    if (this.reachedTask('water') && inView(BED[0], BED[1])) {
      const c = this.clearSv;
      const art = c.sand ? 'filterput-zand' : c.gravel ? 'filterput-grind' : 'filterput';
      if (c.spits > 0) {
        const w = this.wob('clear-bed');
        const grow = Math.min(1, 0.45 + (0.55 * c.spits) / SPITS);
        this.sprite(art, BED[0], BED[1] + 18, BED_H * grow, { shadow: false, scale: w.scale });
      } else if (c.test && this.task() === 'water') {
        // Where it goes: a ring on the grass.
        ctx.strokeStyle = `rgba(255,255,255,${0.45 + pulse * 0.4})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ellipse(ctx, BED[0], BED[1] - 28, 62, 36);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Once the filter runs: the pipe from the drain into it, and clean water seeping out of it into the creek.
      if (c.piped && !this.landing('clear-pipe')) {
        this.drawPipe(PIPE_FROM[0], PIPE_FROM[1], PIPE_TO[0], PIPE_TO[1]);
        this.drawPipe(BED[0] - 4, BED[1] - 56, OUTFLOW[0], OUTFLOW[1] + 14);
        // Clean water running out into the creek: rings on the water.
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 2; k++) {
          const q = (t * 0.7 + k / 2) % 1;
          ctx.globalAlpha = 1 - q;
          ellipse(ctx, OUTFLOW[0], OUTFLOW[1] + 4, 8 + q * 22, 3 + q * 8);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const c = this.clearSv;
    const t = this.time;
    if (!this.reachedTask('water')) return;
    const on = this.task() === 'water';
    // The reed bed the young reeds come from: it stays.
    add(REEDS_FROM[0], REEDS_FROM[1], () => {
      const w = this.wob('clear-reeds');
      this.sprite('rietbed', REEDS_FROM[0], REEDS_FROM[1], 60, { rot: w.rot, scale: w.scale });
    });
    // The reeds planted in the filter, swaying.
    c.reeds.forEach((done, i) => {
      if (!done || this.landing(`clear-reed-${i}`)) return;
      const [x, y] = this.reedAt(i);
      add(x, y, () => this.sprite('riet', x, y, REED_H, { rot: Math.sin(t * 1.3 + i) * 0.04, scale: this.pop(this.appeared.get(`clear-reed-${i}`) ?? -9, 0.5) }));
    });
    if (!on) return;
    // What the job needs, waiting by the field until it is used (or on its way to where it goes).
    const flying = this.landing('clear-bed');
    const going = flying ? (c.gravel ? 'sand' : 'gravel') : this.landing('clear-pipe') ? 'pipe' : null;
    const lies = (what: Held) => this.clearHas(what) || what === going;
    if (!this.clearDug() && !lies('spade')) add(SPADE[0], SPADE[1], () => this.sprite('graafschep', SPADE[0], SPADE[1], SPADE_H));
    if (!c.gravel && !lies('gravel')) add(GRAVEL[0], GRAVEL[1], () => this.sprite('emmer-grind', GRAVEL[0], GRAVEL[1], BUCKET_H));
    if (!c.sand && !lies('sand')) add(SAND[0], SAND[1], () => this.sprite('emmer-zand', SAND[0], SAND[1], BUCKET_H));
    if (!c.piped && !lies('pipe')) add(PIPE[0], PIPE[1], () => this.sprite('pijpstuk', PIPE[0], PIPE[1], PIPE_H));
  }

  /** The grey pipe from (ax, ay) to (bx, by): the picture of one piece, turned along the way. */
  private drawPipe(ax: number, ay: number, bx: number, by: number) {
    const ctx = this.ctx;
    const len = Math.hypot(bx - ax, by - ay);
    const img = this.imgs.get('pijpstuk');
    const ratio = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 2.7;
    ctx.save();
    ctx.translate((ax + bx) / 2, (ay + by) / 2);
    ctx.rotate(Math.atan2(by - ay, bx - ax));
    // The picture is wider than tall: stretch it to the length, keep it as thick as it was.
    ctx.scale(len / (PIPE_H * ratio), 1);
    this.sprite('pijpstuk', 0, PIPE_H / 2, PIPE_H, { shadow: false });
    ctx.restore();
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    const done = to > this.jobOf('water');
    this.resetPart(this.clearSv, this.clearFresh(done));
    this.clearShown = this.clearSv.clear;
    this.clearNext = 0;
    this.clearSaid = false;
    this.save();
  }
}

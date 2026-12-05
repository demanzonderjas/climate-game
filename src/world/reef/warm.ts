import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import { ellipse } from '../draw';
import type { Held, Inter, Offer } from '../engine';
import type { P } from '../geo';
import type { DiveResult, DiveSpec } from './base';
import { ClearLayer } from './clear';
import { PLACES } from './places';

// Jobs 6 and 7 (`warm`, `kweek`): the warm sea, coral that turns white, the sour sea, and the coral nursery.
// See docs/koraalzee-plan.md for what the child does, and src/world/reef/nets.ts for how a layer is made.
//
// A layer of the Koraalzee's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its part (members, ops 'warm.x', save part 'warm').
// Its places on the map are in ./warm-map.ts, its screens in ./warm-screens.tsx, its texts in
// src/i18n/reef/<nl|en>-warm.ts.
//
// The system (plan: "Warm water and coral", "How the island stays honest"):
//   - The sea at the buoys has a warmth (`seaWarmth()`): a base, plus a warm spell. The base follows how healthy the
//     other islands are (Kanjereiland, Stad, Boer, IJs, Water): healthy islands, a cooler sea. It always stays under
//     the coral's line (LINE), whatever the other islands do: the floor that keeps the island finishable. Nobody
//     cools the sea by hand here; the child did it on the other islands.
//   - In `heat` weather a warm spell builds up (a degree every few seconds) and ebbs away again after it.
//   - Every coral head (KORAAL_REEF.coral) has a stress: it rises while the water is above the line, each head at
//     its own pace, and falls again once it cools. Coloured, pale, white; white coral in murky water is overgrown
//     by algae. How far it recovers depends on how clear the water is (`clarity()`, the clear part).
//
// Job 6 (warm): read the thermometer at the five buoys of the trail (Buoy), put the numbers on Lani's chart and
// count those above the coral's line (Chart), then in the lab: the coral up close with the warmth dial
// (CoralClose), the sour-sea test (SourSea) and the snail's shell, built in clean and in sour water (ShellBuild).
// Nine things: five readings, the chart, the close-up, the test and the shell.
//
// Job 7 (kweek): dive at two buoys for coral broken off by storms (a dive mode: `pieces`), hang the six pieces on
// the nursery tables, and in the same visit watch the weeks go by: brush the algae off them twice while they grow,
// and after the warm spell that comes pick the ones that kept their colour (all in Nursery). Carry them in the
// crate to the bare patch of the reef and fit each into the gap of its shape (CoralFit). Eleven things: six pieces, the
// tables, two brushings, the pick and the reef.

/** The texts of this layer: `ReefText['warm']`, in src/i18n/reef/<nl|en>-warm.ts. */
/** The experiments in Lani's lab, in the order they are done. */
export const WARM_LAB = ['chart', 'close', 'sour', 'shell'] as const;
export type WarmLabKey = (typeof WARM_LAB)[number];

export type WarmText = {
  labels: { read: string; chart: string; close: string; sour: string; shell: string; tables: string; tend: string; crate: string; fit: string };
  hints: {
    started: string;
    readLeft: string;
    readDone: string;
    labNext: string;
    chartDone: string;
    closeDone: string;
    sourDone: string;
    warmDone: string;
    piecesStart: string;
    piecesLeft: string;
    piecesDone: string;
    /** The tables, with something in your hands: the crate comes to them at the end. */
    tend: string;
    handsFree: string;
    toReef: string;
    fitDone: string;
    noPieces: string;
  };
  /** The dive for broken coral: what to do, and when every piece here is in the bag. */
  dive: { pieces: string; piecesDone: string };
  /** Inside Lani's lab (WarmLab.tsx): every experiment at its own place in the room. `{name}`: an experiment. */
  lab: { title: string; enter: string; pick: string; later: string; allDone: string; done: string; back: string };
  /** The thermometer at a buoy (Buoy.tsx). `{n}`: the number read. */
  buoy: { title: string; back: string; how: string; wrong: string; above: string; below: string; on: string; line: string; done: string; deg: string };
  /** Lani's chart (Chart.tsx). */
  chart: { title: string; back: string; how: string; set: string; ask: string; wrong: string; right: string; cooler: string; warmer: string; done: string; buoy: string; line: string };
  /** The coral up close (CoralClose.tsx). */
  close: { title: string; back: string; how: string; warm: string; white: string; hungry: string; back2: string; lost: string; again: string; done: string; line: string };
  /** The sour-sea test (SourSea.tsx). */
  sour: {
    title: string;
    back: string;
    drop: string;
    ask: string;
    stays: string;
    turns: string;
    pump: string;
    pumpMore: string;
    seen: string;
    guessRight: string;
    guessWrong: string;
    why: string;
    done: string;
    air: string;
    co2: string;
  };
  /** The snail's shell (ShellBuild.tsx). `{n}`, `{of}`: blocks; `{s}`: seconds. */
  shell: { title: string; back: string; clean: string; sour: string; how: string; built: string; time: string; fizz: string; next: string; result: string; why: string; done: string; go: string; block: string; left: string; empty: string };
  /** The nursery tables (Nursery.tsx). */
  nursery: {
    title: string;
    back: string;
    hang: string;
    hung: string;
    /** The weeks going by, the coral growing and the algae coming. */
    grow: string;
    /** The week counter: `{n}`. */
    week: string;
    brush: string;
    brushed: string;
    brushedLast: string;
    /** The warm spell. */
    heat: string;
    pick: string;
    wrongPick: string;
    picked: string;
    done: string;
    bag: string;
  };
  /** Fitting the coral into the reef (CoralFit.tsx). */
  fit: { title: string; back: string; how: string; turn: string; wrong: string; right: string; done: string };
};

/** The coral's line: above this many degrees, for weeks, coral turns white. */
export const LINE = 30;
/** The sea's warmth at the buoys with every other island healthy, and how much warmer with every other island ill. */
const COOL = 28.4;
const ILL = 1.2;
/** How much a full warm spell adds, and how much more when the other islands are ill. */
const SPELL = 2.2;
const SPELL_ILL = 1;
/** Each buoy reads a little warmer or cooler than the sea as a whole: shallow water warms more. */
const BUOY_OFF = [-1, 0.5, -0.5, 1, 1.5];

/** The coral pieces of the nursery, in their places on the tables; `tough`: it keeps its colour in a warm spell. */
export const PIECES: { art: string; tough: boolean }[] = [
  { art: 'rif-tak', tough: true },
  { art: 'rif-brein', tough: false },
  { art: 'rif-waaier', tough: true },
  { art: 'rif-tak', tough: false },
  { art: 'rif-tafel', tough: true },
  { art: 'rif-brein', tough: true },
];
/** The buoys where broken coral lies on the sand: three pieces each (the first three pieces, then the last). */
const PIECE_BUOYS = [0, 2];
/** The bare patch of the reef where the coral goes. */
const FIT_AT: P = [1235, 655];
const CRATE = 'nursery:-1:crate';
/** The crate the picked coral goes in (the farm's wooden crate), and where in it each piece lies. */
const CRATE_ART = 'kist';
const IN_CRATE = [-0.24, 0.24, -0.08, 0.08];
const THERM_H = 46;
const TABLE_H = 50;

/** What is saved. Readings are degrees (0: not read yet). */
type WarmSave = {
  /** The warm spell now (degrees on top of the base), and each coral head's stress (0 coloured, 1 white). */
  spell: number;
  stress: number[];
  read: number[];
  chart: boolean;
  close: boolean;
  sour: boolean;
  shell: boolean;
  /** The nursery: pieces found, hung, how far grown (0-1), algae on them (0-1), brushings, the warm spell over them, picked, on the reef. */
  found: boolean[];
  hung: boolean;
  /** Which piece (index into PIECES) hangs at each place of the tables, as the child hung them. */
  order: number[];
  grow: number;
  algae: number;
  brushed: number;
  spelled: boolean;
  picked: boolean;
  planted: boolean;
};

export type BuoySpec = { buoy: number; value: number; step: number; line: number; young: boolean };
export type ChartSpec = { values: number[]; step: number; line: number; cooler: boolean };
/** The nursery visit: where it starts (hanging, looking after them as they grow, or picking after the warm spell). */
export type NurserySpec = { start: 'hang' | 'tend' | 'pick'; pieces: { art: string; tough: boolean }[]; grow: number; brushed: number };
/** How far a nursery visit got: brushings, whether the warm spell came, whether the coloured ones are in the crate. */
export type NurseryResult = { brushed: number; spelled: boolean; picked: boolean };
export type FitSpec = { pieces: string[]; turn: boolean };
export type CoralState = 'colour' | 'pale' | 'white' | 'overgrown';

export class WarmLayer extends ClearLayer {
  private wm: WarmSave;
  private warmFresh = (warm = false, nursery = false): WarmSave => ({
    spell: this.wm?.spell ?? 0,
    stress: this.wm?.stress ?? this.rd.coral.map(() => 0),
    read: this.rd.buoys.slice(0, 5).map((_, i) => (warm ? this.readingAt(i) : 0)),
    chart: warm,
    close: warm,
    sour: warm,
    shell: warm,
    found: PIECES.map(() => nursery),
    hung: nursery,
    order: PIECES.map((_, i) => i),
    grow: nursery ? 1 : 0,
    algae: 0,
    brushed: nursery ? 2 : 0,
    spelled: nursery,
    picked: nursery,
    planted: nursery,
  });
  /** The buoy whose thermometer is open. */
  private readAt = -1;
  /** How healthy the other islands are (0-1), asked now and then. */
  private others = 1;
  private othersAt = -1;
  private saveAt = 0;

  constructor(...args: ConstructorParameters<typeof ClearLayer>) {
    super(...args);
    this.wm = this.part('warm', this.warmFresh());
    if (this.wm.stress.length !== this.rd.coral.length) this.wm.stress = this.rd.coral.map(() => 0);
    this.load(['koraal-bleek', 'koraal-alg', 'thermometer', 'kweektafel', 'kist', 'algenpluk', 'koraalstekje', ...new Set(PIECES.flatMap((p) => [p.art, `${p.art}-wit`]))]);
  }

  // ---------- the warm sea ----------

  /** How healthy the other islands are, 0 to 1. */
  private othersWell(): number {
    if (this.time > this.othersAt) {
      const all = this.islesNow().filter((_, i) => i !== this.isleIndex);
      this.others = all.length ? all.reduce((s, h) => s + h.health, 0) / all.length / 100 : 1;
      this.othersAt = this.time + 5;
    }
    return Math.max(0, Math.min(1, this.others));
  }

  /** The sea without a warm spell: under the line however ill the other islands are (the floor). */
  private warmBase(): number {
    return COOL + (1 - this.othersWell()) * ILL;
  }

  private spellMax(): number {
    return SPELL + (1 - this.othersWell()) * SPELL_ILL;
  }

  override seaWarmth(): number {
    return Math.round((this.warmBase() + this.wm.spell) * 10) / 10;
  }

  /** How a coral head looks now (index into KORAAL_REEF.coral). */
  coralState(i: number): CoralState {
    const s = this.wm.stress[i] ?? 0;
    if (s >= 0.67) return this.clarity() < 0.35 ? 'overgrown' : 'white';
    return s >= 0.34 ? 'pale' : 'colour';
  }

  /** What the thermometer at buoy `i` says: whole degrees for the youngest, halves for the others. */
  private readingAt(i: number): number {
    const step = this.warmStep();
    const v = this.warmBase() + this.spellMax() + (BUOY_OFF[i] ?? 0);
    // The thermometer's scale ends at 34.
    return Math.min(34, Math.round(v / step) * step);
  }

  private warmStep(): number {
    return grade() <= 1 ? 1 : 0.5;
  }

  /** A warm spell is needed now: one is on its way, or here. `full`: it has lasted for weeks already. */
  private warmSpell(full: boolean) {
    if (this.wx !== 'heat') this.setWeather('heat', true, true);
    if (full) this.wm.spell = Math.max(this.wm.spell, this.spellMax());
  }

  // ---------- held things ----------

  private warmHolds(tag: string): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === tag;
  }

  /** The tool lies somewhere on this island (put down). */
  private warmDropped(tag: string): boolean {
    return !!this.s.dropped?.some((d) => d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag === tag);
  }

  protected override afloat(op: string): boolean {
    return op === 'warm.read' || op === 'warm.tables' || op === 'warm.fit' || super.afloat(op);
  }

  // ---------- what you can do ----------

  /** What the lab is for next in job 6: the chart, the close-up, the sour test, the shell. */
  private warmLabNext(): WarmLabKey | null {
    const w = this.wm;
    if (w.read.some((r) => !r)) return null;
    return !w.chart ? 'chart' : !w.close ? 'close' : !w.sour ? 'sour' : !w.shell ? 'shell' : null;
  }

  /** What the nursery tables are for now. */
  private warmTablesFor(): 'hang' | 'tend' | 'crate' | null {
    const w = this.wm;
    if (!w.found.every(Boolean)) return null;
    if (!w.hung) return 'hang';
    if (!w.picked) return 'tend';
    if (w.picked && !w.planted && !this.warmHolds(CRATE) && !this.warmDropped(CRATE)) return 'crate';
    return null;
  }

  protected override offers(offer: Offer) {
    super.offers(offer);
    const L = this.rt.warm.labels;
    const w = this.wm;
    const rd = this.rd;
    const wet = this.canoeing || this.swimming();
    if (this.task() === 'warm') {
      // The thermometers hang beside the buoys of the trail, read from the water.
      if (wet) {
        w.read.forEach((r, i) => {
          if (r) return;
          const [x, y] = rd.buoys[i];
          this.offerIsle(offer, x + 34, y + 4, 230, 'warm.read', L.read, 'thermometer', THERM_H, { i });
        });
      }
      const next = this.warmLabNext();
      if (next) this.offerIsle(offer, rd.lab[0], rd.lab[1], 110, 'warm.lab', this.rt.warm.lab.enter, 'riflab', 150);
    }
    if (this.task() === 'nursery') {
      const [nx, ny] = [PLACES.nursery.x, PLACES.nursery.y];
      const what = this.warmTablesFor();
      if (what) {
        const label = what === 'hang' ? L.tables : what === 'tend' ? L.tend : L.crate;
        this.offerIsle(offer, nx, ny, 170, 'warm.tables', label, 'kweektafel', TABLE_H, { wide: 110 });
      }
      if (this.warmHolds(CRATE) && wet) this.offerIsle(offer, FIT_AT[0], FIT_AT[1], 140, 'warm.fit', L.fit, 'koraal-wit', 50);
    }
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    const w = this.wm;
    const H = this.rt.warm.hints;
    switch (act.op) {
      case 'warm.read': {
        const i = act.i ?? -1;
        const at = this.rd.buoys[i];
        if (!at || w.read[i]) return;
        this.face(at[0], at[1]);
        this.readAt = i;
        play('slosh');
        return this.openScreen('warm-buoy');
      }
      case 'warm.lab': {
        const next = this.warmLabNext();
        if (!next) return;
        this.face(this.rd.lab[0], this.rd.lab[1]);
        play('door');
        // Inside: the lab, with every experiment at its own place (WarmLab.tsx).
        return this.openScreen('warm-lab');
      }
      case 'warm.tables': {
        const what = this.warmTablesFor();
        this.face(PLACES.nursery.x, PLACES.nursery.y);
        // The crate comes to your hands at the end of looking after them: they must be free.
        if (what !== 'hang' && this.s.carry) return this.hint(this.handsFull(H.handsFree));
        if (what === 'crate') {
          this.pickUp({ kind: 'thing', art: CRATE_ART, tag: CRATE }, PLACES.nursery.x, PLACES.nursery.y);
          this.note(H.toReef);
          return;
        }
        if (!what) return;
        play('bubble');
        return this.openScreen('warm-nursery');
      }
      case 'warm.fit': {
        if (!this.warmHolds(CRATE)) return;
        this.face(FIT_AT[0], FIT_AT[1]);
        play('splash', { vol: 0.6 });
        play('bubble', { at: 0.2 });
        return this.openScreen('warm-fit');
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the screens ----------

  /** The nursery visit ended: what it got to counts, each step once (hung, two brushings, picked). */
  private nurseryDone(ok: boolean, order?: number[], r?: NurseryResult) {
    const w = this.wm;
    const H = this.rt.warm.hints;
    const [x, y] = [PLACES.nursery.x, PLACES.nursery.y];
    // Done without saying how far (the robot, the debug button): all of it.
    const got = r ?? (ok ? { brushed: 2, spelled: true, picked: true } : null);
    const scored = () => this.score('nursery', x, y - 60);
    let any = false;
    if (!w.hung && (ok || (order?.length === PIECES.length && order.every((i) => i >= 0)))) {
      w.hung = true;
      if (order?.length === PIECES.length && order.every((i) => i >= 0)) w.order = [...order];
      w.grow = 0;
      any = scored() || any;
    }
    if (!w.hung || !got) return any || this.save();
    while (w.brushed < Math.min(2, got.brushed)) {
      w.brushed += 1;
      any = scored() || any;
    }
    w.grow = Math.max(w.grow, Math.min(1, (w.brushed + 1) / 3));
    w.algae = 0;
    if (got.spelled && !w.spelled) {
      w.spelled = true;
      w.grow = 1;
      this.warmSpell(true);
    }
    if (got.picked && !w.picked) {
      w.picked = true;
      if (!this.s.carry) this.pickUp({ kind: 'thing', art: CRATE_ART, tag: CRATE }, x, y);
      this.note(H.toReef);
      any = scored() || any;
    }
    if (!any) this.save();
  }

  buoySpec(): BuoySpec {
    const i = Math.max(0, this.readAt);
    return { buoy: i, value: this.readingAt(i), step: this.warmStep(), line: LINE, young: grade() <= 1 };
  }

  chartSpec(): ChartSpec {
    return { values: [...this.wm.read], step: this.warmStep(), line: LINE, cooler: this.othersWell() >= 0.75 };
  }

  nurserySpec(): NurserySpec {
    const w = this.wm;
    const start = !w.hung ? 'hang' : w.spelled ? 'pick' : 'tend';
    const pieces = start === 'hang' ? PIECES : w.order.map((i) => PIECES[i] ?? PIECES[0]);
    return { start, pieces: pieces.map((p) => ({ ...p })), grow: w.grow, brushed: w.brushed };
  }

  fitSpec(): FitSpec {
    return { pieces: PIECES.filter((p) => p.tough).map((p) => p.art), turn: grade() >= 2 };
  }

  /** How white a nursery piece is now: the tender ones whiten as the warm spell builds. */
  private pieceWhite(tough: boolean): number {
    const w = this.wm;
    if (tough || !w.hung || w.grow < 1) return 0;
    return w.spelled ? 1 : Math.max(0, Math.min(1, w.spell / this.spellMax()));
  }

  /** Inside the lab (WarmLab.tsx): which experiments are done, and which one is next. */
  warmLab(): { done: Record<WarmLabKey, boolean>; next: WarmLabKey | null } {
    const w = this.wm;
    return { done: { chart: w.chart, close: w.close, sour: w.sour, shell: w.shell }, next: this.warmLabNext() };
  }

  /** An experiment in the lab ended (after warmDone): back inside the lab, not out on the island. */
  warmLabBack() {
    this.screen = 'warm-lab';
  }

  /** A screen of this part closed: `ok` when it was done; `order`: how the nursery pieces were hung; `r`: how far the
   *  nursery visit got (kept even when it was closed halfway). */
  warmDone(id: string, ok: boolean, order?: number[], r?: NurseryResult) {
    this.screen = '';
    const w = this.wm;
    const H = this.rt.warm.hints;
    const [lx, ly] = this.rd.lab;
    const lab = (key: 'chart' | 'close' | 'sour' | 'shell', say: string) => {
      if (w[key]) return;
      w[key] = true;
      this.note(say);
      if (!this.score('warm', lx, ly - 150)) this.save();
    };
    if (id === 'warm-nursery') return this.nurseryDone(ok, order, r);
    if (!ok) return;
    switch (id) {
      case 'warm-buoy': {
        const i = this.readAt;
        this.readAt = -1;
        if (i < 0 || w.read[i]) return;
        w.read[i] = this.readingAt(i);
        const [x, y] = this.rd.buoys[i];
        const left = w.read.filter((r) => !r).length;
        this.note(left ? fmt(H.readLeft, { n: left }) : H.readDone);
        if (!this.score('warm', x, y - 60)) this.save();
        return;
      }
      case 'warm-chart':
        return lab('chart', H.chartDone);
      case 'warm-close':
        return lab('close', H.closeDone);
      case 'warm-sour':
        return lab('sour', H.sourDone);
      case 'warm-shell':
        return lab('shell', H.warmDone);
      case 'warm-fit': {
        if (w.planted) return;
        w.planted = true;
        if (this.warmHolds(CRATE)) this.s.carry = null;
        this.poked.set('warm-fit', { t0: this.time, how: 'bounce' });
        this.note(H.fitDone);
        if (!this.score('nursery', FIT_AT[0], FIT_AT[1] - 60)) this.save();
        return;
      }
    }
  }

  // ---------- the dive ----------

  /** How many pieces lie at this buoy, and which (indices into PIECES). */
  private piecesAt(buoy: number): number[] {
    const k = PIECE_BUOYS.indexOf(buoy);
    if (k < 0) return [];
    return [0, 1, 2].map((j) => k * 3 + j).filter((p) => !this.wm.found[p]);
  }

  override diveSpec(): DiveSpec {
    const spec = super.diveSpec();
    if (this.task() !== 'nursery') return spec;
    const left = this.piecesAt(spec.buoy);
    if (left.length) {
      const D = this.rt.warm.dive;
      spec.pieces = { arts: left.map((p) => PIECES[p].art), say: D.pieces, done: D.piecesDone };
    }
    return spec;
  }

  protected override dived(i: number, r: DiveResult) {
    super.dived(i, r);
    if (this.task() !== 'nursery' || !r.pieces) return;
    const left = this.piecesAt(i).slice(0, r.pieces);
    if (!left.length) return;
    const [x, y] = this.rd.buoys[i];
    const H = this.rt.warm.hints;
    for (const p of left) {
      this.wm.found[p] = true;
      this.score('nursery', x, y - 60);
    }
    const still = this.wm.found.filter((f) => !f).length;
    this.note(still ? fmt(H.piecesLeft, { n: still }) : H.piecesDone);
    this.save();
  }

  // ---------- every frame ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const w = this.wm;
    // The warm spell builds up in heat weather (a degree in about eight seconds) and ebbs away after.
    const target = this.wx === 'heat' ? this.spellMax() : 0;
    const d = target - w.spell;
    w.spell += Math.max(-dt / 10, Math.min(dt / 8, d));
    // Each coral head: stressed above the line, each at its own pace; recovering below it, as far as the water is clear.
    const warm = this.seaWarmth();
    const floor = (1 - this.clarity()) * 0.55;
    this.rd.coral.forEach((_, i) => {
      const s = w.stress[i] ?? 0;
      const tough = 0.7 + ((i * 37) % 10) / 12;
      w.stress[i] = warm > LINE ? Math.min(1, s + ((warm - LINE) * dt) / (60 * tough)) : s > floor ? Math.max(floor, s - dt / 30) : s;
    });
    // Job 6 needs a sea that has been warm for weeks: the heat wave is on while the buoys are read.
    if (this.task() === 'warm' && w.read.some((r) => !r)) this.warmSpell(w.read.every((r) => !r));
    if (this.time > this.saveAt) {
      this.saveAt = this.time + 4;
      this.save();
    }
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<ClearLayer['job']> {
    const base = super.job();
    const task = this.task();
    if ((task !== 'warm' && task !== 'nursery') || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const w = this.wm;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    if (task === 'warm') {
      const n = w.read.filter(Boolean).length;
      return { ...base, steps: [step(0, n >= w.read.length, { n, of: w.read.length }), step(1, w.chart), step(2, w.close), step(3, w.sour), step(4, w.shell)] };
    }
    const n = w.found.filter(Boolean).length;
    return {
      ...base,
      steps: [step(0, n >= w.found.length, { n, of: w.found.length }), step(1, w.hung), step(2, w.brushed >= 2, { n: w.brushed, of: 2 }), step(3, w.picked), step(4, w.planted)],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    const task = this.task();
    if ((task !== 'warm' && task !== 'nursery') || this.s.carry?.kind === 'seed') return super.target();
    const w = this.wm;
    const rd = this.rd;
    const near = (list: { x: number; y: number }[]) => list.sort((a, b) => Math.hypot(a.x - this.p.x, a.y - this.p.y) - Math.hypot(b.x - this.p.x, b.y - this.p.y))[0];
    const lab = { x: rd.lab[0], y: rd.lab[1], h: 150 };
    const tables = { x: PLACES.nursery.x, y: PLACES.nursery.y, h: TABLE_H };
    if (task === 'warm') {
      const open = w.read.map((r, i) => ({ x: rd.buoys[i][0] + 34, y: rd.buoys[i][1] + 4, r })).filter((b) => !b.r);
      if (open.length) return { ...near(open), h: THERM_H };
      return this.warmLabNext() ? lab : null;
    }
    if (!w.found.every(Boolean)) {
      const buoys = PIECE_BUOYS.filter((b) => this.piecesAt(b).length).map((b) => ({ x: rd.buoys[b][0], y: rd.buoys[b][1] }));
      return buoys.length ? { ...near(buoys), h: 60 } : null;
    }
    if (this.warmTablesFor()) return tables;
    if (this.warmHolds(CRATE)) return { x: FIT_AT[0], y: FIT_AT[1], h: 50 };
    return w.picked && !w.planted ? super.target() : null;
  }

  protected override tip(): { key: string; pages: readonly string[]; keep?: boolean } | null {
    const t = super.tip();
    const task = this.task();
    if (t || (task !== 'warm' && task !== 'nursery')) return t;
    const w = this.wm;
    const H = this.rt.warm.hints;
    if (task === 'warm') {
      if (w.read.every(Boolean) && this.warmLabNext() === 'chart') return { key: 'warm.lab', pages: [H.labNext], keep: true };
      return null;
    }
    if (!w.found.some(Boolean)) return { key: 'warm.pieces', pages: [H.piecesStart], keep: true };
    if (w.hung && !w.picked && this.s.carry) return { key: 'warm.tend', pages: [`${H.tend} ${H.handsFree}`], keep: true };
    if (w.picked && !w.planted && this.warmHolds(CRATE)) return { key: 'warm.reef', pages: [H.toReef], keep: true };
    return null;
  }

  // ---------- drawing ----------

  /** The crate with the picked coral: the pieces lie in it, behind its front walls (as the farm's crates and barrow). */
  protected override drawItem(item: Held, x: number, y: number, size = 1, flip = this.heldFlip(item)) {
    if (item.kind !== 'thing' || item.tag !== CRATE) return super.drawItem(item, x, y, size, flip);
    const h = this.heldSize(item) * size;
    const foot = y + h / 2;
    this.sprite(CRATE_ART, x, foot, h, { shadow: false });
    PIECES.filter((p) => p.tough).forEach((p, k) => this.sprite(p.art, x + (IN_CRATE[k] ?? 0) * h, foot - h * 0.42, h * 0.5, { shadow: false, rot: (IN_CRATE[k] ?? 0) * 1.2 }));
    const ctx = this.ctx;
    const top = foot + h * (this.foot.get(CRATE_ART) ?? 0) - h;
    const at = (fx: number, fy: number) => [x - h / 2 + fx * h, top + fy * h] as const;
    ctx.save();
    ctx.beginPath();
    for (const [fx, fy] of [[0, 0.3], [0.54, 0.5], [1, 0.3], [1, 1.02], [0, 1.02]]) ctx.lineTo(...at(fx, fy));
    ctx.clip();
    this.sprite(CRATE_ART, x, foot, h, { shadow: false });
    ctx.restore();
  }

  /** Under the water: coral that pales and whitens, the nursery tables and what hangs on them, the bare patch of the reef. */
  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const w = this.wm;
    const l = this.rd.lagoon;
    const h = this.well();
    const t = this.time;
    ctx.save();
    ellipse(ctx, l.x, l.y, l.rx - 3, l.ry - 3);
    ctx.clip();
    const under = 0.55 + h * 0.3;
    // The coral heads: paler and whiter with their stress, over the base's own picture (which stays white while
    // the island is too ill for that head).
    this.rd.coral.forEach((c, i) => {
      if (!inView(c.x, c.y)) return;
      const s = w.stress[i] ?? 0;
      const state = this.coralState(i);
      const baseWhite = this.shown < c.at;
      if (state === 'overgrown') {
        this.sprite('koraal-alg', c.x, c.y, c.h, { shadow: false, alpha: under });
        return;
      }
      if (baseWhite) return;
      const pale = Math.max(0, Math.min(1, (s - 0.18) / 0.22));
      const white = Math.max(0, Math.min(1, (s - 0.5) / 0.22));
      if (pale > 0) this.sprite('koraal-bleek', c.x, c.y, c.h, { shadow: false, alpha: under * pale });
      if (white > 0) this.sprite('koraal-wit', c.x, c.y, c.h, { shadow: false, alpha: under * white });
    });
    // The bare patch where the nursery coral goes: white rubble, and once planted, young coral.
    const [fx, fy] = FIT_AT;
    if (this.reachedTask('nursery') && inView(fx, fy)) {
      if (this.wm.planted) {
        const wb = this.wob('warm-fit');
        PIECES.filter((p) => p.tough).forEach((p, k) => this.sprite(p.art, fx - 45 + k * 30, fy + (k % 2) * 8, 34, { shadow: false, scale: wb.scale, alpha: under }));
      } else {
        this.sprite('koraal-wit', fx - 20, fy, 30, { shadow: false, rot: 0.4, alpha: under });
        this.sprite('koraal-wit', fx + 24, fy + 6, 24, { shadow: false, rot: -0.3, alpha: under });
        if (this.warmHolds(CRATE)) {
          ctx.globalAlpha = 0.4 + pulse * 0.4;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 7]);
          ellipse(ctx, fx, fy - 6, 62, 26);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
    // The nursery: two tables, three pieces on each, growing (with algae over them until brushed).
    const { x: nx, y: ny } = PLACES.nursery;
    if (inView(nx, ny, 200)) {
      [-56, 56].forEach((dx, k) => {
        const tx = nx + dx;
        const ty = ny + (k ? 14 : -4);
        this.sprite('kweektafel', tx, ty, TABLE_H, { shadow: false, alpha: under });
        if (!w.hung) return;
        for (let j = 0; j < 3; j++) {
          const p = PIECES[w.order[k * 3 + j] ?? k * 3 + j];
          const px = tx - 24 + j * 24;
          const py = ty - TABLE_H * 0.62;
          const size = 16 + 20 * w.grow;
          const sway = Math.sin(t * 1.4 + j + k) * 0.05;
          this.sprite(p.art, px, py, size, { shadow: false, rot: sway, alpha: under });
          const wh = this.pieceWhite(p.tough);
          if (wh > 0) this.sprite(`${p.art}-wit`, px, py, size, { shadow: false, rot: sway, alpha: under * wh });
          if (w.algae > 0.05 && w.brushed < 2) this.sprite('algenpluk', px, py - size * 0.2, size * 0.7, { shadow: false, alpha: under * w.algae });
        }
      });
    }
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const w = this.wm;
    const rd = this.rd;
    const t = this.time;
    // The thermometers of job 6, hanging beside the buoys until they are read.
    if (this.task() === 'warm') {
      w.read.forEach((r, i) => {
        if (r) return;
        const [bx, by] = rd.buoys[i];
        const x = bx + 34;
        const y = by + 4;
        add(x, y, () => this.sprite('thermometer', x, y + Math.sin(t * 2 + i) * 2, THERM_H, { shadow: false, rot: Math.sin(t * 1.3 + i) * 0.08 }));
      });
    }
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    const warm = to > this.jobOf('warm');
    const nursery = to > this.jobOf('nursery');
    this.resetPart(this.wm, this.warmFresh(warm, nursery));
    this.readAt = -1;
    this.save();
  }
}

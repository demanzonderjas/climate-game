import { fmt } from '../../i18n';
import { barrowView } from '../barrow';
import { play } from '../../lib/sound';
import { playerKid } from '../doll';
import { ellipse, INK } from '../draw';
import type { Carry, Circle, Held, Inter, IsleAct, Offer } from '../engine';
import type { P } from '../geo';
import { plantH } from '../sizes';
import { clamp, ease, mix, rnd } from '../waterland';
import type { Add, InView, JobCard, SeeThrough, Target, WaterFeature, WaterKit } from './feature';
import {
  SPONGE_ART, SPONGE_BEDS, SPONGE_GARDEN_R, SPONGE_GARDENS, SPONGE_HEAP, SPONGE_LOAD, SPONGE_PLACES, SPONGE_PLANTS, SPONGE_TEST, SPONGE_THINGS, SPONGE_TOOLS,
  SPONGE_WADI, SPONGE_WADI_PARTS, SPONGE_WADI_R, type SpongeBed, type SpongeTool,
} from './spongeMap';
import { PLAN_LEVELS } from './spongeGarden';
import { flowerLevel } from './spongeSudoku';
import { grade } from '../../state/age';
import type { SpongeText } from './spongeText';

// Job 3: the sponge town: the pour test, tiles out and plants in (the garden planner), the wadi. See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('sponge'),
// its ops are 'sponge.x', and it reaches the game through its kit `k`. The engine has it as `sponge`.
//
// What the child does: first the pour test at the table in the school yard (a learning screen: predict, pour,
// look). Then the real work, in four places: the square and the three gardens. Each place has beds: patches
// of paving. A bed's tiles are lifted with the crowbar, loaded into the wheelbarrow (three stacks fit), wheeled
// to the tile heap and tipped there; the open soil is planted from the crate of plants. A garden starts with
// its garden plan (a learning screen: a puzzle with a rule). Last comes the wadi, dug with the spade in four
// parts: a low green dip that fills when it rains and drains away slowly.
//
// The four tools are things you carry: one at a time, put down wherever you like (the drop button) and picked
// up again. Taking one while you hold another swaps them. A tool that got lost stands at its own place again.
//
// It counts six things: the test, the four places and the wadi. The base makes the square's and the school
// yard's puddles smaller with every one of them (`guard('sponge')`); the gardens' own puddles are this job's.
// When the job is done a shower comes, so the child sees the same rain sink away.

/**
 * What is saved. `beds`: for every bed where its tiles are (0 in the ground, 1 lying loose, 2 in the
 * wheelbarrow, 3 on the heap). `green`: the bed is planted. `plans`: for each garden 0, or the garden plan it
 * got (1-3: they get harder in the order you make them). `scored`: the place was counted. `wadi`: its parts
 * that are dug. `shower`: the test shower after the job has been. `rounds`: for each place, the plant crate
 * was filled for it (the flower sudoku was solved).
 */
type SpongeSave = { test: boolean; plans: number[]; beds: number[]; green: boolean[]; scored: boolean[]; wadi: boolean[]; shower: boolean; rounds: boolean[] };
const fresh = (done = false): SpongeSave => ({
  test: done,
  plans: SPONGE_GARDENS.map((_, g) => (done ? g + 1 : 0)),
  beds: Array.from({ length: SPONGE_BEDS }, () => (done ? HEAPED : PAVED)),
  green: Array.from({ length: SPONGE_BEDS }, () => done),
  scored: SPONGE_PLACES.map(() => done),
  wadi: SPONGE_WADI_PARTS.map(() => done),
  shower: done,
  rounds: SPONGE_PLACES.map(() => done),
});
const PAVED = 0;
const LOOSE = 1;
const LOADED = 2;
const HEAPED = 3;

/** What the flower sudoku needs: which place the plants are for (0 the square, 1-3 a garden), and which level of FLOWER_LEVELS (spongeSudoku.ts). */
export type SpongeFlowersSpec = { place: number; level: number };
/** What the pour test screen needs: was it done before? */
export type SpongePourSpec = { again: boolean };
/** What the garden planner needs: which garden (0-2), which plan (a level of PLAN_LEVELS), was it made before, and the player as a picture. */
export type SpongePlanSpec = { garden: number; level: number; again: boolean; kid: () => string };

/** Every bed in one list (the order of the save), with the place it belongs to. */
const BEDS: { place: number; bed: SpongeBed }[] = SPONGE_PLACES.flatMap((place, k) => place.beds.map((bed) => ({ place: k, bed })));
const TOOLS = Object.keys(SPONGE_TOOLS) as SpongeTool[];
/** A tool in the hands is a carried thing with this tag. */
const tagOf = (tool: SpongeTool) => `sponge:-1:${tool}`;
const toolOf = (item: Held | Carry | null | undefined): SpongeTool | null =>
  item?.kind === 'thing' && item.tag.startsWith('sponge:-1:') ? (item.tag.slice('sponge:-1:'.length) as SpongeTool) : null;
type BedOp = 'lift' | 'load' | 'plant';
const OP_TOOL: Record<BedOp, SpongeTool> = { lift: 'crowbar', load: 'barrow', plant: 'plants' };
const OP_ART: Record<BedOp, string> = { lift: 'koevoet', load: 'kruiwagen', plant: 'plantenkrat' };
const OP_NEED: Record<BedOp, string> = { lift: 'needCrowbar', load: 'needBarrow', plant: 'needPlants' };

/** How tall the things are drawn. */
const TEST_H = 78;
const HEAP_H = 84;
const STACK_H = 32;
/** The trays of plants: they wait two by two at the crate's place, one for each bed still to plant where you work. Each tray plants one bed and is gone. */
const TRAY_H = 32;
const TRAY_AT = SPONGE_TOOLS.plants.at;
const TRAY_SLOTS: P[] = [[-21, -9], [21, -9], [-21, 7], [21, 7]].map(([dx, dy]): P => [TRAY_AT[0] + dx, TRAY_AT[1] + dy]);
/** The colour of paving, on a sick and on a healthy island (the square's own colours in isles/water.ts). */
const STONE: [string, string] = ['#a9a69d', '#d8d2c2'];
const SOIL: [string, string] = ['#74593f', '#8a6238'];
const GREEN: [string, string] = ['#7da862', '#63c24a'];
/** The wadi: how wide each of its four parts is dug, and how deep it looks (from west to east). */
const WADI_PART_RX = 26;
const WADI_PART_RY = [0.78, 1, 1, 0.78];
/** How fast the wadi and a paved garden fill in the rain, and how slowly the wadi drains. */
const WADI_FILL = 0.1;
const WADI_DRAIN = 0.014;
const WET_FILL = 0.09;
const WET_DRAIN = 0.05;

export class SpongeFeature implements WaterFeature {
  protected text: SpongeText;
  private sv: SpongeSave;
  /** The garden the planner is open for. */
  private garden = 0;
  /** The place the plant crate is being filled for, and the bed that was asked for (planted once it is full). */
  private round = { place: 0, bed: -1 };
  /** The place the child worked on last (the checklist is about that one), or -1. */
  private at = -1;
  /** How full the wadi is, and how much water stands on each garden's paving (0-1). */
  private wadiFill = 0;
  private wet = SPONGE_GARDENS.map(() => 0);
  /** When each bed was planted and each part of the wadi dug: they pop up. */
  private grew = new Map<string, number>();
  /** The spots of the tray row that were taken from. */
  private trayGone: number[] = [];

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.sponge;
    this.k.load(SPONGE_ART);
    this.sv = this.k.part('sponge', fresh());
    // A save from another version of the map: start the job afresh rather than guess.
    const sp = this.sv;
    if (sp.beds.length !== SPONGE_BEDS || sp.green.length !== SPONGE_BEDS || sp.scored.length !== SPONGE_PLACES.length || sp.wadi.length !== SPONGE_WADI_PARTS.length || sp.plans.length !== SPONGE_GARDENS.length) {
      this.k.resetPart(sp, fresh(this.k.guard('sponge') >= 1));
    }
    // A save from before the flower sudoku: a place that has plants already had its round.
    if (sp.rounds?.length !== SPONGE_PLACES.length) sp.rounds = SPONGE_PLACES.map((_, k) => sp.scored[k] || BEDS.some((b, n) => b.place === k && sp.green[n]));
  }

  // ---------- for the other features ----------

  /** Garden `i` (0-2, the order of SPONGE_GARDENS) has its tiles out and its plants in. */
  gardenDone(i: number): boolean {
    return BEDS.every((b, n) => b.place !== i + 1 || (this.sv.beds[n] >= LOADED && this.sv.green[n]));
  }

  /** The wadi is dug. */
  wadiDug(): boolean {
    return this.sv.wadi.every(Boolean);
  }

  // ---------- the tools ----------

  private holds(): SpongeTool | null {
    return toolOf(this.k.s.carry);
  }

  /** How many stacks of tiles are in the wheelbarrow. */
  private load(): number {
    return this.sv.beds.filter((b) => b === LOADED).length;
  }

  private toolArt(tool: SpongeTool): string {
    return tool === 'barrow' && this.load() > 0 ? 'kruiwagen-vol' : SPONGE_TOOLS[tool].art;
  }

  /** Where a tool is: in your hands, where you put it down, or at its own place. */
  private toolAt(tool: SpongeTool): { at: P; home: boolean; held: boolean } {
    if (this.holds() === tool) return { at: [this.k.p.x, this.k.p.y], home: false, held: true };
    const lies = this.k.droppedHere().find((d) => toolOf(d.carry) === tool);
    return lies ? { at: [lies.x, lies.y], home: false, held: false } : { at: SPONGE_TOOLS[tool].at, home: true, held: false };
  }

  /** How many trays of plants are out: in your hands or put down somewhere. */
  private traysOut(): number {
    return (this.holds() === 'plants' ? 1 : 0) + this.k.droppedHere().filter((d) => toolOf(d.carry) === 'plants').length;
  }

  /** How many trays wait at their place: one for each bed still to plant at the place you work on, less the ones that are out. */
  private traysHome(): number {
    const place = this.place();
    if (place < 0) return 0;
    const bare = BEDS.filter((b, n) => b.place === place && !this.sv.green[n]).length;
    return Math.min(TRAY_SLOTS.length, Math.max(0, bare - this.traysOut()));
  }

  /** Where the waiting trays stand: a tray you take leaves its own spot empty, the others stay where they are. */
  private traySpots(): { at: P; slot: number }[] {
    const home = this.traysHome();
    let free = TRAY_SLOTS.map((_, k) => k).filter((k) => !this.trayGone.includes(k));
    // More trays than spots left: a new place's row (or a reload), all spots are free again.
    if (free.length < home) {
      this.trayGone = [];
      free = TRAY_SLOTS.map((_, k) => k);
    }
    return free.slice(0, home).map((slot) => ({ at: TRAY_SLOTS[slot], slot }));
  }

  /** Takes a tool: with one of the job's tools in your hands, that one is put down beside you first. */
  private take(tool: SpongeTool, from: P, lies?: object) {
    const s = this.k.s;
    const held = s.carry;
    if (held && !toolOf(held)) return this.k.hint(this.k.handsFull());
    if (lies && s.dropped) s.dropped = s.dropped.filter((d) => d !== lies);
    if (held) {
      s.carry = null;
      const side = from[0] < this.k.p.x ? 26 : -26;
      this.k.layDown(held, this.k.p.x + side, this.k.p.y + 6);
    }
    this.k.face(from[0], from[1]);
    this.k.pickUp({ kind: 'thing', art: this.toolArt(tool), tag: tagOf(tool) }, from[0], from[1] - 14);
    this.k.save();
  }

  /** The wheelbarrow shows what is in it. */
  private barrowArt() {
    const c = this.k.s.carry;
    if (toolOf(c) === 'barrow' && c?.kind === 'thing') this.k.s.carry = { ...c, art: this.toolArt('barrow') };
  }

  /** The job's tools, put down, are no goal of their own: the job's arrow says which one you need next. */
  isTool(item: Carry): boolean {
    return toolOf(item) !== null;
  }

  heldSize(item: Held): number | undefined {
    const tool = toolOf(item);
    return tool === 'barrow' ? 56 : tool === 'plants' ? 38 : undefined;
  }

  /** The wheelbarrow is not carried but wheeled: in your hands it stands on the ground in front of you. */
  drawItem(item: Held, x: number, y: number): boolean {
    if (toolOf(item) !== 'barrow' || x !== 0 || y !== 0 || this.k.s.carry !== item) return false;
    const v = barrowView(this.k.p.facing, this.k.p.moving, this.k.time);
    this.k.sprite(v.art((item as { art: string }).art), v.x, v.y, v.h, { shadow: false });
    return true;
  }

  // ---------- what you can do ----------

  /** What a bed needs next, if anything. */
  private bedOp(n: number): BedOp | null {
    const sp = this.sv;
    const place = BEDS[n].place;
    if (place > 0 && !sp.plans[place - 1]) return null;
    return sp.beds[n] === PAVED ? 'lift' : sp.beds[n] === LOOSE ? 'load' : !sp.green[n] ? 'plant' : null;
  }

  offers(offer: Offer) {
    const sp = this.sv;
    if (!this.k.reachedTask('sponge')) return;
    const L = this.text.labels;
    const busy = this.k.task() === 'sponge';
    const hold = this.holds();
    const isle = (at: P, range: number, op: string, label: string, art: string, tall: number, extra: Partial<IsleAct> = {}) => this.k.offerIsle(offer, at[0], at[1], range, `sponge.${op}`, label, art, tall, extra);

    // The pour test: open at all times once the job is there.
    isle(SPONGE_TEST, 74, 'test', L.test, 'gietproef', TEST_H, { pic: { art: 'gietproef', h: TEST_H } });
    // A garden plan: before the work in that garden, and again whenever you like once the garden is green.
    SPONGE_GARDENS.forEach((at, g) => {
      const zone = { x: at[0], y: at[1], rx: SPONGE_GARDEN_R.rx, ry: SPONGE_GARDEN_R.ry };
      if (!sp.plans[g]) isle(at, 78, 'plan', L.plan, 'tuinhek', 24, { i: g, zone });
      else if (this.gardenDone(g)) isle([at[0], at[1] + SPONGE_GARDEN_R.ry - 6], 44, 'plan', L.planAgain, 'tuinhek', 24, { i: g });
    });
    if (!busy) return;

    // The tools: at their own place, or (with another tool in your hands) where you put them down.
    for (const tool of TOOLS) {
      if (tool === 'plants') continue;
      const where = this.toolAt(tool);
      if (where.held || (!where.home && !hold)) continue;
      isle(where.at, 60, 'take', hold ? L.swap : L.take, this.toolArt(tool), SPONGE_TOOLS[tool].tall, { id: tool, ...(where.home && { pic: { art: this.toolArt(tool), h: SPONGE_TOOLS[tool].tall } }) });
    }
    // The trays of plants: the ones waiting at their place, and (with another tool in your hands) the ones you put down. One at a time.
    if (hold !== 'plants') {
      // Each waiting tray on its own: you tap the tray you see.
      for (const { at, slot } of this.traySpots()) isle(at, 60, 'take', hold ? L.swap : L.take, 'plantenkrat', TRAY_H, { id: `plants#${slot}`, pic: { art: 'plantenkrat', h: TRAY_H } });
      if (hold) this.k.droppedHere().forEach((d, k) => {
        if (toolOf(d.carry) === 'plants') isle([d.x, d.y], 60, 'take', L.swap, 'plantenkrat', SPONGE_TOOLS.plants.tall, { id: `plants@${k}` });
      });
    }
    // The beds: lift, load, plant. With the right tool in your hands a bed reaches further than with another one.
    BEDS.forEach(({ bed }, n) => {
      const op = this.bedOp(n);
      if (!op) return;
      const range = hold === OP_TOOL[op] ? 66 : hold ? 30 : 52;
      isle(bed.at, range, op, L[op], OP_ART[op], op === 'load' ? STACK_H : 20, { i: n, zone: { x: bed.at[0], y: bed.at[1], rx: bed.rx, ry: bed.ry } });
    });
    // The tile heap: tip the wheelbarrow.
    if (hold === 'barrow' && this.load() > 0) isle(SPONGE_HEAP, 96, 'tip', L.tip, this.skipArt(), HEAP_H, { done: 0, of: 1 });
    // The wadi: the part nearest to you that is not dug yet.
    const parts = SPONGE_WADI_PARTS.map(([x, y], i) => ({ x, y, i })).filter((part) => !sp.wadi[part.i]);
    const part = this.k.nearest(parts);
    if (part) {
      const zone = { x: SPONGE_WADI[0], y: SPONGE_WADI[1], rx: SPONGE_WADI_R.rx, ry: SPONGE_WADI_R.ry };
      isle([part.x, part.y], hold === 'spade' ? 76 : 30, 'dig', L.dig, 'shovel', 20, { i: part.i, done: SPONGE_WADI_PARTS.length - parts.length, of: SPONGE_WADI_PARTS.length, zone });
    }
  }

  act(a: Inter): boolean {
    if (!a.isle!.op.startsWith('sponge.')) return false;
    this.doAct(a);
    return true;
  }

  private doAct(a: Inter) {
    const act = a.isle!;
    const sp = this.sv;
    const H = this.text.hints;
    const hold = this.holds();
    const n = act.i ?? -1;
    switch (act.op) {
      case 'sponge.test':
        this.k.face(SPONGE_TEST[0], SPONGE_TEST[1]);
        return this.k.openScreen('sponge.pour');
      case 'sponge.plan': {
        const at = SPONGE_GARDENS[n];
        if (!at) return;
        this.k.face(at[0], at[1]);
        if (!sp.test) return this.k.hint(H.testFirst);
        this.garden = n;
        this.at = n + 1;
        return this.k.openScreen('sponge.plan');
      }
      case 'sponge.take': {
        if (!sp.test) return this.k.hint(H.testFirst);
        // A tray of plants: one of the row at its place, or one you put down.
        if (act.id?.startsWith('plants')) {
          if (hold === 'plants') return;
          const k = act.id.split('@')[1];
          if (k === undefined) {
            const spot = this.traySpots().find((t) => `plants#${t.slot}` === act.id);
            if (!spot) return;
            this.trayGone.push(spot.slot);
            return this.take('plants', spot.at);
          }
          const lies = this.k.droppedHere()[Number(k)];
          if (!lies || toolOf(lies.carry) !== 'plants') return;
          return this.take('plants', [lies.x, lies.y], lies);
        }
        const tool = act.id as SpongeTool;
        const where = this.toolAt(tool);
        if (where.held) return;
        const lies = where.home ? undefined : this.k.droppedHere().find((d) => toolOf(d.carry) === tool);
        this.k.poked.set(`sponge-tool-${tool}`, { t0: this.k.time, how: 'hop' });
        return this.take(tool, where.at, lies);
      }
      case 'sponge.lift':
      case 'sponge.load':
      case 'sponge.plant': {
        const op = act.op.slice('sponge.'.length) as BedOp;
        const b = BEDS[n];
        if (!b || this.bedOp(n) !== op) return;
        const [x, y] = b.bed.at;
        this.k.face(x, y);
        if (!sp.test) return this.k.hint(H.testFirst);
        if (hold !== OP_TOOL[op]) return this.k.hint(H[OP_NEED[op]]);
        this.at = b.place;
        if (op === 'lift') return this.lift(n);
        if (op === 'load') return this.loadUp(n);
        // A new round of plants: first the crate is filled, with the flower sudoku.
        if (!sp.rounds[b.place]) {
          this.round = { place: b.place, bed: n };
          return this.k.openScreen('sponge.flowers');
        }
        return this.plant(n);
      }
      case 'sponge.tip':
        return this.tip();
      case 'sponge.dig': {
        const part = SPONGE_WADI_PARTS[n];
        if (!part || sp.wadi[n]) return;
        this.k.face(part[0], part[1]);
        if (!sp.test) return this.k.hint(H.testFirst);
        if (hold !== 'spade') return this.k.hint(H.needSpade);
        return this.dig(n);
      }
    }
  }

  /** The crowbar under the tiles, and they come loose. */
  private lift(n: number) {
    const sp = this.sv;
    const [x, y] = BEDS[n].bed.at;
    this.k.act('dig', 0.62, { kind: 'tool', art: 'koevoet' }, () => {
      if (sp.beds[n] !== PAVED) return;
      sp.beds[n] = LOOSE;
      this.grew.set(`stack${n}`, this.k.time);
      play('clunk');
      play('thud', { at: 0.12, vol: 0.7 });
      this.k.burst(x, y - 6, 8, '#cfcabd');
      if (sp.beds.filter((b) => b !== PAVED).length === 1) this.k.note(this.text.hints.lifted);
      this.k.save();
    });
  }

  /** A loose stack goes into the wheelbarrow. */
  private loadUp(n: number) {
    const sp = this.sv;
    const H = this.text.hints;
    const [x, y] = BEDS[n].bed.at;
    if (this.load() >= SPONGE_LOAD) return this.k.hint(H.barrowFull);
    sp.beds[n] = LOADED;
    this.k.hopAt = this.k.time;
    play('clank');
    this.k.flights.push({ t0: this.k.time, dur: 0.36, from: { x, y: y - 10 }, to: () => ({ x: this.k.p.x + (this.k.p.flip ? -22 : 22), y: this.k.p.y - 18 }), item: { kind: 'thing', art: 'tegelstapel', tag: '' }, scale: 0.8, done: () => this.barrowArt() });
    const load = this.load();
    const loose = sp.beds.filter((b) => b === LOOSE).length;
    if (load >= SPONGE_LOAD || !loose) this.k.note(load >= SPONGE_LOAD ? H.barrowFull : H.loaded);
    this.k.save();
  }

  /** The container for the tiles: empty, half full, or full once (nearly) all tiles are in it. */
  private skipArt() {
    const heaped = this.sv.beds.filter((b) => b === HEAPED).length / SPONGE_BEDS;
    return heaped <= 0 ? 'tegelcontainer' : heaped < 0.7 ? 'tegelcontainer-half' : 'tegelcontainer-vol';
  }

  /** The wheelbarrow is tipped into the container. */
  private tip() {
    const sp = this.sv;
    const [hx, hy] = SPONGE_HEAP;
    if (this.holds() !== 'barrow') return;
    this.k.face(hx, hy);
    const places = new Set<number>();
    let k = 0;
    sp.beds.forEach((b, n) => {
      if (b !== LOADED) return;
      sp.beds[n] = HEAPED;
      places.add(BEDS[n].place);
      this.k.flights.push({ t0: this.k.time + k * 0.12, dur: 0.4, from: this.k.hands(), to: () => ({ x: hx + (k % 2 ? 10 : -10), y: hy - HEAP_H * 0.6 }), item: { kind: 'thing', art: 'tegelstapel', tag: '' }, scale: 0.8 });
      k += 1;
    });
    if (!k) return;
    this.barrowArt();
    this.k.hopAt = this.k.time;
    this.k.poked.set('sponge-heap', { t0: this.k.time + 0.3, how: 'bounce' });
    play('clatter');
    play('thud', { at: 0.3 });
    this.k.note(this.text.hints.tipped);
    for (const place of places) this.count(place);
    this.k.save();
  }

  /** Plants from the crate go into the open soil of a bed. */
  private plant(n: number) {
    const sp = this.sv;
    const { bed, place } = BEDS[n];
    const [x, y] = bed.at;
    sp.green[n] = true;
    // The tray is used up: it is gone, your hands are free for the next one.
    if (this.holds() === 'plants') this.k.s.carry = null;
    this.grew.set(`bed${n}`, this.k.time + 0.3);
    this.k.hopAt = this.k.time;
    this.plantsOf(n).forEach((plant, k) => {
      this.k.flights.push({ t0: this.k.time + k * 0.07, dur: 0.34, from: this.k.hands(), to: () => ({ x: plant.x, y: plant.y - 12 }), item: { kind: 'thing', art: plant.art, tag: '' }, scale: 0.7 });
    });
    play('rustle');
    play('grow', { at: 0.3 });
    this.k.burst(x, y - 8, 10, '#5cc46a');
    if (!this.count(place) && sp.green.filter(Boolean).length === 1) this.k.note(this.text.hints.planted);
    this.k.save();
  }

  /** A spade deep, and one more part of the wadi is there. */
  private dig(n: number) {
    const sp = this.sv;
    const [x, y] = SPONGE_WADI_PARTS[n];
    this.k.act('dig', 0.7, { kind: 'tool', art: 'shovel' }, () => {
      if (sp.wadi[n]) return;
      sp.wadi[n] = true;
      this.grew.set(`wadi${n}`, this.k.time);
      this.k.burst(x, y - 4, 9, '#8a6238');
      play('thud', { vol: 0.6 });
      const H = this.text.hints;
      if (this.wadiDug()) {
        this.k.note(H.wadiDug);
        this.k.score('sponge', SPONGE_WADI[0], SPONGE_WADI[1] - 30);
      } else if (sp.wadi.filter(Boolean).length === 1) this.k.note(H.dug);
      this.k.save();
    });
  }

  /** A place is done when every bed is planted and its tiles lie on the heap: then it counts. True when it just did. */
  private count(place: number): boolean {
    const sp = this.sv;
    if (sp.scored[place] || !BEDS.every((b, n) => b.place !== place || (sp.beds[n] === HEAPED && sp.green[n]))) return false;
    sp.scored[place] = true;
    const [x, y] = SPONGE_PLACES[place].at;
    this.k.note(this.text.hints.placeDone);
    this.k.score('sponge', x, y - 40);
    return true;
  }

  // ---------- the learning screens ----------

  pourSpec(): SpongePourSpec {
    return { again: this.sv.test };
  }

  /** The pour test closed: `ok` when all of it was done. */
  pourDone(ok: boolean) {
    const sp = this.sv;
    const [x, y] = SPONGE_TEST;
    this.k.poked.set('sponge-test', { t0: this.k.time, how: 'bounce' });
    if (!ok || sp.test) return;
    sp.test = true;
    this.k.note(this.text.hints.toSquare);
    if (!this.k.score('sponge', x, y - TEST_H)) this.k.save();
  }

  flowersSpec(): SpongeFlowersSpec {
    // The puzzles get harder in the order you fill the crate, whichever place comes first.
    // And they fit the player's age.
    const level = flowerLevel(grade(), this.sv.rounds.filter(Boolean).length);
    return { place: this.round.place, level };
  }

  /** The flower sudoku closed: `ok` when it was solved. The crate is full, and the bed you asked for is planted. */
  flowersDone(ok: boolean) {
    const sp = this.sv;
    const { place, bed } = this.round;
    if (!ok || sp.rounds[place]) return;
    sp.rounds[place] = true;
    play('good');
    if (bed >= 0 && this.bedOp(bed) === 'plant' && this.holds() === 'plants') return this.plant(bed);
    this.k.note(this.text.hints.crateFull);
    this.k.save();
  }

  planSpec(): SpongePlanSpec {
    const sp = this.sv;
    const g = this.garden;
    const made = sp.plans[g];
    // The gardens get harder in the order you plan them, whichever house you start at.
    const level = made ? made - 1 : Math.min(PLAN_LEVELS.length - 1, sp.plans.filter(Boolean).length);
    // The picture of the player is asked for when it is shown: just after the game starts it may still be loading.
    return { garden: g, level, again: made > 0, kid: () => playerKid(this.k.look) };
  }

  /** The garden planner closed: `ok` when the plan was made and tried in the rain. */
  planDone(ok: boolean) {
    const sp = this.sv;
    const g = this.garden;
    if (!ok || sp.plans[g]) return;
    sp.plans[g] = this.planSpec().level + 1;
    const [x, y] = SPONGE_GARDENS[g];
    play('good');
    this.k.burst(x, y - 10, 10, '#ffffff');
    this.k.note(this.text.hints.planned);
    this.k.save();
  }

  // ---------- the job card and the arrow ----------

  /** The place the checklist and the arrow are about: the one you are busy with, else the first that is not done. -1: all are. */
  private place(): number {
    const sp = this.sv;
    if (this.at >= 0 && !sp.scored[this.at]) return this.at;
    return sp.scored.findIndex((done) => !done);
  }

  job(base: JobCard): JobCard | undefined {
    const sp = this.sv;
    if (this.k.task() !== 'sponge' || this.k.s.carry?.kind === 'seed') return undefined;
    const text = this.k.jt(this.k.def.jobs[this.k.active()]).steps;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    if (!sp.test) return { ...base, steps: [step(0, false)] };
    const place = this.place();
    if (place < 0) {
      const dug = sp.wadi.filter(Boolean).length;
      return { ...base, steps: [step(5, dug >= sp.wadi.length, { n: dug, of: sp.wadi.length })] };
    }
    const beds = BEDS.map((b, n) => ({ ...b, n })).filter((b) => b.place === place);
    const of = beds.length;
    const lifted = beds.filter((b) => sp.beds[b.n] >= LOOSE).length;
    const heaped = beds.filter((b) => sp.beds[b.n] >= HEAPED).length;
    const green = beds.filter((b) => sp.green[b.n]).length;
    const steps = [step(2, lifted >= of, { n: lifted, of }), step(3, heaped >= of, { n: heaped, of }), step(4, green >= of, { n: green, of })];
    return { ...base, steps: place > 0 ? [step(1, sp.plans[place - 1] > 0), ...steps] : steps };
  }

  target(): Target | null | undefined {
    const sp = this.sv;
    if (this.k.task() !== 'sponge' || this.k.s.carry?.kind === 'seed') return undefined;
    if (!sp.test) return { x: SPONGE_TEST[0], y: SPONGE_TEST[1], h: TEST_H };
    const hold = this.holds();
    // To a tool: where it stands or lies. (In your hands: nothing to point at.)
    const toTray = () => {
      const lies = this.k.nearest(this.k.droppedHere().filter((d) => toolOf(d.carry) === 'plants'));
      if (lies) return { x: lies.x, y: lies.y, h: SPONGE_TOOLS.plants.tall + 8 };
      const home = this.k.nearest(this.traySpots().map(({ at }) => ({ x: at[0], y: at[1] })));
      return home && { x: home.x, y: home.y, h: TRAY_H + 12 };
    };
    const toTool = (tool: SpongeTool) => {
      const where = this.toolAt(tool);
      return where.held ? null : { x: where.at[0], y: where.at[1], h: SPONGE_TOOLS[tool].tall + 8 };
    };
    const place = this.place();
    if (place < 0) {
      if (hold !== 'spade') return toTool('spade');
      const part = this.k.nearest(SPONGE_WADI_PARTS.map(([x, y], i) => ({ x, y, i })).filter((k) => !sp.wadi[k.i]));
      return part && { x: part.x, y: part.y, h: 30 };
    }
    if (place > 0 && !sp.plans[place - 1]) return { x: SPONGE_GARDENS[place - 1][0], y: SPONGE_GARDENS[place - 1][1], h: 34 };
    const beds = BEDS.map((b, n) => ({ x: b.bed.at[0], y: b.bed.at[1], n, place: b.place })).filter((b) => b.place === place);
    const toBed = (list: typeof beds) => {
      const bed = this.k.nearest(list);
      return bed && { x: bed.x, y: bed.y, h: 30 };
    };
    const heap = { x: SPONGE_HEAP[0], y: SPONGE_HEAP[1], h: HEAP_H };
    const load = this.load();
    // A full wheelbarrow goes to the heap first, whatever else there is to do.
    if (hold === 'barrow' && load >= SPONGE_LOAD) return heap;
    const paved = beds.filter((b) => sp.beds[b.n] === PAVED);
    const loose = beds.filter((b) => sp.beds[b.n] === LOOSE);
    const bare = beds.filter((b) => sp.beds[b.n] >= LOADED && !sp.green[b.n]);
    // With a tool in your hands that has work here, that work comes first.
    if (hold === 'crowbar' && paved.length) return toBed(paved);
    if (hold === 'barrow' && loose.length) return toBed(loose);
    if (hold === 'barrow' && load > 0) return heap;
    if (hold === 'plants' && bare.length) return toBed(bare);
    // Else the next tool: tiles out, tiles away, plants in.
    if (paved.length) return toTool('crowbar');
    if (loose.length || beds.some((b) => sp.beds[b.n] === LOADED)) return hold === 'barrow' ? heap : toTool('barrow');
    return hold === 'plants' ? null : toTray();
  }

  // ---------- the world ----------

  /** (In the punt the base asks nobody: nothing stands in the canal.) */
  solids(): Circle[] {
    return this.k.solidsOf(SPONGE_THINGS);
  }

  ambient(dt: number) {
    const sp = this.sv;
    const rain = this.k.levels().rain;
    // The wadi fills in the rain and drains away slowly; a garden that is still paved gets a puddle of its own.
    const dug = sp.wadi.filter(Boolean).length / sp.wadi.length;
    this.wadiFill = ease(this.wadiFill, rain > 0.05 ? dug * (0.35 + 0.65 * rain) : 0, WADI_FILL * dt, WADI_DRAIN * dt);
    SPONGE_GARDENS.forEach((_, g) => {
      const beds = BEDS.map((b, n) => ({ ...b, n })).filter((b) => b.place === g + 1);
      const open = beds.filter((b) => sp.green[b.n]).length / beds.length;
      this.wet[g] = ease(this.wet[g], rain * (1 - open), WET_FILL * dt, WET_DRAIN * (1 + 2 * open) * dt);
    });
    // Raindrops on the water in the wadi.
    if (rain > 0.05 && this.wadiFill > 0.12 && this.k.rings.length < 70 && Math.random() < rain * 0.3) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.7 * this.wadiFill;
      this.k.rings.push({ x: SPONGE_WADI[0] + Math.cos(a) * SPONGE_WADI_R.rx * r, y: SPONGE_WADI[1] + 4 + Math.sin(a) * SPONGE_WADI_R.ry * r, t0: this.k.time, big: 0.6 });
    }
    // The job is done and Bo has said so: here comes the rain, to show what it does now.
    if (!sp.shower && this.k.wx && !this.k.dialog && this.k.jobOf('sponge') >= 0 && this.k.guard('sponge') >= 1) {
      sp.shower = true;
      // The tools are not needed any more: they go back to their own places, so your hands are free for the next job.
      if (toolOf(this.k.s.carry)) this.k.s.carry = null;
      if (this.k.s.dropped) this.k.s.dropped = this.k.s.dropped.filter((d) => d.isle !== this.k.isleIndex || !toolOf(d.carry));
      if (this.k.wx !== 'rain' && this.k.wx !== 'storm') this.k.setWeather('rain');
      this.k.note(this.text.hints.shower);
      this.k.toast!.until = this.k.time + 5;
      this.k.save();
    }
  }

  // ---------- testing ----------

  debugJob(to: number) {
    this.k.resetPart(this.sv, fresh(to > this.k.jobOf('sponge')));
    // The tools go back to their own places.
    if (this.k.s.dropped) this.k.s.dropped = this.k.s.dropped.filter((d) => d.isle !== this.k.isleIndex || !toolOf(d.carry));
    this.at = -1;
    this.wadiFill = 0;
    this.wet = this.wet.map(() => 0);
    this.grew.clear();
    this.k.save();
  }

  // ---------- drawing ----------

  /** The plants of a bed: where each stands and which it is. Always the same for the same bed. */
  private plantsOf(n: number): { x: number; y: number; art: string }[] {
    const { bed } = BEDS[n];
    const [x, y] = bed.at;
    const wide = bed.rx > 30;
    const spots: [number, number][] = wide ? [[-0.56, -0.1], [0, -0.42], [0.56, -0.05], [-0.2, 0.5], [0.3, 0.46]] : [[-0.34, -0.36], [0.36, -0.1], [-0.2, 0.5]];
    return spots.map(([dx, dy], k) => ({ x: x + dx * bed.rx, y: y + dy * bed.ry, art: SPONGE_PLANTS[(n * 2 + k * 5 + Math.floor(rnd(n * 7 + k) * 3)) % SPONGE_PLANTS.length] }));
  }

  /** Under the base's water: a puddle on the square lies over the beds. */
  drawUnder(inView: InView, pulse: number) {
    this.flat(inView, pulse);
  }

  private flat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    const ctx = this.k.ctx;
    const sp = this.sv;
    const h = this.k.coping();
    const t = this.k.time;
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    const stone = tone(STONE);
    const soil = tone(SOIL);
    const green = tone(GREEN);
    const rain = this.k.levels().rain;
    const busy = this.k.task() === 'sponge' && sp.test;
    const hold = this.holds();
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /** Paving: the joints between the tiles, inside an oval. Grass comes up in them where the place is done. */
    const joints = (x: number, y: number, rx: number, ry: number, grown: number) => {
      ctx.save();
      ellipse(ctx, x, y, rx, ry);
      ctx.clip();
      ctx.strokeStyle = grown > 0 ? mix(mix(stone, INK, 0.16), green, 0.8 * grown) : mix(stone, INK, 0.16);
      ctx.lineWidth = 1.6 + grown;
      ctx.beginPath();
      for (let gx = Math.ceil((x - rx) / 26) * 26; gx < x + rx; gx += 26) {
        ctx.moveTo(gx, y - ry);
        ctx.lineTo(gx, y + ry);
      }
      for (let gy = Math.ceil((y - ry) / 17) * 17; gy < y + ry; gy += 17) {
        ctx.moveTo(x - rx, gy);
        ctx.lineTo(x + rx, gy);
      }
      ctx.stroke();
      ctx.restore();
    };

    // The gardens: paved from fence to fence at first, with a path of tiles to the door that stays.
    SPONGE_GARDENS.forEach(([x, y], g) => {
      if (!inView(x, y, 90)) return;
      const { rx, ry } = SPONGE_GARDEN_R;
      ctx.fillStyle = mix(stone, INK, 0.3);
      ellipse(ctx, x, y + 2, rx + 4, ry + 3);
      ctx.fill();
      ctx.fillStyle = stone;
      ellipse(ctx, x, y, rx, ry);
      ctx.fill();
      joints(x, y, rx, ry, this.gardenDone(g) ? 1 : 0);
    });

    // The beds, in the square and in the gardens.
    BEDS.forEach(({ bed, place }, n) => {
      const [x, y] = bed.at;
      if (!inView(x, y, 60)) return;
      const tiles = sp.beds[n];
      const op = this.bedOp(n);
      if (tiles === PAVED) {
        if (place === 0) joints(x, y, bed.rx, bed.ry, 0);
        // The chalk line around the tiles that are to come out.
        if (busy && op) {
          ctx.setLineDash([7, 7]);
          ctx.strokeStyle = `rgba(255,255,255,${0.75 + 0.2 * pulse})`;
          ctx.lineWidth = 2.5;
          ellipse(ctx, x, y, bed.rx - 2, bed.ry - 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else {
        // Open soil: a dark edge where the tiles were, the earth, and a few furrows.
        ctx.fillStyle = mix(soil, INK, 0.38);
        ellipse(ctx, x, y, bed.rx, bed.ry);
        ctx.fill();
        ctx.fillStyle = soil;
        ellipse(ctx, x, y + 2, bed.rx - 2.5, bed.ry - 3);
        ctx.fill();
        if (sp.green[n]) {
          // Planted: green between the plants. It pops up after the plants landed.
          const since = this.grew.get(`bed${n}`);
          const q = since === undefined ? 1 : clamp((t - since) * 2.4);
          ctx.fillStyle = green;
          ellipse(ctx, x, y + 2, (bed.rx - 6) * q, (bed.ry - 5) * q);
          ctx.fill();
          ctx.fillStyle = mix(green, '#ffffff', 0.22);
          ellipse(ctx, x - bed.rx * 0.2, y - bed.ry * 0.15, (bed.rx - 6) * 0.5 * q, (bed.ry - 5) * 0.45 * q);
          ctx.fill();
          // In the rain: drops sink into the ground here, one after another.
          if (rain > 0.05) {
            for (let k = 0; k < 3; k++) {
              const ph = (t * 0.9 + rnd(n * 11 + k)) % 1;
              ctx.fillStyle = `rgba(52,110,170,${0.55 * rain * (1 - ph)})`;
              ellipse(ctx, x + (rnd(n * 5 + k * 3) - 0.5) * bed.rx * 1.1, y + (rnd(n * 9 + k) - 0.5) * bed.ry * 0.9, 5 * (1 - ph) + 1, 2.4 * (1 - ph) + 0.5);
              ctx.fill();
            }
          }
        } else {
          ctx.strokeStyle = mix(soil, INK, 0.25);
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (const [dx, dy] of [[-0.4, -0.2], [0.1, 0.25], [0.35, -0.3]]) {
            ctx.moveTo(x + dx * bed.rx - 7, y + dy * bed.ry + 2);
            ctx.lineTo(x + dx * bed.rx + 7, y + dy * bed.ry + 2);
          }
          ctx.stroke();
        }
      }
      // The bed your tool is for lights up.
      if (busy && op && hold === OP_TOOL[op]) {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 3.5;
        ellipse(ctx, x, y, bed.rx + 3 + pulse * 3, bed.ry + 2 + pulse * 1.5);
        ctx.stroke();
      }
    });

    // The gardens' own puddles: on paving the rain stays, as on the square.
    SPONGE_GARDENS.forEach(([x, y], g) => {
      const wet = this.wet[g];
      if (wet < 0.03 || !inView(x, y, 90)) return;
      const k = Math.sqrt(wet);
      const pond = tone(this.k.g.theme.pond);
      ctx.globalAlpha = 0.55 + 0.3 * wet;
      ctx.fillStyle = mix(pond, '#2f4f6e', 0.3);
      ellipse(ctx, x, y + 5, SPONGE_GARDEN_R.rx * 0.82 * k + 3, SPONGE_GARDEN_R.ry * 0.7 * k + 2);
      ctx.fill();
      ctx.fillStyle = pond;
      ellipse(ctx, x, y + 3, SPONGE_GARDEN_R.rx * 0.82 * k, SPONGE_GARDEN_R.ry * 0.7 * k);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    this.wadiFlat(inView, pulse, busy && hold === 'spade');
    ctx.restore();
  }

  /** The wadi: a rope around the place where it comes, then part by part a dip; green once it is whole, with water in it when it rains. */
  private wadiFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number, lit: boolean) {
    const ctx = this.k.ctx;
    const sp = this.sv;
    const [wx, wy] = SPONGE_WADI;
    if (!inView(wx, wy, 100)) return;
    const h = this.k.coping();
    const t = this.k.time;
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    const whole = this.wadiDug();
    const any = sp.wadi.some(Boolean);
    if (!whole && this.k.reachedTask('sponge')) {
      ctx.setLineDash([9, 8]);
      ctx.strokeStyle = lit ? `rgba(255,255,255,${0.6 + pulse * 0.35})` : 'rgba(255,255,255,0.6)';
      ctx.lineWidth = lit ? 3.5 : 2.5;
      ellipse(ctx, wx, wy, SPONGE_WADI_R.rx, SPONGE_WADI_R.ry);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (!any) return;
    const parts = SPONGE_WADI_PARTS.map(([x, y], i) => {
      const since = this.grew.get(`wadi${i}`);
      const q = !sp.wadi[i] ? 0 : since === undefined ? 1 : clamp((t - since) * 3);
      return { x, y, rx: WADI_PART_RX * q, ry: SPONGE_WADI_R.ry * WADI_PART_RY[i] * q };
    }).filter((p) => p.rx > 0.5);
    const all = (grow: number, dy: number, squeeze = 1) => {
      ctx.beginPath();
      for (const p of parts) {
        ctx.moveTo(p.x + (p.rx + grow) * squeeze, p.y + dy);
        ctx.ellipse(p.x, p.y + dy, Math.max(0.1, (p.rx + grow) * squeeze), Math.max(0.1, (p.ry + grow) * squeeze), 0, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    // Earth while it is being dug, grass once it is whole: a dark rim, the slope, and the lighter bottom.
    const ground = whole ? tone(GREEN) : tone(SOIL);
    ctx.fillStyle = mix(ground, INK, 0.42);
    all(2, -1);
    ctx.fillStyle = mix(ground, INK, 0.16);
    all(-1, 2);
    ctx.fillStyle = mix(ground, '#ffffff', whole ? 0.1 : 0.06);
    all(-1, 7, 0.72);
    // Water: as much as the rain brought and the ground has not taken yet.
    const fill = this.wadiFill;
    if (fill > 0.03) {
      const k = 0.3 + 0.62 * Math.sqrt(fill);
      const pond = tone(this.k.g.theme.pond);
      ctx.globalAlpha = 0.6 + 0.3 * fill;
      ctx.fillStyle = mix(pond, '#2f4f6e', 0.3);
      all(1, 6, k);
      ctx.fillStyle = pond;
      all(-1, 5, k);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.3 + 0.3 * h})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(wx - 12 + Math.sin(t * 1.3) * 3, wy + 3, SPONGE_WADI_R.rx * 0.3 * k, SPONGE_WADI_R.ry * 0.3 * k, 0, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }
  }

  drawThings(add: Add, _seeThrough: SeeThrough, _pulse: number) {
    const sp = this.sv;
    const t = this.k.time;
    const reached = this.k.reachedTask('sponge');
    this.k.drawThing(add, 'sponge-test', 'gietproef', SPONGE_TEST, TEST_H, reached && sp.test);
    // The container fills up with every wheelbarrow.
    const [hx, hy] = SPONGE_HEAP;
    add(hx, hy, () => {
      const w = this.k.wob('sponge-heap');
      this.k.sprite(this.skipArt(), hx, hy, HEAP_H, { rot: w.rot, lift: w.lift, scale: w.scale });
    });
    // The tools that stand at their own place.
    for (const tool of TOOLS) {
      if (tool === 'plants') continue;
      const where = this.toolAt(tool);
      if (!where.home) continue;
      const [x, y] = where.at;
      add(x, y, () => {
        const w = this.k.wob(`sponge-tool-${tool}`);
        this.k.sprite(this.toolArt(tool), x, y, SPONGE_TOOLS[tool].tall, { rot: w.rot, lift: w.lift, scale: w.scale });
      });
    }
    // The trays of plants that wait in their row.
    this.traySpots().forEach(({ at: [x, y] }) => add(x, y, () => this.k.sprite('plantenkrat', x, y, TRAY_H)));
    BEDS.forEach(({ bed }, n) => {
      const [x, y] = bed.at;
      // Loose tiles lie on their bed until the wheelbarrow comes.
      if (sp.beds[n] === LOOSE) {
        const since = this.grew.get(`stack${n}`);
        add(x, y + 6, () => this.k.sprite('tegelstapel', x, y + 8, STACK_H, { scale: since === undefined ? 1 : this.k.pop(since, 3) }));
      }
      if (!sp.green[n]) return;
      const since = this.grew.get(`bed${n}`);
      this.plantsOf(n).forEach((plant, k) => {
        const from = since === undefined ? undefined : since + k * 0.07;
        if (from !== undefined && from > t) return;
        add(plant.x, plant.y, () =>
          this.k.sprite(plant.art, plant.x, plant.y, plantH(plant.art, 40) * 0.82, { scale: from === undefined ? 1 : this.k.pop(from), rot: Math.sin(t * 1.5 + plant.x) * 0.05, shadow: false }),
        );
      });
    });
  }
}

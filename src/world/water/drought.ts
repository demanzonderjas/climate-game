import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import { ellipse, INK } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { clamp, ease, mix, rnd, type Levels } from '../waterland';
import type { Add, InView, JobCard, SeeThrough, Target, WaterFeature, WaterKit } from './feature';
import {
  DROUGHT_ART, DROUGHT_BED, DROUGHT_BED_H, DROUGHT_DAYS, DROUGHT_DRAIN, DROUGHT_GATE_H, DROUGHT_REED_H, DROUGHT_REEDS, DROUGHT_ROUNDS, DROUGHT_TANK,
  DROUGHT_TANK_H, DROUGHT_THINGS, DROUGHT_WEIRS, DROUGHT_WHEEL_H, type DroughtWeir,
} from './droughtMap';
import type { DroughtText } from './droughtText';
import { W_MARSH } from './spread';

// Job 9: a dry summer: the weirs, the wet marsh, the water tank sums. See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('drought'),
// its ops are 'drought.x', and it reaches the game through its kit `k`. The engine has it as `drought`.
//
// When the job begins a dry, hot spell comes: the ditches run low and the fields crack (the base draws that).
//  - The weirs. Three weirs stand in the small ditches around the polder's fields, open since long ago. At
//    each one you set the weirs of the level puzzle (DroughtPuzzle.tsx, a round harder every time); the weir
//    in the ditch then goes down and holds its water: the ditches stay fuller with every weir.
//  - The marsh. It has dried out: the pond has shrunk to a puddle in the mud, the peat is pale and cracked and
//    has sunk, and what was stored in it goes up in grey wisps. You carry reeds from the reed bed to five
//    places around the pond and close the drain that lets the marsh's water run off. It gets wet again.
//  - The water tank at Sami's weather station: the sums in litres for a day at home (DroughtTank.tsx).
// The three can be done in any order.
//
// For the storm drill (engine.drill): `weirsSet`, `weirsOpen`, `setWeirs`.

/**
 * What is saved (the part 'drought'). `weirs`: which weirs are set. `open`: the set weirs stand open for now, to
 * let a storm's water out. `reeds`: which places in the marsh have their reed. `drain`: the marsh's drain is
 * closed. `days`: how many days of the water tank sums are done.
 */
type DroughtSave = { weirs: boolean[]; open: boolean; reeds: boolean[]; drain: boolean; days: number };
const droughtFresh = (done = false): DroughtSave => ({
  weirs: DROUGHT_WEIRS.map(() => done),
  open: false,
  reeds: DROUGHT_REEDS.map(() => done),
  drain: done,
  days: done ? DROUGHT_DAYS : 0,
});

/** What the weir puzzle needs: which round (0 the easiest), whether the youngest play, and whether it was done before. */
export type DroughtWeirsSpec = { round: number; young: boolean; again: boolean };
/** What the water tank sums need: which day to begin at, how old the player is (0 for six to 4 for ten), and whether all days were done before. */
export type DroughtBudgetSpec = { day: number; grade: number; again: boolean };

/** What a reed in your hands is called in the save. */
const REED_TAG = 'drought:-1:reed';
/** The marsh: its patch of ground and its pond (src/world/isles/water.ts), as this job draws over them. */
const MARSH = W_MARSH;
/** How fast a weir's board goes down and up, the marsh gets wet and dries (per second). */
const BOARD_SPEED = 0.9;
const WET_SPEED = 0.22;
/** How much of the ditches the three weirs keep full together, whatever the weather. */
const HELD = 0.46;
/** A storm with the weirs open: the ditches run off into the canal, and stand this much lower than brim-full. */
const OPEN_FROM = 0.62;
const OPEN_KEEPS = 0.45;
/** How wide the ring around a place to plant is. */
const SPOT_RX = 26;

const dist = (ax: number, ay: number, bx: number, by: number) => Math.hypot(ax - bx, ay - by);

export class DroughtFeature implements WaterFeature {
  protected text: DroughtText;
  private sv: DroughtSave;
  /** The weir whose wheel you stand at (the puzzle is open for it). */
  private at = 0;
  /** How far down each weir's board is (0 up and open, 1 down and holding), and how wet the marsh looks (0-1; -1: not known yet). */
  private boards: number[];
  private wet = -1;
  /** The dry spell was called up on this visit; until when the water hurries to follow it. */
  private spell = false;
  private rush = -9;
  /** When the drain's board went down. */
  private shutAt = -9;

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.drought;
    this.k.load(DROUGHT_ART);
    this.sv = this.k.part('drought', droughtFresh());
    // A save from a map with other weirs or other places for the reeds.
    const sv = this.sv;
    sv.weirs = DROUGHT_WEIRS.map((_, i) => !!sv.weirs[i]);
    sv.reeds = DROUGHT_REEDS.map((_, i) => !!sv.reeds[i]);
    this.boards = sv.weirs.map((set) => (set && !sv.open ? 1 : 0));
  }

  // ---------- for the storm drill ----------

  /** All the weirs of the polder are set (the puzzle is done at each of them). */
  weirsSet(): boolean {
    return this.sv.weirs.every(Boolean);
  }

  /** The weirs stand open: they let the water out instead of holding it. (Weirs that were never set are open too.) */
  weirsOpen(): boolean {
    return this.sv.open || !this.sv.weirs.some(Boolean);
  }

  /** Opens the weirs that are set (before a storm: the water has to get out), or lets them hold water again (for a dry spell). */
  setWeirs(open: boolean) {
    const sv = this.sv;
    if (sv.open === open) return;
    sv.open = open;
    DROUGHT_WEIRS.forEach((w, i) => {
      if (!sv.weirs[i]) return;
      this.k.poked.set(`drought-wheel-${i}`, { t0: this.k.time, how: 'shake' });
      this.k.sfx('ratchet', w.at[0], w.at[1], 700, { vol: 0.6 });
    });
    this.k.save();
  }

  // ---------- where everything is ----------

  /** How many weirs are set, reeds planted. */
  private count(list: boolean[]): number {
    return list.filter(Boolean).length;
  }

  private holds(): boolean {
    const c = this.k.carried();
    return c?.kind === 'drought' && c.id === 'reed';
  }

  /** How wet the marsh should be (0-1): half of it is the drain, half the reeds that hold the water. */
  private marsh(): number {
    const sv = this.sv;
    return (sv.drain ? 0.5 : 0) + 0.5 * (this.count(sv.reeds) / sv.reeds.length);
  }

  /** How dry the marsh looks now (0-1): a marsh that cannot hold its water dries out in any weather, and worst in a hot spell. */
  private dryLook(): number {
    const wet = this.wet < 0 ? this.marsh() : this.wet;
    return (1 - wet) * (0.55 + 0.45 * clamp(this.k.levels().dry * 1.4));
  }

  private nearest(points: P[]): P | null {
    let best: P | null = null;
    for (const p of points) if (!best || dist(this.k.p.x, this.k.p.y, p[0], p[1]) < dist(this.k.p.x, this.k.p.y, best[0], best[1])) best = p;
    return best;
  }

  // ---------- the weather and the water ----------

  /**
   * The weirs hold water in the ditches, however dry it is: each one that is set a part of it. Open (for a
   * storm) they hold nothing, and the ditches run off into the canal instead of standing brim-full.
   */
  wanted(want: Levels) {
    const sv = this.sv;
    const set = this.count(sv.weirs) / sv.weirs.length;
    if (!sv.open) want.ditch = Math.max(want.ditch, HELD * set);
    else if (want.ditch > OPEN_FROM) want.ditch = OPEN_FROM + (want.ditch - OPEN_FROM) * (1 - (1 - OPEN_KEEPS) * set);
  }

  prepare() {
    // The dry spell: it comes when the job begins, and again on a later visit as long as the weirs are not set.
    const mine = this.k.task() === 'drought';
    if (!mine) this.spell = false;
    else if (!this.spell && !this.weirsSet()) {
      this.spell = true;
      if (this.k.wx !== 'heat') {
        const arriving = this.k.lv === null;
        this.k.setWeather('heat', !arriving);
        if (!arriving) this.rush = this.k.time + 12;
      }
    }
  }

  ambient(dt: number) {
    const sv = this.sv;
    const mine = this.k.task() === 'drought';
    // Called up in the middle of a visit, the spell does its work quickly: you should not have to wait for it.
    if (this.k.lv && this.k.time < this.rush && this.k.wx === 'heat') {
      const want = this.k.wanted();
      this.k.lv.ditch = ease(this.k.lv.ditch, want.ditch, 0, 0.07 * dt);
      this.k.lv.dry = ease(this.k.lv.dry, want.dry, 0.12 * dt, 0);
    }
    this.boards = this.boards.map((b, i) => ease(b, sv.weirs[i] && !sv.open ? 1 : 0, BOARD_SPEED * dt, BOARD_SPEED * dt));
    const marsh = this.marsh();
    this.wet = this.wet < 0 ? marsh : ease(this.wet, marsh, WET_SPEED * dt, WET_SPEED * dt);
    // The first time you come to the dry marsh: a word about what you see.
    if (mine && marsh < 1 && !this.k.told.has('drought-marsh') && !this.k.dialog && !this.k.punting && dist(this.k.p.x, this.k.p.y, MARSH.x, MARSH.y + 60) < 250) {
      this.k.told.add('drought-marsh');
      this.k.note(this.text.hints.marshDry);
    }
  }

  // ---------- what you can do ----------

  solids(): Circle[] {
    return this.k.punting ? [] : this.k.solidsOf(DROUGHT_THINGS);
  }

  offers(offer: Offer) {
    if (!this.k.reachedTask('drought')) return;
    const L = this.text.labels;
    const sv = this.sv;
    const holds = this.holds();
    DROUGHT_WEIRS.forEach((w, i) => this.k.offerIsle(offer, w.wheel[0], w.wheel[1], 64, 'drought.weir', sv.weirs[i] ? L.weirAgain : L.weir, 'handwiel', DROUGHT_WHEEL_H, { i }));
    // The reeds: from the reed bed to the places around the pond, one at a time.
    const left = sv.reeds.length - this.count(sv.reeds);
    // With a reed in your hands the bed still answers: it says where that one goes (see act).
    if (left > 0) this.k.offerIsle(offer, DROUGHT_BED[0], DROUGHT_BED[1], 76, 'drought.take', L.take, 'riet', DROUGHT_BED_H);
    if (holds) DROUGHT_REEDS.forEach(([x, y], i) => !sv.reeds[i] && this.k.offerIsle(offer, x, y, 62, 'drought.plant', L.plant, 'riet', 30, { i }));
    const [gx, gy] = DROUGHT_DRAIN.gate;
    if (!sv.drain) this.k.offerIsle(offer, gx, gy, 62, 'drought.drain', L.drain, 'handwiel', DROUGHT_GATE_H);
    const [tx, ty] = DROUGHT_TANK;
    this.k.offerIsle(offer, tx, ty, 92, 'drought.tank', sv.days >= DROUGHT_DAYS ? L.tankAgain : L.tank, 'watertank', DROUGHT_TANK_H, { pic: { art: 'watertank', h: DROUGHT_TANK_H } });
  }

  /** Reed from the bed gets a sum first now and then (see Engine.sumGate). */
  pickupArt(a: Inter): string | null | undefined {
    if (a.isle?.op !== 'drought.take') return undefined;
    return this.k.s.carry ? null : 'riet';
  }

  act(a: Inter): boolean {
    if (!a.isle!.op.startsWith('drought.')) return false;
    this.doAct(a);
    return true;
  }

  private doAct(a: Inter) {
    const act = a.isle!;
    const sv = this.sv;
    const H = this.text.hints;
    switch (act.op) {
      case 'drought.weir': {
        const i = act.i ?? 0;
        const [x, y] = DROUGHT_WEIRS[i].wheel;
        this.k.face(x, y);
        this.at = i;
        this.k.poked.set(`drought-wheel-${i}`, { t0: this.k.time, how: 'shake' });
        return this.k.openScreen('drought.weirs');
      }
      case 'drought.take': {
        const [x, y] = DROUGHT_BED;
        this.k.face(x, y);
        if (this.holds()) return this.k.hint(H.already);
        if (this.k.s.carry) return this.k.hint(this.k.handsFull());
        this.k.poked.set('drought-bed', { t0: this.k.time, how: 'shake' });
        this.k.pickUp({ kind: 'thing', art: 'riet', tag: REED_TAG }, x, y - 30);
        play('rustle');
        this.k.note(H.toSpot);
        return;
      }
      case 'drought.plant': {
        const i = act.i ?? 0;
        if (sv.reeds[i] || !this.holds()) return;
        const [x, y] = DROUGHT_REEDS[i];
        this.k.face(x, y);
        this.k.putDown(`drought-reed-${i}`, x, y, () => {
          sv.reeds[i] = true;
          // Into the wet earth, and it stands.
          play('squish');
          play('grow', { at: 0.15 });
          this.k.burst(x, y - 12, 8, '#8fd46a');
          this.k.poked.set(`drought-reed-${i}`, { t0: this.k.time, how: 'hop' });
          const left = sv.reeds.length - this.count(sv.reeds);
          if (left) this.k.note(fmt(H.planted, { n: left }));
          else {
            this.tidy();
            this.k.note(sv.drain ? H.marshWet : H.reedsDone);
          }
          if (!this.k.score('drought', x, y - DROUGHT_REED_H)) this.k.save();
        });
        return;
      }
      case 'drought.drain': {
        if (sv.drain) return;
        const [x, y] = DROUGHT_DRAIN.gate;
        this.k.face(x, y);
        sv.drain = true;
        this.shutAt = this.k.time;
        // The wheel, the board going down, and the trickle that stops.
        play('ratchet');
        play('thump', { at: 0.55 });
        play('gurgle', { at: 0.6, vol: 0.6 });
        this.k.poked.set('drought-gate', { t0: this.k.time, how: 'shake' });
        this.k.note(this.count(sv.reeds) === sv.reeds.length ? H.marshWet : H.drainShut);
        if (!this.k.score('drought', x, y - DROUGHT_GATE_H)) this.k.save();
        return;
      }
      case 'drought.tank': {
        const [x, y] = DROUGHT_TANK;
        this.k.face(x, y);
        this.k.poked.set('drought-tank', { t0: this.k.time, how: 'bounce' });
        return this.k.openScreen('drought.budget');
      }
      default:
        return;
    }
  }

  /** Reeds that were put down somewhere and never planted go back to the reed bed once every place has one. */
  private tidy() {
    const s = this.k.s;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.k.isleIndex && d.carry.kind === 'thing' && d.carry.tag === REED_TAG));
    if (this.holds()) s.carry = null;
  }

  // ---------- the learning screens ----------

  /** The weir puzzle: a weir that is not set yet gets the next round, a set one its own round again. */
  weirsSpec(): DroughtWeirsSpec {
    const sv = this.sv;
    const again = sv.weirs[this.at];
    const round = again ? this.at : this.count(sv.weirs);
    return { round: Math.min(DROUGHT_ROUNDS - 1, round), young: grade() <= 1, again };
  }

  /** The weir puzzle closed: `ok` when every field had its water. The weir you stood at goes down and holds its water. */
  weirsDone(ok: boolean) {
    const sv = this.sv;
    const i = this.at;
    const w = DROUGHT_WEIRS[i];
    this.k.poked.set(`drought-wheel-${i}`, { t0: this.k.time, how: 'shake' });
    if (!ok || sv.weirs[i]) return;
    sv.weirs[i] = true;
    // A dry spell is what the weirs are for: they hold again, should they have stood open.
    sv.open = false;
    play('ratchet');
    play('thump', { at: 0.9 });
    const H = this.text.hints;
    const left = sv.weirs.length - this.count(sv.weirs);
    this.k.note(left ? fmt(H.weirSet, { n: left }) : H.weirsDone);
    if (!this.k.score('drought', w.wheel[0], w.wheel[1] - DROUGHT_WHEEL_H)) this.k.save();
  }

  budgetSpec(): DroughtBudgetSpec {
    const again = this.sv.days >= DROUGHT_DAYS;
    return { day: again ? 0 : this.sv.days, grade: grade(), again };
  }

  /** The water tank sums closed: `days` is how many days are done now. */
  budgetDone(days: number) {
    const sv = this.sv;
    const [x, y] = DROUGHT_TANK;
    this.k.poked.set('drought-tank', { t0: this.k.time, how: 'bounce' });
    let changed = false;
    while (sv.days < Math.min(days, DROUGHT_DAYS)) {
      sv.days += 1;
      changed = true;
      this.k.score('drought', x, y - DROUGHT_TANK_H);
    }
    if (changed) this.k.save();
  }

  // ---------- the job card and the arrow ----------

  job(base: JobCard): JobCard | undefined {
    if (this.k.task() !== 'drought' || this.k.s.carry?.kind === 'seed') return undefined;
    const text = this.text.job.steps;
    const sv = this.sv;
    const step = (k: number, n: number, of: number) => ({ text: fmt(text[k] ?? '', { n, of }), done: n >= of });
    return {
      ...base,
      steps: [
        step(0, this.count(sv.weirs), sv.weirs.length),
        step(1, this.count(sv.reeds), sv.reeds.length),
        step(2, sv.drain ? 1 : 0, 1),
        step(3, sv.days, DROUGHT_DAYS),
      ],
    };
  }

  target(): Target | null | undefined {
    if (this.k.task() !== 'drought' || this.k.s.carry?.kind === 'seed') return undefined;
    const sv = this.sv;
    const at = (p: P | null, h: number) => (p ? { x: p[0], y: p[1], h } : null);
    // A reed in your hands goes to the nearest place that waits for one.
    if (this.holds()) return at(this.nearest(DROUGHT_REEDS.filter((_, i) => !sv.reeds[i])), 36);
    // With something else in your hands the arrow has nothing to say: put it down first.
    if (this.k.s.carry) return null;
    if (!this.weirsSet()) return at(this.nearest(DROUGHT_WEIRS.filter((_, i) => !sv.weirs[i]).map((w) => w.wheel)), DROUGHT_WHEEL_H);
    if (this.count(sv.reeds) < sv.reeds.length) return at(DROUGHT_BED, DROUGHT_BED_H);
    if (!sv.drain) return at(DROUGHT_DRAIN.gate, DROUGHT_GATE_H);
    if (sv.days < DROUGHT_DAYS) return at(DROUGHT_TANK, DROUGHT_TANK_H);
    return null;
  }

  // ---------- testing ----------

  debugJob(to: number) {
    this.k.resetPart(this.sv, droughtFresh(to > this.k.jobOf('drought')));
    const sv = this.sv;
    const s = this.k.s;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.k.isleIndex && d.carry.kind === 'thing' && d.carry.tag === REED_TAG));
    this.boards = sv.weirs.map((set) => (set ? 1 : 0));
    this.wet = -1;
    this.spell = false;
    this.rush = -9;
    this.k.told.delete('drought-marsh');
    this.k.save();
  }

  // ---------- drawing ----------

  /** The colour of the water in the ditches now (as the base draws it). */
  private water(): string {
    const th = this.k.g.theme;
    const h = Math.min(1, this.k.shown / 100);
    return mix(mix(th.pond[0], th.pond[1], h), '#8a8468', 0.24 * clamp((this.k.levels().river - 0.6) / 0.4));
  }

  drawFlat(inView: InView, pulse: number) {
    const ctx = this.k.ctx;
    const water = this.water();
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';

    // Behind a weir that is down the ditch stands full, thinning out further back.
    const wide = this.k.wd.ditchHalf * 2 - 4;
    DROUGHT_WEIRS.forEach((w, i) => {
      const down = this.boards[i];
      const [x, y] = w.at;
      if (down < 0.03 || !inView(x, y, 220)) return;
      const full = wide * (0.5 + 0.34 * down);
      // Nothing to add when the weather filled the ditch higher than the weir holds it.
      if (full <= wide * clamp(this.k.levels().ditch) + 0.5) return;
      const [bx, by] = w.back;
      const len = dist(x, y, bx, by) || 1;
      const [ux, uy] = [(bx - x) / len, (by - y) / len];
      const far = Math.min(len, 190);
      const fade = ctx.createLinearGradient(x, y, x + ux * far, y + uy * far);
      fade.addColorStop(0, water);
      fade.addColorStop(0.55, water);
      fade.addColorStop(1, `${water}00`);
      ctx.strokeStyle = fade;
      ctx.lineCap = 'butt';
      ctx.lineWidth = full;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ux * far, y + uy * far);
      ctx.stroke();
    });

    if (inView(MARSH.x, MARSH.y, MARSH.rx + 60)) this.drawMarsh(water, pulse);
    ctx.restore();
  }

  /** The marsh: dried out, pale, cracked and sunk; or wet again, with water standing between the reeds. And its drain. */
  private drawMarsh(water: string, pulse: number) {
    const ctx = this.k.ctx;
    const t = this.k.time;
    const sv = this.sv;
    const th = this.k.g.theme;
    const h = Math.min(1, this.k.shown / 100);
    const dry = this.dryLook();
    const wet = clamp(this.wet);
    const pond = this.k.g.ponds[0];

    ctx.save();
    ellipse(ctx, MARSH.x, MARSH.y, MARSH.rx, MARSH.ry);
    ctx.clip();
    if (dry > 0.02) {
      // Dried peat: pale, and lower than the land around it (a shadow under its northern rim).
      ctx.fillStyle = `rgba(206,186,140,${0.62 * dry})`;
      ctx.fillRect(MARSH.x - MARSH.rx, MARSH.y - MARSH.ry, MARSH.rx * 2, MARSH.ry * 2);
      ctx.strokeStyle = `rgba(74,58,36,${0.3 * dry})`;
      ctx.lineWidth = 16;
      ellipse(ctx, MARSH.x, MARSH.y + 9, MARSH.rx, MARSH.ry);
      ctx.stroke();
      ctx.strokeStyle = `rgba(92,70,42,${0.7 * dry})`;
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = rnd(k + 400) * Math.PI * 2;
        const r = 0.3 + 0.62 * rnd(k + 430);
        let x = MARSH.x + Math.cos(a) * MARSH.rx * r;
        let y = MARSH.y + Math.sin(a) * MARSH.ry * r;
        ctx.moveTo(x, y);
        for (let s = 0; s < 3; s++) {
          x += (rnd(k * 7 + s + 460) - 0.5) * 46;
          y += 6 + rnd(k * 5 + s + 490) * 11;
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
    if (wet > 0.03) {
      // Soaked again: darker and greener, with water standing in the low spots.
      ctx.fillStyle = `rgba(58,138,74,${0.2 * wet})`;
      ctx.fillRect(MARSH.x - MARSH.rx, MARSH.y - MARSH.ry, MARSH.rx * 2, MARSH.ry * 2);
      const spots = [[-196, 26, 30], [-120, 96, 36], [-30, 104, 26], [84, 108, 32], [-150, -84, 26], [10, -112, 30], [150, -100, 26], [206, -6, 22]];
      spots.forEach(([dx, dy, r], k) => {
        const grown = clamp(wet * 1.5 - k * 0.05);
        if (grown < 0.05) return;
        ctx.globalAlpha = 0.85 * grown;
        ctx.fillStyle = mix(mix(th.pond[0], th.pond[1], h), '#2f4f6e', 0.25);
        ellipse(ctx, MARSH.x + dx, MARSH.y + dy + 2, r * grown + 2, r * 0.42 * grown + 2);
        ctx.fill();
        ctx.fillStyle = mix(th.pond[0], th.pond[1], h);
        ellipse(ctx, MARSH.x + dx, MARSH.y + dy, r * grown, r * 0.42 * grown);
        ctx.fill();
        ctx.globalAlpha = grown;
        ctx.strokeStyle = `rgba(255,255,255,${0.3 + 0.3 * h})`;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(MARSH.x + dx - r * 0.2 + Math.sin(t * 1.2 + k) * 2, MARSH.y + dy - 1, r * 0.34 * grown, r * 0.13 * grown, 0, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // The pond: in a marsh that cannot hold its water it shrinks to a puddle in the mud.
    if (pond && dry > 0.02) {
      const mud = mix('#8a7658', '#a58d68', h);
      ctx.globalAlpha = clamp(dry * 1.7);
      ctx.fillStyle = mix(mud, '#5a4630', 0.25);
      ellipse(ctx, pond.x, pond.y, pond.rx + 4, pond.ry + 4);
      ctx.fill();
      ctx.fillStyle = mud;
      ellipse(ctx, pond.x, pond.y, pond.rx - 3, pond.ry - 3);
      ctx.fill();
      // Rings in the mud, where the water stood before.
      ctx.strokeStyle = 'rgba(70,54,34,.3)';
      ctx.lineWidth = 2;
      for (const k of [0.8, 0.62]) {
        ellipse(ctx, pond.x, pond.y + 2, pond.rx * k, pond.ry * k);
        ctx.stroke();
      }
      const left = 1 - 0.62 * clamp(dry * 1.15);
      ctx.fillStyle = mix(mix(th.pond[0], th.pond[1], h), '#7d8a78', 0.3 * dry);
      ellipse(ctx, pond.x + 8, pond.y + 5, pond.rx * left, pond.ry * left);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.3 + 0.3 * h})`;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(pond.x - 18 * left + Math.sin(t) * 3, pond.y - 6 * left + 5, pond.rx * 0.2 * left, pond.ry * 0.2 * left, 0, Math.PI * 1.1, Math.PI * 1.7);
      ctx.stroke();
    }

    // The drain: a little trench from the pond to the pool of the Moerasvaart. Open, the marsh's water runs
    // off through it; closed, the water stands still behind the board and the trench beyond it lies dry.
    const line = DROUGHT_DRAIN.line;
    const trace = (from: number, to: number) => {
      ctx.beginPath();
      line.slice(from, to + 1).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    };
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    for (const [width, colour] of [[18, tone(th.grassEdge)], [12, mix('#857861', '#a58d68', h)]] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      trace(0, line.length - 1);
      ctx.stroke();
    }
    ctx.strokeStyle = water;
    if (sv.drain) {
      // Still water behind the board, as high as the marsh is wet.
      ctx.lineWidth = 3 + 6 * wet;
      trace(0, 1);
      ctx.stroke();
    } else {
      ctx.lineWidth = 5;
      trace(0, line.length - 1);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([7, 13]);
      ctx.lineDashOffset = -t * 34;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      trace(0, line.length - 1);
      ctx.stroke();
      ctx.restore();
    }

    // Where the reeds go: a patch of bare peat, with a ring while the job is at hand (brighter with a reed in your hands).
    if (this.k.reachedTask('drought')) {
      const holds = this.holds();
      DROUGHT_REEDS.forEach(([x, y], i) => {
        if (sv.reeds[i] || this.k.landing(`drought-reed-${i}`)) return;
        ctx.fillStyle = 'rgba(96,72,44,.5)';
        ellipse(ctx, x, y, SPOT_RX - 4, 9);
        ctx.fill();
        if (this.k.task() !== 'drought') return;
        ctx.strokeStyle = `rgba(255,255,255,${(holds ? 0.6 : 0.4) + pulse * 0.4})`;
        ctx.lineWidth = holds ? 4 : 3;
        ellipse(ctx, x, y, SPOT_RX + pulse * 3, 11 + pulse * 1.5);
        ctx.stroke();
      });
    }
  }

  drawThings(add: Add, _seeThrough: SeeThrough, _pulse: number) {
    const ctx = this.k.ctx;
    const sv = this.sv;
    const reached = this.k.reachedTask('drought');

    // The weirs: the board and its frame in the ditch, and the wheel on its post on the bank.
    DROUGHT_WEIRS.forEach((w, i) => {
      const [x, y] = w.at;
      const [wx, wy] = w.wheel;
      const down = this.boards[i];
      if (w.tall) add(x, y + 6, () => this.drawWeirFront(w, down));
      else add(x, y + 20, () => this.drawWeirSide(w, down));
      add(wx, wy, () => {
        this.drawWheel(wx, wy, DROUGHT_WHEEL_H, 30, down * Math.PI * 3, `drought-wheel-${i}`);
        // (The tick only while this is the job: in a later job, the storm drill, the wheel may be something still to do.)
        if (this.k.task() === 'drought' && sv.weirs[i]) this.k.drawTick(wx + 20, wy - DROUGHT_WHEEL_H - 2, 0);
      });
    });

    // The marsh: the reed bed, the reeds that stand, and the board in the drain.
    this.k.drawThing(add, 'drought-bed', 'rietbed', DROUGHT_BED, DROUGHT_BED_H, reached && this.count(sv.reeds) === sv.reeds.length);
    DROUGHT_REEDS.forEach((at, i) => {
      if (!sv.reeds[i]) return;
      const [x, y] = at;
      add(x, y, () => {
        const wob = this.k.wob(`drought-reed-${i}`);
        this.k.sprite('riet', x, y, DROUGHT_REED_H, { rot: wob.rot + Math.sin(this.k.time * 1.1 + i * 2) * 0.025, lift: wob.lift, scale: wob.scale });
      });
    });
    const [gx, gy] = DROUGHT_DRAIN.gate;
    add(gx, gy, () => this.drawGate());

    // What a dried-out marsh lets go of: grey wisps rise from the peat. In a wet marsh it stays in the ground.
    const dry = this.dryLook();
    if (dry > 0.25) {
      for (let k = 0; k < 7; k++) {
        const a = rnd(k + 700) * Math.PI * 2;
        const r = 0.35 + 0.5 * rnd(k + 730);
        const x = MARSH.x + Math.cos(a) * MARSH.rx * r;
        const y = MARSH.y + Math.sin(a) * MARSH.ry * r;
        add(x, y, () => {
          const q = (this.k.time * 0.16 + rnd(k + 760)) % 1;
          const alpha = (dry - 0.25) * 0.75 * Math.sin(Math.PI * q);
          ctx.save();
          ctx.fillStyle = `rgba(104,104,108,${alpha})`;
          for (const [dx, dy, size] of [[0, 0, 8], [7, -5, 6], [-6, -7, 5]]) {
            ellipse(ctx, x + dx + Math.sin(this.k.time * 1.3 + k) * 4, y - 12 - q * 56 + dy, size * (0.6 + q), size * (0.6 + q) * 0.8);
            ctx.fill();
          }
          ctx.restore();
        });
      }
    }

    this.k.drawThing(add, 'drought-tank', 'watertank', DROUGHT_TANK, DROUGHT_TANK_H, reached && sv.days >= DROUGHT_DAYS);
  }

  /** A wooden post or beam: a filled shape with a dark outline. */
  private wood(points: P[], colour: string) {
    const ctx = this.k.ctx;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.stroke();
  }

  /** The hand wheel on its post, at (x, y) on the ground: `tall` the whole of it, `size` the wheel, turned by `turn`. */
  private drawWheel(x: number, y: number, tall: number, size: number, turn: number, key: string) {
    const ctx = this.k.ctx;
    const wob = this.k.wob(key);
    const img = this.k.imgs.get('handwiel');
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(20,40,60,.18)';
    ellipse(ctx, x, y, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath();
    ctx.roundRect(x - 4.5, y - (tall - size / 2), 9, tall - size / 2, 2);
    ctx.fill();
    ctx.stroke();
    if (img?.naturalWidth) {
      ctx.translate(x, y - (tall - size / 2));
      ctx.rotate(turn + wob.rot * 6);
      ctx.drawImage(img, -size / 2, -size / 2, size, size);
    }
    ctx.restore();
  }

  /**
   * A weir across a ditch that runs north-south: we look at it from the front. Two posts on the banks, a beam
   * over them that reaches to the wheel's post, and the board between them: hanging under the beam when the
   * weir is open, standing in the water when it is `down`.
   */
  private drawWeirFront(w: DroughtWeir, down: number) {
    const ctx = this.k.ctx;
    const [x, y] = w.at;
    const half = this.k.wd.ditchHalf + 5;
    const top = y - 36;
    const boardTop = top + 5 + 17 * down;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    // The board, of three planks.
    ctx.fillStyle = '#c6935c';
    ctx.beginPath();
    ctx.rect(x - half + 4, boardTop, half * 2 - 8, 19);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const k of [6.5, 12.5]) {
      ctx.moveTo(x - half + 5, boardTop + k);
      ctx.lineTo(x + half - 5, boardTop + k);
    }
    ctx.stroke();
    // Down: the water it holds back pours over its rim in a thin white line.
    if (down > 0.6) {
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (down - 0.6) * 2.5})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = -8; k <= 8; k += 8) {
        const drip = (this.k.time * 1.6 + k * 0.07) % 1;
        ctx.moveTo(x + k, y + 5 + drip * 4);
        ctx.lineTo(x + k, y + 8 + drip * 4);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    for (const px of [x - half, x + half]) this.wood([[px - 4, top], [px + 4, top], [px + 4, y + 5], [px - 4, y + 5]], '#8a5a34');
    // The beam, on to the wheel's post.
    const [wx] = w.wheel;
    const [from, to] = [Math.min(x - half - 6, wx), Math.max(x + half + 6, wx)];
    this.wood([[from, top - 4], [to, top - 4], [to, top + 3], [from, top + 3]], '#a8763f');
    ctx.restore();
  }

  /**
   * A weir across a ditch that runs west-east: we look along it, a little from the side. The near post stands on
   * the south bank, the far one is the wheel's post on the north bank; the board hangs between them over the water.
   */
  private drawWeirSide(w: DroughtWeir, down: number) {
    const ctx = this.k.ctx;
    const [x, y] = w.at;
    const [wx, wy] = w.wheel;
    const near: P = [x - 24, y + 20];
    const tall = 40;
    // Along the frame from the near post (0) to the far one (1).
    const on = (u: number, up: number): P => [near[0] + (wx - near[0]) * u, near[1] + (wy - near[1]) * u - up];
    const lift = 15 * (1 - down);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    // The board, of three planks, over the water between the banks.
    const [a, b] = [0.08, 0.7];
    this.wood([on(a, lift), on(b, lift), on(b, lift + 21), on(a, lift + 21)], '#c6935c');
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const k of [7, 14]) {
      const [p, q] = [on(a, lift + k), on(b, lift + k)];
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
    if (down > 0.6) {
      // The water pours over it, on the side it runs to.
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (down - 0.6) * 2.5})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const u of [0.24, 0.4, 0.56]) {
        const [px, py] = on(u, 0);
        const drip = (this.k.time * 1.6 + u) % 1;
        ctx.moveTo(px + 5 + drip * 5, py + 2);
        ctx.lineTo(px + 9 + drip * 5, py + 2);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    // The beam from post to post, and the near post in front of it.
    this.wood([on(0, tall + 2), on(1, tall + 2), on(1, tall - 7), on(0, tall - 7)], '#a8763f');
    this.wood([[near[0] - 4.5, near[1] - tall - 4], [near[0] + 4.5, near[1] - tall - 4], [near[0] + 4.5, near[1]], [near[0] - 4.5, near[1]]], '#8a5a34');
    ctx.restore();
  }

  /** The board in the marsh's drain, across the trench: up while the drain is open, down once it is closed. */
  private drawGate() {
    const ctx = this.k.ctx;
    const sv = this.sv;
    const [gx, gy] = DROUGHT_DRAIN.gate;
    const [cx, cy] = DROUGHT_DRAIN.line[1];
    const down = sv.drain ? clamp((this.k.time - this.shutAt) / 0.7) : 0;
    const eased = down * down * (3 - 2 * down);
    const far: P = [cx + 6, cy - 12];
    const near: P = [gx - 4, gy];
    const lift = 12 * (1 - eased);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    this.wood([[far[0] - 3.5, far[1] - 24], [far[0] + 3.5, far[1] - 24], [far[0] + 3.5, far[1]], [far[0] - 3.5, far[1]]], '#8a5a34');
    this.wood([[near[0], near[1] - lift - 13], [far[0], far[1] - lift - 13], [far[0], far[1] - lift + 1], [near[0], near[1] - lift + 1]], '#c6935c');
    this.wood([[near[0], near[1] - 26], [far[0], far[1] - 26], [far[0], far[1] - 21], [near[0], near[1] - 21]], '#a8763f');
    ctx.restore();
    this.drawWheel(near[0], near[1], DROUGHT_GATE_H, 22, eased * Math.PI * 3, 'drought-gate');
    if (sv.drain && this.k.reachedTask('drought')) this.k.drawTick(near[0] + 18, near[1] - DROUGHT_GATE_H - 2, 0);
  }
}

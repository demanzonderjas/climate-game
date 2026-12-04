import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { ellipse, INK } from '../draw';
import type { Carry, Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { clamp, rnd } from '../waterland';
import { SpongeEngine } from './sponge';
import { RAIN_ART, RAIN_BARREL_H, RAIN_BARRELS, RAIN_EAVES, RAIN_MAT_COUNT, RAIN_MAT_H, RAIN_MATS, RAIN_SHED, RAIN_SHED_H, RAIN_SHED_R } from './rainMap';
import type { RainText } from './rainText';
import { SPONGE_GARDENS, SPONGE_GARDEN_R } from './spongeMap';

// Job 4: catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved. See docs/waterland-plan.md.
//
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `rain...`, ops 'rain.x', save
// part 'rain'), so the layers never clash.
//
// The job, step by step:
//  1. At three houses the downpipe ends in a drain. At each one the gutter run opens (RainScreens.tsx); when the
//     water runs into the barrel there, a barrel stands at that house and a shower comes to fill it.
//  2. Three sedum mats go from the stack to the roof of the bike shed, one at a time: the roof turns green.
//  3. When all four are in and the barrels are full, a dry spell comes: the gardens dry out.
//  4. Fill the watering can at a barrel (a third of a barrel each time; an empty barrel gives nothing) and
//     water each garden.
//
// Stored water goes on after the job: the barrels fill whenever it rains, the gardens dry out in a long dry
// spell and can be watered again from what was saved.

/**
 * What is saved for this job. `houses`: the gutter is laid there, so its barrel stands. `mats`: how many lie on
 * the shed's roof. `level`: how full each barrel is (0-1). `roofWet`: how much water the green roof holds (0-1).
 * `dry`: the job's dry spell has come. `thirst`: how dry each garden is (0-1). `watered`: which gardens had
 * their water in the job's dry spell. `done`: the watering counted.
 */
type RainSave = { houses: boolean[]; mats: number; level: number[]; roofWet: number; dry: boolean; thirst: number[]; watered: boolean[]; done: boolean };
const freshSave = (): RainSave => ({ houses: [false, false, false], mats: 0, level: [0, 0, 0], roofWet: 0, dry: false, thirst: [0, 0, 0], watered: [false, false, false], done: false });
const fullSave = (): RainSave => ({ houses: [true, true, true], mats: RAIN_MAT_COUNT, level: [1, 1, 1], roofWet: 1, dry: true, thirst: [0, 0, 0], watered: [true, true, true], done: true });

/** What the gutter run needs: which house (0-2, also how hard it is), and whether its gutter was laid before. */
export type GutterSpec = { house: number; again: boolean };

/** What you carry for this job: a sedum mat, or the watering can (it holds water for one garden). */
const MAT_TAG = 'rain:-1:mat';
const CAN_TAG = 'rain:-1:can';
/** One watering can is a third of a barrel. */
const CAN = 1 / 3;
/** How fast a barrel fills in a good shower, and the green roof (per second). */
const BARREL_FILL = 0.13;
const ROOF_FILL = 0.1;
/** From how dry a garden asks for water, and how fast it dries out in the job's dry spell (per second). */
const THIRSTY = 0.55;
const DRY_OUT = 0.3;
/** How long pouring a can over a garden takes, and a mat rolling out over the roof. */
const POUR = 1.5;
const UNROLL = 0.8;
/** How long a shower that was called up is left alone before the dry spell may begin. */
const SHOWER = 9;
/**
 * The roof in the picture of the bike shed (400 dots wide and tall): its low short edge runs from `left` to
 * `front`, `across` is that edge as a step, and `along` is the step from there to the high short edge.
 */
const ROOF = { size: 400, left: [10, 160] as P, front: [155, 240] as P, across: [145, 80] as P, along: [232, -140] as P };
const ZINC = '#aebbc4';
const WATER = '#3aa0e6';

export class RainEngine extends SpongeEngine {
  protected rainText: RainText;
  private rainSv: RainSave;
  /** The house the gutter run is open for. */
  private rainHouse = 0;
  /** When the last mat landed on the roof, and when each barrel was put down (they pop in). */
  private rainUnroll = -9;
  private rainPlaced = [-9, -9, -9];
  /** When a shower was last called up, so it is not asked for again right away. */
  private rainAsked = -99;
  /** The garden that is being watered, and when each one last had water (wet earth is dark for a while). */
  private rainPour: { i: number; t0: number } | null = null;
  private rainWetAt = [-99, -99, -99];
  /** The gardens were said to be dry (once per dry spell). */
  private rainTold = false;
  private rainDripAt = 0;
  /** The first moment of this visit has been (see `rainOn`). */
  private rainBack = false;

  constructor(...args: ConstructorParameters<typeof SpongeEngine>) {
    super(...args);
    this.rainText = this.wt.parts.rain;
    this.load(RAIN_ART);
    this.rainSv = this.part('rain', freshSave());
    // A save in which this job is done already (all islands opened for testing) has everything in place.
    const j = this.jobOf('rain');
    const a = this.active();
    if (j >= 0 && (a < 0 || a > j) && !this.rainSv.done) this.resetPart(this.rainSv, fullSave());
  }

  // ---------- for the other layers ----------

  /** The sedum mats lie on the roof of the bike shed (see RAIN_SHED): it is a green roof now. */
  rainRoofGreen(): boolean {
    return this.rainSv.mats >= RAIN_MAT_COUNT;
  }

  /** How full the rain barrels are together, from 0 to 1 (a house without a barrel counts as empty). */
  rainStored(): number {
    const sv = this.rainSv;
    return sv.level.reduce((sum, v, i) => sum + (sv.houses[i] ? v : 0), 0) / sv.level.length;
  }

  // ---------- what you hold ----------

  private rainHolds(tag: string): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === tag;
  }

  /** The mats still on the stack: all of them, less those on the roof, in your hands or lying about. */
  private rainStack(): number {
    const out = (this.rainHolds(MAT_TAG) ? 1 : 0) + this.droppedHere().filter((d) => d.carry.kind === 'thing' && d.carry.tag === MAT_TAG).length;
    return Math.max(0, RAIN_MAT_COUNT - this.rainSv.mats - out);
  }

  /** The gardens that want water now. */
  private rainThirsty(): number[] {
    const sv = this.rainSv;
    if (!sv.dry) return [];
    return sv.thirst.map((_, i) => i).filter((i) => sv.thirst[i] > THIRSTY && this.rainPour?.i !== i);
  }

  protected override carrySound(item: Carry) {
    if (item.kind === 'thing' && item.tag === MAT_TAG) return 'rustle' as const;
    return super.carrySound(item);
  }

  // ---------- test weather ----------

  /** "Here comes the rain. Let's see!": a shower, unless it rains already. */
  private rainShower(text: string) {
    if (this.wx !== 'rain' && this.wx !== 'storm') this.setWeather('rain');
    this.rainAsked = this.time;
    this.note(text);
    this.toast!.until = this.time + 6;
  }

  /** The barrels fill in the rain, the green roof drinks, and in a dry spell the gardens dry out. */
  private rainOn(dt: number) {
    const sv = this.rainSv;
    const lv = this.levels();
    const H = this.rainText.hints;
    const rain = clamp(lv.rain * 4);
    sv.houses.forEach((has, i) => {
      if (has && rain > 0) sv.level[i] = Math.min(1, sv.level[i] + rain * BARREL_FILL * dt);
    });
    if (this.rainRoofGreen()) sv.roofWet = clamp(sv.roofWet + (rain * ROOF_FILL - lv.dry * 0.012) * dt);

    const mine = this.task() === 'rain';
    const built = sv.houses.every(Boolean) && this.rainRoofGreen();
    const wet = this.wx === 'rain' || this.wx === 'storm';
    // A shower that was called up stays until the barrels are full.
    if (wet && this.time < this.rainAsked + 40 && sv.level.some((v, i) => sv.houses[i] && v < 1)) this.wxWait = Math.max(this.wxWait, 4);
    // Back in the game in the middle of the job's dry spell: it is still hot and dry.
    if (!this.rainBack) {
      this.rainBack = true;
      if (mine && sv.dry && !sv.done && this.wx !== 'heat') this.setWeather('heat', false);
    }
    if (mine && built && !sv.dry && !this.dialog) {
      const full = sv.level.every((v) => v > 0.995);
      if (full && this.time > this.rainAsked + SHOWER) {
        // Everything is in and the barrels are full: now the dry spell comes. (Not in the middle of the
        // shower that was just called up: that one is there to be looked at.)
        sv.dry = true;
        sv.watered = sv.watered.map(() => false);
        this.rainTold = false;
        this.setWeather('heat');
        this.note(H.dryComes ?? '');
        this.toast!.until = this.time + 7;
        this.save();
      } else if (!full && !wet && this.time > this.rainAsked + 8) {
        this.rainShower(H.rainComes ?? '');
      }
    }
    if (sv.dry && !sv.done) {
      // The dry spell of the job lasts until the gardens had their water: the heat does not pass by itself.
      if (mine && this.wx === 'heat') this.wxWait = Math.max(this.wxWait, 6);
      if (lv.rain < 0.12) sv.thirst = sv.thirst.map((t, i) => (sv.watered[i] ? 0 : Math.min(1, t + DRY_OUT * dt)));
    } else if (sv.done) {
      // Afterwards: a long dry spell dries the gardens out again, and rain waters them.
      const drying = lv.dry > 0.6 && lv.rain < 0.05 ? 0.035 : 0;
      sv.thirst = sv.thirst.map((t) => clamp(t + (drying - lv.rain * 0.4) * dt));
    }
    const thirsty = this.rainThirsty().length;
    if (!thirsty) this.rainTold = false;
    // (Not while a later job has called up its own hot or dry day: then the child is busy with that.)
    else if (!this.rainTold && thirsty === sv.thirst.length && !this.dialog && !this.rainPour && (this.task() === 'rain' || this.active() < 0 || this.wx !== 'heat')) {
      this.rainTold = true;
      this.note(H.thirsty ?? '');
      this.toast!.until = this.time + 6;
    }
    // A full barrel in the rain runs over, and a wet roof drips for a long time after the shower.
    if (this.time > this.rainDripAt) {
      this.rainDripAt = this.time + 0.12;
      this.rainTidy();
      RAIN_BARRELS.forEach(([x, y], i) => {
        if (sv.houses[i] && sv.level[i] >= 1 && rain > 0.3) this.rainDrop(x - RAIN_BARREL_H * 0.42, y - RAIN_BARREL_H * 0.62, -18);
      });
      const [sx, sy] = RAIN_SHED;
      if (this.rainRoofGreen() ? sv.roofWet > 0.25 && Math.random() < 0.18 : rain > 0.3) {
        this.rainDrop(sx - RAIN_SHED_H * 0.38 + Math.random() * RAIN_SHED_H * 0.5, sy - RAIN_SHED_H * 0.5 + Math.random() * 8, 0);
      }
    }
  }

  /**
   * No garden wants water any more (the rain came, or they all had theirs): a watering can that is still full
   * goes back to the nearest barrel, and its water with it. So no can is left lying about.
   */
  private rainTidy() {
    if (this.rainPour || this.anim || this.rainThirsty().length) return;
    const s = this.s;
    const sv = this.rainSv;
    const back = (x: number, y: number) => {
      const home = RAIN_BARRELS.map(([bx, by], i) => ({ x: bx, y: by, i })).filter((b) => sv.houses[b.i]).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
      if (!home) return;
      sv.level[home.i] = Math.min(1, sv.level[home.i] + CAN);
      this.flights.push({ t0: this.time, dur: 0.5, from: { x, y: y - 20 }, to: () => ({ x: home.x, y: home.y - RAIN_BARREL_H * 0.5 }), item: { kind: 'thing', art: 'watering-can', tag: CAN_TAG }, scale: 0.8 });
    };
    if (this.rainHolds(CAN_TAG) && this.time >= this.catching) {
      s.carry = null;
      back(this.p.x, this.p.y);
    }
    const lying = this.droppedHere().filter((d) => d.carry.kind === 'thing' && d.carry.tag === CAN_TAG);
    if (!lying.length) return;
    s.dropped = (s.dropped ?? []).filter((d) => !lying.includes(d));
    lying.forEach((d) => back(d.x, d.y));
  }

  private rainDrop(x: number, y: number, vx: number) {
    this.sparks.push({ x, y, vx: vx + (Math.random() - 0.5) * 10, vy: 30 + Math.random() * 30, age: 0, life: 0.5, colour: WATER });
  }

  protected override ambient(dt: number) {
    super.ambient(dt);
    this.rainOn(dt);
  }

  // ---------- what you can do ----------

  protected override offers(offer: Offer) {
    const thirsty = this.reachedTask('rain') ? this.rainThirsty() : [];
    // A dry garden asks for water first: a tap on it waters it. Its garden plan (the sponge layer's screen,
    // 'sponge.plan') can be looked at again as soon as it has had its water.
    const below: Offer = thirsty.length
      ? (kind, x, y, range, extra) => {
          if (extra?.isle?.op === 'sponge.plan' && thirsty.includes(extra.isle.i ?? -1)) return;
          offer(kind, x, y, range, extra);
        }
      : offer;
    super.offers(below);
    if (!this.reachedTask('rain')) return;
    const L = this.rainText.labels;
    const sv = this.rainSv;
    const can = this.rainHolds(CAN_TAG);
    RAIN_BARRELS.forEach(([x, y], i) => {
      // The drain under the downpipe, until the gutter is laid; then the barrel.
      if (!sv.houses[i]) return this.offerIsle(offer, x, y, 68, 'rain.gutter', L.gutter ?? '', 'regenton', 28, { i });
      if (thirsty.length && !can) this.offerIsle(offer, x, y, 68, 'rain.fill', L.fill ?? '', 'watering-can', RAIN_BARREL_H, { i });
      else if (!thirsty.length) this.offerIsle(offer, x, y, 68, 'rain.gutter', L.gutterAgain ?? '', 'regenton', RAIN_BARREL_H, { i });
    });
    if (!this.rainRoofGreen()) {
      const [sx, sy] = RAIN_SHED;
      const [mx, my] = RAIN_MATS;
      if (!this.rainHolds(MAT_TAG) && this.rainStack() > 0) this.offerIsle(offer, mx, my, 70, 'rain.mat', L.mat ?? '', 'sedummat', 50);
      this.offerIsle(offer, sx, sy, RAIN_SHED_R + 52, 'rain.roof', L.roof ?? '', 'sedummat', RAIN_SHED_H * 0.8, { wide: RAIN_SHED_H * 0.45 });
    }
    for (const i of thirsty) {
      const [gx, gy] = SPONGE_GARDENS[i];
      this.offerIsle(offer, gx, gy, SPONGE_GARDEN_R.rx + 34, 'rain.water', L.water ?? '', 'watering-can', 34, { i, wide: SPONGE_GARDEN_R.rx, zone: { x: gx, y: gy, rx: SPONGE_GARDEN_R.rx, ry: SPONGE_GARDEN_R.ry } });
    }
  }

  /** A sedum mat from the pile gets a sum first now and then (see Engine.sumGate). */
  protected override pickupArt(a: Inter): string | null {
    if (a.isle?.op !== 'rain.mat') return super.pickupArt(a);
    return this.s.carry ? null : 'sedummat';
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('rain.')) return super.isleAct(a);
    const sv = this.rainSv;
    const s = this.s;
    const H = this.rainText.hints;
    const i = act.i ?? 0;
    switch (act.op) {
      case 'rain.gutter': {
        const [x, y] = RAIN_BARRELS[i];
        this.face(x, y);
        this.rainHouse = i;
        return this.openScreen('rain.gutter');
      }
      case 'rain.mat': {
        const [x, y] = RAIN_MATS;
        this.face(x, y);
        if (s.carry) return this.hint(this.handsFull());
        this.poked.set('rain-mats', { t0: this.time, how: 'shake' });
        this.pickUp({ kind: 'thing', art: 'sedummat', tag: MAT_TAG }, x, y - 30);
        this.note(H.matTaken ?? '');
        this.save();
        return;
      }
      case 'rain.roof': {
        const [x, y] = RAIN_SHED;
        this.face(x, y);
        if (!this.rainHolds(MAT_TAG)) return this.hint((s.carry ? this.handsFull() : H.needMat) ?? '');
        this.putDown('rain-roof', x, y - RAIN_SHED_H * 0.62, () => {
          sv.mats = Math.min(RAIN_MAT_COUNT, sv.mats + 1);
          this.rainUnroll = this.time;
          this.poked.set('rain-shed', { t0: this.time, how: 'bounce' });
          play('rustle');
          play('grow', { at: 0.25 });
          this.burst(x, y - RAIN_SHED_H * 0.6, 8, '#6cc04a');
          if (sv.mats < RAIN_MAT_COUNT) {
            this.note(fmt(H.roofMore ?? '', { n: RAIN_MAT_COUNT - sv.mats }));
            return this.save();
          }
          if (!this.score('rain', x, y - RAIN_SHED_H * 0.8)) this.save();
          this.rainShower(H.roofDone ?? '');
        });
        this.save();
        return;
      }
      case 'rain.fill': {
        const [x, y] = RAIN_BARRELS[i];
        this.face(x, y);
        if (s.carry) return this.hint(this.handsFull());
        this.poked.set(`rain-barrel-${i}`, { t0: this.time, how: 'shake' });
        // An empty barrel gives nothing.
        if (sv.level[i] < CAN - 0.02) return this.hint((sv.level.some((v, k) => sv.houses[k] && v >= CAN - 0.02) ? H.empty : H.allEmpty) ?? '');
        sv.level[i] = Math.max(0, sv.level[i] - CAN);
        if (sv.level[i] < 0.02) sv.level[i] = 0;
        const item: Carry = { kind: 'thing', art: 'watering-can', tag: CAN_TAG };
        s.carry = item;
        this.act('dip', 0.7, item, () => play('good'));
        this.burst(x, y - RAIN_BARREL_H * 0.6, 8, WATER);
        this.note(H.filled ?? '');
        this.save();
        return;
      }
      case 'rain.water': {
        const [x, y] = SPONGE_GARDENS[i];
        this.face(x, y);
        if (!this.rainHolds(CAN_TAG)) return this.hint((s.carry ? this.handsFull() : H.needCan) ?? '');
        const item = s.carry!;
        s.carry = null;
        this.rainPour = { i, t0: this.time };
        this.stream = { t0: this.time, tx: x, ty: y, dur: POUR };
        this.act('pour', POUR, item, () => {
          this.rainPour = null;
          this.stream = null;
          sv.thirst[i] = 0;
          this.rainWetAt[i] = this.time;
          this.burst(x, y - 10, 12, WATER);
          play('grow');
          // The empty can goes back to the nearest barrel: there it is filled again.
          const home = this.nearest(RAIN_BARRELS.map(([bx, by]) => ({ x: bx, y: by })))!;
          this.flights.push({ t0: this.time, dur: 0.5, from: this.hands(), to: () => ({ x: home.x, y: home.y - RAIN_BARREL_H * 0.5 }), item, scale: 0.8 });
          const first = !sv.watered[i];
          sv.watered[i] = true;
          const left = sv.thirst.filter((t) => t > THIRSTY).length;
          if (!sv.done && sv.watered.every(Boolean)) {
            // All three gardens had their water from the barrels: that is the job.
            sv.done = true;
            if (!this.score('rain', x, y - 40)) this.save();
            return;
          }
          play('good');
          this.note(left ? fmt(H.wateredMore ?? '', { n: left }) : (H.wateredAll ?? ''));
          if (first || !left) this.save();
        });
        return;
      }
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the learning screen ----------

  rainGutterSpec(): GutterSpec {
    return { house: this.rainHouse, again: this.rainSv.houses[this.rainHouse] };
  }

  /** The gutter run closed: `ok` when the water ran into the barrel and its overflow into the garden. */
  rainGutterDone(ok: boolean) {
    const sv = this.rainSv;
    const i = this.rainHouse;
    const [x, y] = RAIN_BARRELS[i];
    this.poked.set(`rain-barrel-${i}`, { t0: this.time, how: 'bounce' });
    if (!ok || sv.houses[i]) return;
    // The barrel stands there now, still empty: the next shower fills it.
    sv.houses[i] = true;
    sv.level[i] = 0;
    this.rainPlaced[i] = this.time;
    play('thud');
    if (!this.score('rain', x, y - RAIN_BARREL_H)) this.save();
    this.rainShower(this.rainText.hints.barrelIn ?? '');
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<SpongeEngine['job']> {
    const base = super.job();
    if (this.task() !== 'rain' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const sv = this.rainSv;
    const n = sv.houses.filter(Boolean).length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return {
      ...base,
      steps: [
        step(0, n >= sv.houses.length, { n, of: sv.houses.length }),
        step(1, this.rainRoofGreen(), { n: sv.mats, of: RAIN_MAT_COUNT }),
        step(2, sv.dry),
        step(3, sv.done, { n: sv.dry ? sv.watered.filter(Boolean).length : 0, of: sv.watered.length }),
      ],
    };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'rain' || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.rainSv;
    const spot = (list: { x: number; y: number }[], h: number) => {
      const at = this.nearest(list);
      return at ? { x: at.x, y: at.y, h } : null;
    };
    const barrels = RAIN_BARRELS.map(([x, y], i) => ({ x, y, i }));
    if (this.rainHolds(MAT_TAG)) return { x: RAIN_SHED[0], y: RAIN_SHED[1], h: RAIN_SHED_H * 0.8, wide: true };
    const thirsty = this.rainThirsty();
    if (this.rainHolds(CAN_TAG)) return spot(thirsty.map((i) => ({ x: SPONGE_GARDENS[i][0], y: SPONGE_GARDENS[i][1] })), 34);
    const open = barrels.filter((b) => !sv.houses[b.i]);
    if (open.length) return spot(open, 28);
    if (!this.rainRoofGreen()) return this.rainStack() > 0 ? { x: RAIN_MATS[0], y: RAIN_MATS[1], h: 50 } : null;
    // The barrels are filling, or the gardens are not dry yet: nothing to do but watch.
    if (!thirsty.length) return null;
    return spot(barrels.filter((b) => sv.level[b.i] >= CAN - 0.02), RAIN_BARREL_H);
  }

  protected override solids(): Circle[] {
    const list = super.solids();
    if (this.punting) return list;
    const sv = this.rainSv;
    list.push({ x: RAIN_SHED[0], y: RAIN_SHED[1] - 20, r: RAIN_SHED_R });
    if (this.rainStack() > 0) list.push({ x: RAIN_MATS[0], y: RAIN_MATS[1] - 6, r: 16 });
    RAIN_BARRELS.forEach(([x, y], i) => sv.houses[i] && list.push({ x, y: y - 5, r: 12 }));
    return list;
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.rainSv, to > this.jobOf('rain') ? fullSave() : freshSave());
    this.rainPour = null;
    this.stream = null;
    this.rainTold = false;
    this.rainAsked = -99;
    // Mats and cans that lay about are gone too.
    const s = this.s;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && d.carry.tag.startsWith('rain:')));
    this.save();
  }

  // ---------- drawing ----------

  /** How dry a garden looks right now: while it is being watered the dry earth fades. */
  private rainDryness(i: number): number {
    const pour = this.rainPour;
    const t = this.rainSv.thirst[i];
    return pour?.i === i ? t * (1 - clamp((this.time - pour.t0) / POUR)) : t;
  }

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    const ctx = this.ctx;
    const sv = this.rainSv;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // The drain under each downpipe: where the roof water goes until the gutter is laid.
    RAIN_BARRELS.forEach(([x, y], i) => {
      if (sv.houses[i] || !inView(x, y, 60)) return;
      ctx.fillStyle = '#8f8b84';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ellipse(ctx, x, y, 17, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2b3442';
      ellipse(ctx, x, y, 12, 5.5);
      ctx.fill();
      ctx.strokeStyle = '#8f8b84';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const dx of [-6, 0, 6]) {
        ctx.moveTo(x + dx, y - 5);
        ctx.lineTo(x + dx, y + 5);
      }
      ctx.stroke();
    });
    // The gardens: pale, cracked earth when they are dry, dark earth for a while after they had water.
    SPONGE_GARDENS.forEach(([x, y], i) => {
      if (!inView(x, y, 90)) return;
      const { rx, ry } = SPONGE_GARDEN_R;
      const dry = this.rainDryness(i);
      const wet = clamp(1 - (this.time - this.rainWetAt[i]) / 8) * (1 - dry);
      if (dry < 0.03 && wet < 0.03) return;
      ctx.save();
      ellipse(ctx, x, y, rx, ry);
      ctx.clip();
      if (wet > 0.03) {
        ctx.fillStyle = `rgba(56,40,24,${0.34 * wet})`;
        ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
      }
      if (dry > 0.03) {
        ctx.fillStyle = `rgba(226,204,152,${0.62 * dry})`;
        ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
        ctx.strokeStyle = `rgba(104,78,46,${0.85 * dry})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let k = 0; k < 9; k++) {
          let cx = x - rx + 10 + rnd(i * 40 + k) * (rx * 2 - 20);
          let cy = y - ry + 4 + rnd(i * 40 + k + 17) * (ry * 2 - 22);
          ctx.moveTo(cx, cy);
          for (let n = 0; n < 3; n++) {
            cx += (rnd(i * 70 + k * 5 + n) - 0.5) * 22;
            cy += 4 + rnd(i * 90 + k * 3 + n) * 7;
            ctx.lineTo(cx, cy);
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const ctx = this.ctx;
    const sv = this.rainSv;
    const reached = this.reachedTask('rain');

    // The bike shed: its roof turns green mat by mat, from left to right.
    const [sx, sy] = RAIN_SHED;
    add(sx, sy, () => {
      const w = this.wob('rain-shed');
      const alpha = seeThrough(sx, sy, RAIN_SHED_H);
      this.sprite('fietsenstalling', sx, sy, RAIN_SHED_H, { rot: w.rot, lift: w.lift, scale: w.scale, alpha });
      const rolled = sv.mats - 1 + clamp((this.time - this.rainUnroll) / UNROLL);
      const part = Math.min(sv.mats, Math.max(0, rolled)) / RAIN_MAT_COUNT;
      if (part <= 0) return;
      // The mats roll out along the roof, which is drawn at an angle: the green picture shows through a
      // slanted window that grows from the roof's low end to its high end.
      const k = RAIN_SHED_H / ROOF.size;
      const at = (ix: number, iy: number): P => [sx + (ix - ROOF.size / 2) * k, sy - (ROOF.size - iy) * k];
      const far = part >= 1 ? 1.25 : part;
      const corner = (from: P, side: number, along: number) => at(from[0] + ROOF.across[0] * side + ROOF.along[0] * along, from[1] + ROOF.across[1] * side + ROOF.along[1] * along);
      ctx.save();
      ctx.beginPath();
      [corner(ROOF.left, -0.6, -0.25), corner(ROOF.front, 0.6, -0.25), corner(ROOF.front, 0.6, far), corner(ROOF.left, -0.6, far)].forEach(([px, py], n) => (n ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.clip();
      this.sprite('fietsenstalling-groen', sx, sy, RAIN_SHED_H, { rot: w.rot, lift: w.lift, scale: w.scale, alpha, shadow: false });
      ctx.restore();
      if (this.rainRoofGreen() && reached && this.task() === 'rain') this.drawTick(sx + RAIN_SHED_H * 0.42, sy - RAIN_SHED_H * 0.86, 0);
    });

    // The stack of sedum mats on its pallet.
    const [mx, my] = RAIN_MATS;
    const left = this.rainStack();
    if (left > 0 || !this.rainRoofGreen()) {
      add(mx, my, () => {
        const w = this.wob('rain-mats');
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineJoin = 'round';
        ctx.fillStyle = '#c6935c';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(mx - 34, my - 7, 68, 9, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#8a5a34';
        for (const dx of [-28, -5, 18]) {
          ctx.beginPath();
          ctx.roundRect(mx + dx, my + 1, 10, 6, 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
        const spots: P[] = [[-17, -5], [17, -5], [0, -5 - RAIN_MAT_H * 0.62]];
        spots.slice(0, left).forEach(([dx, dy], k) => this.sprite('sedummat', mx + dx, my + dy, RAIN_MAT_H, { shadow: false, rot: w.rot, lift: w.lift, flip: k === 1 }));
      });
    }

    // At each house: the downpipe, and the barrel once the gutter is laid.
    RAIN_BARRELS.forEach(([x, y], i) => add(x, y, () => this.rainDrawBarrel(i)));

    // A dry garden asks for water: a drop in a little cloud above it.
    if (reached) {
      for (const i of this.rainThirsty()) {
        const [gx, gy] = SPONGE_GARDENS[i];
        add(gx, gy + SPONGE_GARDEN_R.ry + 2, () => {
          const by = gy - 58 + Math.sin(this.time * 2.4 + i) * 3;
          ctx.save();
          ctx.setLineDash([]);
          ctx.lineJoin = 'round';
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(gx - 16, by - 18, 32, 34, 12);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(gx - 5, by + 16);
          ctx.lineTo(gx, by + 24);
          ctx.lineTo(gx + 5, by + 16);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(gx - 4, by + 13, 8, 4);
          // The drop.
          ctx.fillStyle = WATER;
          ctx.beginPath();
          ctx.moveTo(gx, by - 11);
          ctx.bezierCurveTo(gx + 9, by, gx + 8, by + 9, gx, by + 9);
          ctx.bezierCurveTo(gx - 8, by + 9, gx - 9, by, gx, by - 11);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        });
      }
    }
  }

  /** The downpipe of a house and what it ends in: the barrel with its level glass, or (before) the drain. */
  private rainDrawBarrel(i: number) {
    const ctx = this.ctx;
    const sv = this.rainSv;
    const [x, y] = RAIN_BARRELS[i];
    const [ex, ey] = RAIN_EAVES[i];
    const has = sv.houses[i];
    const tall = RAIN_BARREL_H;
    const rain = clamp(this.levels().rain * 4);
    const w = this.wob(`rain-barrel-${i}`);
    // The pipe leaves the roof, bends and goes straight down: into the barrel, or onto the drain.
    const end = has ? y - tall * 0.93 : y - 12;
    const bend = Math.min(ey + 14, end - 8);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    const pipe = () => {
      ctx.beginPath();
      ctx.moveTo(ex - 2, ey);
      ctx.lineTo(ex + 3, ey);
      ctx.lineTo(x, bend);
      ctx.lineTo(x, end);
      ctx.stroke();
    };
    for (const [width, colour] of [[9, INK], [5, ZINC]] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      pipe();
    }
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.moveTo(x - 1.5, bend + 2);
    ctx.lineTo(x - 1.5, end - 2);
    ctx.stroke();
    // In the rain the roof water comes out of it.
    if (rain > 0.05) {
      ctx.strokeStyle = `rgba(58,160,230,${0.5 + 0.4 * rain})`;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -this.time * 60;
      ctx.beginPath();
      ctx.moveTo(x, end);
      ctx.lineTo(x, has ? y - tall * 0.84 : y - 1);
      ctx.stroke();
      ctx.setLineDash([]);
      if (!has) {
        // It splashes into the drain and is gone.
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * rain})`;
        ctx.lineWidth = 2;
        const q = (this.time * 1.6 + i * 0.3) % 1;
        ellipse(ctx, x, y, 5 + 9 * q, 2.5 + 4 * q);
        ctx.globalAlpha = 1 - q;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    if (!has) return;

    const grow = this.pop(this.rainPlaced[i]);
    this.sprite('regenton', x, y, tall, { rot: w.rot, lift: w.lift, scale: w.scale * grow });
    if (grow < 1) return;
    // The level glass on its front: how much rain is saved, in three cans.
    const level = sv.level[i];
    const gw = 7;
    const gh = tall * 0.44;
    const gx = x + tall * 0.1;
    const gy = y - tall * 0.26 - (w.lift || 0);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#f4fbff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(gx - gw / 2, gy - gh, gw, gh, 3);
    ctx.fill();
    if (level > 0.01) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = WATER;
      ctx.fillRect(gx - gw / 2, gy - gh * level, gw, gh * level);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.roundRect(gx - gw / 2, gy - gh, gw, gh, 3);
    ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const k of [1 / 3, 2 / 3]) {
      ctx.moveTo(gx - gw / 2, gy - gh * k);
      ctx.lineTo(gx - 0.5, gy - gh * k);
    }
    ctx.stroke();
    ctx.restore();
    if (this.task() === 'rain' && !sv.dry && level >= 1) this.drawTick(x + 16, y - tall - 6, 0);
  }
}

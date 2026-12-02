import { fmt } from '../../i18n';
import { play, voice, type Ground } from '../../lib/sound';
import { ellipse, INK } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import type { IsleEngine } from '../isle';
import { clamp, ease, mix, rnd } from '../waterland';
import { DikeEngine } from './dike';
import {
  RIVER_ART, RIVER_CHANNEL_HALF, RIVER_COURSE, RIVER_GATE, RIVER_GATE_H, RIVER_GATE_U, RIVER_MOUND, RIVER_MOUND_SPOTS, RIVER_SHEEP, RIVER_SHEEP_H,
  RIVER_SPADE, RIVER_SPADE_H, RIVER_STRETCHES, RIVER_TABLE, RIVER_TABLE_H, RIVER_THINGS,
} from './riverMap';
import type { RiverText } from './riverText';

// Job 6: room for the river: the sand table, the side channel, the sheep to the mound, the inlet. See docs/waterland-plan.md.
//
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `river...`, ops 'river.x', save
// part 'river'), so the layers never clash.
//
// What the child does, in the floodplain between the dike and the river:
//   1. the sand table (a learning screen, ./RiverScreens.tsx): three rivers of sand, predict, then pour;
//   2. take the spade and dig the side channel, eight stretches between the pegs, two spits deep each;
//   3. lead the sheep that graze by the river to the mound (they follow you in a row);
//   4. open the inlet gate. Then the high water comes (test weather): it runs through the channel from the
//      inlet to the outlet, and when it has run all the way the job is done.
// After that the channel carries water whenever the river is high, and the river stays lower in town
// (the base lowers a high river with `guard('river')`).

/**
 * What is saved: the sand table was done; how deep each stretch is dug (0-2); the sheep were brought to the mound
 * once (that counts for the job); where the flock belongs now (`mound`); the inlet is open; the high water ran
 * through the channel once (that finishes the job).
 */
type RiverSave = { table: boolean; dug: number[]; sheep: boolean; mound: boolean; inlet: boolean; flowed: boolean };
const riverFresh = (done = false): RiverSave => ({ table: done, dug: RIVER_STRETCHES.map(() => (done ? RIVER_SPITS : 0)), sheep: done, mound: done, inlet: done, flowed: done });

/** What the sand table screen needs to know: it was done before (then it is only for looking again). */
export type RiverTableSpec = { again: boolean };

/** How many times you dig at a stretch: first the sod comes off, then it is deep enough. */
const RIVER_SPITS = 2;
/** The spade in your hands (and on the ground, when you put it down). */
const RIVER_SPADE_TAG = 'river:-1:spade';
/** From how high a river the channel takes water, and how much higher it runs brimful. */
const RIVER_FLOW_AT = 0.45;
const RIVER_FLOW_FULL = 0.2;
/** How many stretches a second the water runs on once it comes through the inlet. */
const RIVER_RUN = 1.5;
/** The flock: how fast it follows you, how fast it goes by itself, how much room each sheep keeps, how near you must be. */
const RIVER_TROT = 176;
const RIVER_AMBLE = 82;
const RIVER_ROW = 36;
const RIVER_HEEL = 48;
/** The flock stays in the floodplain west of the path: this far it follows you. */
const RIVER_FIELD = { x0: 505, x1: 1348, y0: 1284, y1: 1426 };
/** How long the inlet gate takes to open. */
const RIVER_GATE_T = 0.9;

type RiverSheep = { x: number; y: number; flip: boolean; moving: boolean; step: number; nibble: number };

export class RiverEngine extends DikeEngine {
  protected riverText: RiverText;
  private riverSv: RiverSave;
  /** The sheep in the floodplain, and the trail you walked while they follow you (null: they are not following). */
  private riverFlock: RiverSheep[] = [];
  private riverTrail: P[] | null = null;
  /** The flock stopped at the edge of the floodplain (told once each time). */
  private riverStayed = false;
  /** How far the water has run through the channel (in stretches, 0-8), and how full the channel is (0-1). */
  private riverFront = 0;
  private riverDepth = 0;
  private riverSeen = false;
  /** You wade through the channel. */
  private riverWading = false;
  /** When the inlet was opened (the gate goes up), and a line to say once the weather has turned. */
  private riverOpenedAt = -9;
  private riverSay = '';
  private riverTold = new Set<string>();
  private riverBaaAt = 0;

  constructor(...args: ConstructorParameters<typeof DikeEngine>) {
    super(...args);
    this.riverText = this.wt.parts.river;
    this.load(RIVER_ART);
    this.riverSv = this.part('river', riverFresh());
    this.riverFlockHome();
  }

  // ---------- for the storm drill ----------

  /** The side channel is dug from end to end. */
  riverChannelDug(): boolean {
    return this.riverSv.dug.every((n) => n >= RIVER_SPITS);
  }

  /** The whole flock stands on the mound. */
  riverSheepSafe(): boolean {
    return this.riverSv.mound && this.riverFlock.every((s, i) => Math.hypot(s.x - RIVER_MOUND_SPOTS[i][0], s.y - RIVER_MOUND_SPOTS[i][1]) < 24);
  }

  /** Sends the flock to the mound (`on`) or back to the grass by the river: they walk there by themselves. */
  riverSheepToMound(on: boolean) {
    this.riverTrail = null;
    if (this.riverSv.mound === on) return;
    this.riverSv.mound = on;
    this.save();
  }

  // ---------- helpers ----------

  private riverHolding(): boolean {
    const c = this.s.carry;
    return c?.kind === 'thing' && c.tag === RIVER_SPADE_TAG;
  }

  /** The spade stands at its place: not in your hands, and not put down somewhere. */
  private riverSpadeHome(): boolean {
    return !this.riverHolding() && !this.riverSpadeLies();
  }

  private riverSpadeLies(): { x: number; y: number } | null {
    return this.droppedHere().find((d) => d.carry.kind === 'thing' && d.carry.tag === RIVER_SPADE_TAG) ?? null;
  }

  private riverDugCount(): number {
    return this.riverSv.dug.filter((n) => n >= RIVER_SPITS).length;
  }

  /** The inlet is open and the channel is whole: water can run through. */
  private riverOpen(): boolean {
    return this.riverSv.inlet && this.riverChannelDug();
  }

  /** A place on the course of the channel: `u` runs from 0 (the inlet) to 8 (the outlet), a little beyond both too. */
  private riverAt(u: number): P {
    const i = Math.min(RIVER_COURSE.length - 2, Math.max(0, Math.floor(u)));
    const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
    return [a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i)];
  }

  /** The course from `u0` to `u1`, as corners to draw a line through. */
  private riverLine(u0: number, u1: number): P[] {
    const pts: P[] = [this.riverAt(u0)];
    for (let k = Math.floor(u0) + 1; k < u1 && k < RIVER_COURSE.length - 1; k++) if (k > 0) pts.push(RIVER_COURSE[k]);
    pts.push(this.riverAt(u1));
    return pts;
  }

  /** How high the river stands above where the channel begins to take water (0-1). */
  private riverHigh(): number {
    return clamp((this.levels().river - RIVER_FLOW_AT) / RIVER_FLOW_FULL);
  }

  /** The low place of the floodplain the channel runs through: a high river fills it, with or without a channel. */
  private riverFlooded(x: number, y: number): boolean {
    const i = this.wd.basins.findIndex((b) => b.id === 'uiterwaard-west');
    if (i < 0 || this.fill[i] < 0.03) return false;
    const o = this.pool(i);
    return ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1;
  }

  /** The parts of the course that carry water now, each with how full it is. */
  private riverWet(): { u0: number; u1: number; deep: number; runs: boolean }[] {
    const dug = this.riverSv.dug.map((n) => n >= RIVER_SPITS);
    const high = this.riverHigh();
    const wet: { u0: number; u1: number; deep: number; runs: boolean }[] = [];
    // Both ends lie open to the river: when it is high, it stands in them up to the gate and a little way in at the outlet.
    if (high > 0.02 && dug[0]) wet.push({ u0: -0.2, u1: RIVER_GATE_U, deep: high, runs: false });
    if (high > 0.02 && dug[7] && !(this.riverOpen() && this.riverFront >= 7.5)) wet.push({ u0: 7.55, u1: 8.2, deep: high, runs: false });
    // Through the open inlet the water runs on, as far as it has come.
    if (this.riverOpen() && this.riverFront > RIVER_GATE_U && this.riverDepth > 0.02) wet.push({ u0: -0.2, u1: Math.min(8.2, this.riverFront), deep: this.riverDepth, runs: true });
    // And when the whole floodplain stands under water, so does every stretch that lies in it.
    dug.forEach((d, i) => {
      const [x, y] = RIVER_STRETCHES[i];
      if (d && this.riverFlooded(x, y)) wet.push({ u0: i, u1: i + 1, deep: 1, runs: false });
    });
    return wet;
  }

  /** Is there water in the channel at this place? */
  private riverWetAt(x: number, y: number): boolean {
    let best = -1;
    let least = RIVER_CHANNEL_HALF - 2;
    for (let i = 0; i < RIVER_COURSE.length - 1; i++) {
      const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
      const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const q = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / len2);
      const d = Math.hypot(x - a[0] - (b[0] - a[0]) * q, y - a[1] - (b[1] - a[1]) * q);
      if (d < least) [best, least] = [i + q, d];
    }
    return best >= 0 && this.riverWet().some((w) => best >= w.u0 && best <= w.u1 && w.deep > 0.25);
  }

  private riverInField(x: number, y: number): boolean {
    const f = RIVER_FIELD;
    return x > f.x0 && x < f.x1 && y > f.y0 && y < f.y1;
  }

  /** Where each sheep belongs now: on the mound, or in the grass by the river. */
  private riverHomes(): P[] {
    return this.riverSv.mound ? RIVER_MOUND_SPOTS : RIVER_SHEEP;
  }

  /** Puts the flock where it belongs, at once. */
  private riverFlockHome() {
    this.riverTrail = null;
    this.riverFlock = this.riverHomes().map(([x, y], i) => ({ x, y, flip: i % 2 === 1, moving: false, step: 0, nibble: rnd(i + 3) * 6 }));
  }

  // ---------- the water in the channel, and the flock ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    this.riverWaterOn(dt);
    this.riverFlockOn(dt);
    if (this.riverSay && !this.dialog) {
      this.note(this.riverSay);
      this.riverSay = '';
    }
  }

  private riverWaterOn(dt: number) {
    const sv = this.riverSv;
    if (!this.wx) return;
    const open = this.riverOpen();
    const high = this.riverHigh();
    if (!this.riverSeen) {
      // Arriving: the water is where this weather has it.
      this.riverSeen = true;
      this.riverDepth = open ? high : 0;
      this.riverFront = open && high > 0.05 && sv.flowed ? 8.2 : 0;
    }
    this.riverDepth = ease(this.riverDepth, open ? high : 0, 0.5 * dt, 0.1 * dt);
    if (open && high > 0.05) {
      const was = this.riverFront;
      this.riverFront = Math.min(8.2, Math.max(this.riverFront, RIVER_GATE_U) + RIVER_RUN * dt);
      // It gurgles along while it finds its way.
      if (was < 8 && Math.floor(was * 2) !== Math.floor(this.riverFront * 2)) {
        const [x, y] = this.riverAt(this.riverFront);
        this.sfx('gurgle', x, y, 700, { vol: 0.5 });
      }
    } else if (this.riverDepth < 0.02) this.riverFront = 0;

    // The inlet is open and the high water has not come through yet: it is on its way (test weather).
    if (sv.inlet && !sv.flowed) {
      if (this.wx !== 'storm' && this.wx !== 'rain' && this.time > this.riverOpenedAt + 2) this.setWeather('storm');
      if (this.riverFront >= 8) {
        sv.flowed = true;
        const [x, y] = this.riverAt(7.6);
        play('splash');
        if (!this.score('river', x, y - 40)) this.save();
      }
    }

    // Wading through the channel: slower, with rings around your feet.
    const was = this.riverWading;
    this.riverWading = !this.punting && this.wading < 0 && this.riverWetAt(this.p.x, this.p.y);
    if (this.riverWading) {
      if (!was) play('splash', { vol: 0.6 });
      if (this.p.moving && this.time > this.nextStep) {
        this.rings.push({ x: this.p.x + (Math.random() - 0.5) * 10, y: this.p.y + 2, t0: this.time, big: 1.3 });
        this.nextStep = this.time + 0.22;
      }
      if (!this.riverTold.has('wade') && !this.dialog && sv.flowed) {
        this.riverTold.add('wade');
        this.note(this.riverText.hints.wadeChannel ?? '');
      }
    }
  }

  protected override speed(): number {
    return super.speed() * (this.riverWading ? 0.62 : 1);
  }

  protected override ground(): Ground {
    return this.riverWading ? 'water' : super.ground();
  }

  private riverFlockOn(dt: number) {
    const sv = this.riverSv;
    const H = this.riverText.hints;
    const p = this.p;
    const flock = this.riverFlock;
    const walk = (s: RiverSheep, tx: number, ty: number, speed: number, near: number) => {
      const d = Math.hypot(tx - s.x, ty - s.y);
      s.moving = d > near;
      if (!s.moving) return;
      const step = Math.min(d - near + 0.5, speed * dt);
      s.x += ((tx - s.x) / d) * step;
      s.y += ((ty - s.y) / d) * step;
      if (Math.abs(tx - s.x) > 3) s.flip = tx < s.x;
      s.step += dt * 11;
    };

    const trail = this.riverTrail;
    if (trail) {
      const first = flock[0];
      // Gone far away (the boat, a jump in the testing screen): they stop following, and amble back by themselves.
      if (Math.hypot(p.x - first.x, p.y - first.y) > 520 || this.punting) {
        this.riverTrail = null;
        return;
      }
      // They follow where you walked, but stay in the grass of the floodplain.
      const inField = this.riverInField(p.x, p.y);
      const last = trail[trail.length - 1];
      if (inField && (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 10)) trail.push([p.x, p.y]);
      if (!inField && !this.riverStayed && Math.hypot(p.x - first.x, p.y - first.y) > 110) {
        this.riverStayed = true;
        this.note(H.stay ?? '');
      }
      if (inField) this.riverStayed = false;
      let budget = RIVER_TROT * dt;
      const from = { x: first.x, y: first.y };
      while (budget > 0 && trail.length && Math.hypot(p.x - first.x, p.y - first.y) > RIVER_HEEL) {
        const [tx, ty] = trail[0];
        const d = Math.hypot(tx - first.x, ty - first.y);
        if (d <= budget) {
          first.x = tx;
          first.y = ty;
          budget -= d;
          trail.shift();
        } else {
          first.x += ((tx - first.x) / d) * budget;
          first.y += ((ty - first.y) / d) * budget;
          budget = 0;
        }
      }
      first.moving = Math.hypot(first.x - from.x, first.y - from.y) > 0.3;
      if (first.moving) {
        if (Math.abs(first.x - from.x) > 0.2) first.flip = first.x < from.x;
        first.step += dt * 11;
      }
      // The others walk in a row behind the first.
      for (let i = 1; i < flock.length; i++) walk(flock[i], flock[i - 1].x, flock[i - 1].y, RIVER_TROT, RIVER_ROW);
      // On the mound: there they stay.
      const [mx, my] = RIVER_MOUND;
      if (((first.x - mx) / 104) ** 2 + ((first.y - my) / 46) ** 2 < 1) {
        this.riverTrail = null;
        sv.mound = true;
        this.riverBaa(first.x, first.y);
        this.note(H.onMound ?? '');
        if (!sv.sheep) {
          sv.sheep = true;
          if (!this.score('river', mx, my - 70)) this.save();
        } else this.save();
      }
      return;
    }

    // By themselves: each to its own place, and there they graze.
    const homes = this.riverHomes();
    flock.forEach((s, i) => {
      walk(s, homes[i][0], homes[i][1], RIVER_AMBLE, 2);
      if (!s.moving && this.time > s.nibble) s.nibble = this.time + 5 + rnd(i + Math.floor(this.time)) * 6;
    });
    // The river is high and they still stand in the low grass: wet feet.
    if (!sv.mound && this.reachedTask('river') && !this.dialog && !this.riverTold.has('wet') && flock.some((s) => this.riverFlooded(s.x, s.y)) && Math.hypot(p.x - flock[0].x, p.y - flock[0].y) < 700) {
      this.riverTold.add('wet');
      this.riverBaa(flock[0].x, flock[0].y);
      this.note(H.wetSheep ?? '');
    }
  }

  private riverBaa(x: number, y: number) {
    if (this.time < this.riverBaaAt) return;
    this.riverBaaAt = this.time + 1.2;
    const vol = this.hears(x, y, 700);
    if (vol > 0.02) voice('schaap', { vol });
  }

  // ---------- what you can do ----------

  protected override solids(): Circle[] {
    return [...super.solids(), ...this.solidsOf(RIVER_THINGS)];
  }

  protected override offers(offer: Offer) {
    super.offers(offer);
    if (!this.reachedTask('river')) return;
    const L = this.riverText.labels;
    const sv = this.riverSv;
    const busy = this.task() === 'river';
    const [tx, ty] = RIVER_TABLE;
    this.offerIsle(offer, tx, ty, 96, 'river.table', L.table, 'zandtafel', RIVER_TABLE_H);
    // The spade: to take, and to put back when the digging is done.
    const [sx, sy] = RIVER_SPADE;
    if (this.riverSpadeHome() && !this.riverChannelDug()) this.offerIsle(offer, sx, sy, 62, 'river.spade', L.spade, 'graafschep', RIVER_SPADE_H);
    if (this.riverHolding() && this.riverChannelDug()) this.offerIsle(offer, sx, sy, 62, 'river.back', L.back, 'graafschep', 20);
    // The stretches still to dig.
    if (busy) {
      sv.dug.forEach((n, i) => {
        const [x, y] = RIVER_STRETCHES[i];
        if (n < RIVER_SPITS) this.offerIsle(offer, x, y, 46, 'river.dig', L.dig, 'graafschep', 24, { i, done: n, of: RIVER_SPITS });
      });
    }
    // The sheep: to lead to the mound while they graze by the river; otherwise just to stroke.
    this.riverFlock.forEach((s, i) => {
      if (this.riverTrail) return;
      const lead = !sv.mound && !s.moving;
      this.offerIsle(offer, s.x, s.y, 58, lead ? 'river.come' : 'river.pet', lead ? L.come : L.pet, 'schaap', RIVER_SHEEP_H, { i });
    });
    // The inlet gate: to open; and once the job is done, to call the high water again and watch.
    const [gx, gy] = RIVER_GATE;
    if (!sv.inlet) this.offerIsle(offer, gx, gy, 66, 'river.inlet', L.inlet, 'inlaat', RIVER_GATE_H);
    else if (sv.flowed && this.riverHigh() < 0.05) this.offerIsle(offer, gx, gy, 66, 'river.test', L.test, 'inlaat-open', RIVER_GATE_H);
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('river.')) return super.isleAct(a);
    const sv = this.riverSv;
    const H = this.riverText.hints;
    switch (act.op) {
      case 'river.table': {
        this.face(RIVER_TABLE[0], RIVER_TABLE[1]);
        this.poked.set('river-table', { t0: this.time, how: 'bounce' });
        return this.openScreen('river.table');
      }
      case 'river.spade': {
        const [x, y] = RIVER_SPADE;
        this.face(x, y);
        if (!sv.table) return this.hint(H.tableFirst ?? '');
        if (this.s.carry) return this.hint(this.handsFull());
        this.pickUp({ kind: 'thing', art: 'graafschep', tag: RIVER_SPADE_TAG }, x, y - 30);
        this.note(H.gotSpade ?? '');
        this.save();
        return;
      }
      case 'river.back': {
        const [x, y] = RIVER_SPADE;
        this.face(x, y);
        this.putDown('river-spade', x, y - 30, () => {
          play('thud');
          this.poked.set('river-spade', { t0: this.time, how: 'shake' });
        });
        this.save();
        return;
      }
      case 'river.dig': {
        const i = act.i ?? -1;
        if (i < 0 || sv.dug[i] >= RIVER_SPITS) return;
        const [x, y] = RIVER_STRETCHES[i];
        this.face(x, y);
        if (!sv.table) return this.hint(H.tableFirst ?? '');
        if (!this.riverHolding()) return this.hint(H.needSpade ?? '');
        // Still busy with the spit before this one.
        if (this.anim) return;
        this.act('dig', 0.5, { kind: 'tool', art: 'graafschep' }, () => {
          sv.dug[i] += 1;
          this.burst(x, y - 6, 8, '#8a6a48');
          play('thud', { vol: 0.6 });
          if (sv.dug[i] < RIVER_SPITS) {
            if (!this.riverTold.has('sod')) {
              this.riverTold.add('sod');
              this.note(H.sod ?? '');
            }
            return this.save();
          }
          const n = this.riverDugCount();
          const all = n >= RIVER_STRETCHES.length;
          this.note(all ? (sv.sheep ? H.allDugGate : H.allDug) ?? '' : fmt(H.dug ?? '', { n, of: RIVER_STRETCHES.length }));
          if (!this.score('river', x, y - 30)) this.save();
        });
        return;
      }
      case 'river.come': {
        const s = this.riverFlock[act.i ?? 0];
        this.face(s.x, s.y);
        this.riverBaa(s.x, s.y);
        if (!sv.table) return this.hint(H.tableFirst ?? '');
        // The one you called goes first.
        const i = this.riverFlock.indexOf(s);
        this.riverFlock.unshift(...this.riverFlock.splice(i, 1));
        this.riverTrail = [];
        this.riverStayed = false;
        this.riverFlock.forEach((_, k) => this.poked.set(`river-sheep-${k}`, { t0: this.time + k * 0.08, how: 'hop' }));
        play('good');
        this.note(H.follow ?? '');
        return;
      }
      case 'river.pet': {
        const s = this.riverFlock[act.i ?? 0];
        this.face(s.x, s.y);
        this.riverBaaAt = 0;
        this.riverBaa(s.x, s.y);
        this.poked.set(`river-sheep-${act.i ?? 0}`, { t0: this.time, how: 'hop' });
        return;
      }
      case 'river.inlet': {
        const [x, y] = RIVER_GATE;
        this.face(x, y);
        this.poked.set('river-gate', { t0: this.time, how: 'shake' });
        if (!sv.table) return this.hint(H.tableFirst ?? '');
        if (!this.riverChannelDug()) return this.hint(H.digFirst ?? '');
        // The sheep come first: soon there is water where they graze.
        if (!sv.sheep) return this.hint(H.sheepFirst ?? '');
        sv.inlet = true;
        this.riverOpenedAt = this.time;
        // The wheel, and the board sliding up.
        play('ratchet', { dur: RIVER_GATE_T });
        play('creak', { at: 0.1, dur: RIVER_GATE_T });
        play('good', { at: RIVER_GATE_T });
        this.riverHighWater(H.opened ?? '');
        this.save();
        return;
      }
      case 'river.test': {
        const [x, y] = RIVER_GATE;
        this.face(x, y);
        this.poked.set('river-gate', { t0: this.time, how: 'bounce' });
        play('tap');
        this.riverHighWater(H.test ?? '');
        return;
      }
    }
  }

  /** Test weather: the high water comes now, so you see what the channel does. */
  private riverHighWater(say: string) {
    if (this.wx !== 'storm') this.setWeather('storm');
    // Said once the weather has turned (the storm has a word of its own about branches in the water).
    this.riverSay = say;
  }

  // ---------- the learning screen ----------

  riverTableSpec(): RiverTableSpec {
    return { again: this.riverSv.table };
  }

  /** The sand table closed: `ok` when all three rivers were tested and the driest one was found. */
  riverTableDone(ok: boolean) {
    const sv = this.riverSv;
    const [x, y] = RIVER_TABLE;
    this.poked.set('river-table', { t0: this.time, how: 'bounce' });
    if (!ok || sv.table) return;
    sv.table = true;
    this.note(this.riverText.hints.toSpade ?? '');
    if (!this.score('river', x, y - RIVER_TABLE_H)) this.save();
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    if (this.task() !== 'river' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const sv = this.riverSv;
    const n = this.riverDugCount();
    const of = RIVER_STRETCHES.length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return { ...base, steps: [step(0, sv.table), step(1, n >= of, { n, of }), step(2, sv.sheep), step(3, sv.inlet)] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'river' || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.riverSv;
    if (!sv.table) return { x: RIVER_TABLE[0], y: RIVER_TABLE[1], h: RIVER_TABLE_H, wide: true };
    if (!this.riverChannelDug()) {
      if (!this.riverHolding()) {
        const lies = this.riverSpadeLies();
        return lies ? { x: lies.x, y: lies.y, h: 40 } : { x: RIVER_SPADE[0], y: RIVER_SPADE[1], h: RIVER_SPADE_H };
      }
      const open = RIVER_STRETCHES.map(([x, y], i) => ({ x, y, i })).filter((s) => sv.dug[s.i] < RIVER_SPITS);
      const at = this.nearest(open);
      return at && { x: at.x, y: at.y, h: 20 };
    }
    if (!sv.sheep) {
      if (this.riverTrail) return { x: RIVER_MOUND[0], y: RIVER_MOUND[1], h: 40, wide: true };
      const s = this.nearest(this.riverFlock);
      return s && { x: s.x, y: s.y, h: RIVER_SHEEP_H };
    }
    if (!sv.inlet) return { x: RIVER_GATE[0], y: RIVER_GATE[1], h: RIVER_GATE_H };
    // The water is on its way: watch.
    return null;
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.riverSv, riverFresh(to > this.jobOf('river')));
    if (this.s.dropped) this.s.dropped = this.s.dropped.filter((d) => !(d.carry.kind === 'thing' && d.carry.tag === RIVER_SPADE_TAG));
    this.riverFlockHome();
    this.riverSeen = false;
    this.riverOpenedAt = -9;
    this.riverSay = '';
    this.riverTold.clear();
    this.save();
  }

  // ---------- drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    if (inView(RIVER_MOUND[0], RIVER_MOUND[1], 160)) this.riverDrawMound();
    if (inView(1060, 1380, 420)) this.riverDrawChannel(pulse);
  }

  /** The mound is higher than the grass around it: a shaded foot on the near side, light on top. */
  private riverDrawMound() {
    const ctx = this.ctx;
    const [x, y] = RIVER_MOUND;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(52,70,36,.3)';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 112, 50, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.2)';
    ellipse(ctx, x - 14, y - 12, 70, 24);
    ctx.fill();
    ctx.restore();
  }

  private riverDrawChannel(pulse: number) {
    const ctx = this.ctx;
    const t = this.time;
    const sv = this.riverSv;
    const h = Math.min(1, this.shown / 100);
    const th = this.g.theme;
    const lv = this.levels();
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    const water = mix(tone(th.pond), '#8a8468', 0.24 * clamp((lv.river - 0.6) / 0.4));
    const mud = mix('#857861', '#a58d68', h);
    const earth = mix('#7d6247', '#96704a', h);
    const half = RIVER_CHANNEL_HALF;
    const reached = this.reachedTask('river');
    const n = RIVER_STRETCHES.length;
    // A spit that is still being dug shows once the spade comes out of the ground.
    const depth = (i: number) => sv.dug[i];
    const line = (pts: P[], width: number, colour: string, cap: CanvasLineCap = 'round') => {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.lineCap = cap;
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    /** The side of a stretch that lies to the north (towards the dike), as a step of one. */
    const north = (i: number): P => {
      const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
      return ny < 0 ? [nx, ny] : [-nx, -ny];
    };
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';

    // Marked out with pegs and a line on both sides, as long as it is not dug.
    if (reached) {
      for (let i = 0; i < n; i++) {
        if (depth(i) >= RIVER_SPITS) continue;
        const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
        const [nx, ny] = north(i);
        for (const side of [-1, 1]) {
          const off = side * (half + 1);
          ctx.setLineDash([7, 7]);
          line([[a[0] + nx * off, a[1] + ny * off], [b[0] + nx * off, b[1] + ny * off]], 2.5, 'rgba(255,255,255,.75)', 'butt');
          ctx.setLineDash([]);
        }
      }
    }
    // The sod is off: bare earth.
    for (let i = 0; i < n; i++) if (depth(i) === 1) line([RIVER_COURSE[i], RIVER_COURSE[i + 1]], half * 2 - 12, earth);
    // Dug: a bank, a bed of clay. Stretches next to each other run into one another.
    const runs: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      if (depth(i) < RIVER_SPITS) continue;
      const last = runs[runs.length - 1];
      if (last && last[1] === i) last[1] = i + 1;
      else runs.push([i, i + 1]);
    }
    // At the river both ends run on into its bed.
    const ends = ([u0, u1]: [number, number]): P[] => this.riverLine(u0 === 0 ? -0.16 : u0, u1 === n ? n + 0.16 : u1);
    for (const run of runs) line(this.riverLine(run[0], run[1]), half * 2 + 6, tone(th.grassEdge), 'butt');
    // The bed lies lower: its north side is in the shade, the bottom lies a little to the south of it.
    for (const run of runs) line(ends(run), half * 2, mix(mud, '#3b2a1c', 0.42));
    ctx.translate(0, 3);
    for (const run of runs) line(ends(run), half * 2 - 6, mud);
    // The water in it.
    for (const w of this.riverWet()) {
      const wide = (half * 2 - 8) * (0.42 + 0.58 * w.deep);
      const pts = this.riverLine(w.u0, w.u1);
      line(pts, wide, water);
      if (!w.runs) continue;
      // It runs west, back to the river: light streaks drift along, and a little foam where it comes first.
      ctx.setLineDash([14, 44]);
      ctx.lineDashOffset = -t * (26 + 34 * w.deep);
      line(pts, 3, `rgba(255,255,255,${0.25 + 0.2 * h})`);
      ctx.setLineDash([]);
      if (w.u1 < 8) {
        const [fx, fy] = this.riverAt(w.u1);
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        for (const [ox, oy, r] of [[0, 0, 6], [-5, 4, 4], [4, -4, 3.5]]) {
          ellipse(ctx, fx + ox + Math.sin(t * 9 + ox) * 1.5, fy + oy, r, r * 0.7);
          ctx.fill();
        }
      }
    }
    ctx.translate(0, -3);
    // The earth that came out lies along the north side, a heap for every spit.
    for (let i = 0; i < n; i++) {
      const d = depth(i);
      if (!d) continue;
      const [nx, ny] = north(i);
      for (let k = 0; k < d; k++) {
        const [x, y] = this.riverAt(i + 0.3 + 0.4 * k);
        const [hx, hy] = [x + nx * (half + 13), y + ny * (half + 13)];
        ctx.fillStyle = mix(earth, '#3b2a1c', 0.3);
        ellipse(ctx, hx, hy + 2, 13, 6.5);
        ctx.fill();
        ctx.fillStyle = earth;
        ellipse(ctx, hx, hy - 1, 11, 5.5);
        ctx.fill();
        ctx.fillStyle = mix(earth, '#ffffff', 0.16);
        ellipse(ctx, hx - 3, hy - 3, 5, 2);
        ctx.fill();
      }
    }
    // The pegs of the stretches still to dig, and with the spade in your hands a ring where to dig.
    if (reached) {
      const pegs = new Set<number>();
      for (let i = 0; i < n; i++) if (depth(i) < RIVER_SPITS) pegs.add(i).add(i + 1);
      for (const k of pegs) {
        const [x, y] = RIVER_COURSE[k];
        const [nx, ny] = north(Math.min(k, n - 1));
        for (const side of [-1, 1]) {
          const [px, py] = [x + nx * side * (half + 1), y + ny * side * (half + 1)];
          ctx.lineCap = 'round';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py - 11);
          ctx.stroke();
          ctx.strokeStyle = '#e9c98c';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = '#e8483f';
          ellipse(ctx, px, py - 11, 2.4, 2.4);
          ctx.fill();
        }
      }
      if (this.task() === 'river' && this.riverHolding()) {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 3.5;
        for (let i = 0; i < n; i++) {
          if (depth(i) >= RIVER_SPITS) continue;
          const [x, y] = RIVER_STRETCHES[i];
          ellipse(ctx, x, y, 24 + pulse * 3, 12 + pulse * 1.5);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  protected override drawThings(
    add: (x: number, y: number, draw: () => void) => void,
    seeThrough: (x: number, y: number, size: number) => number,
    pulse: number,
  ) {
    super.drawThings(add, seeThrough, pulse);
    const sv = this.riverSv;
    const ctx = this.ctx;
    const reached = this.reachedTask('river');
    this.drawThing(add, 'river-table', 'zandtafel', RIVER_TABLE, RIVER_TABLE_H, reached && sv.table);

    // The spade stands in the ground, leaning a little, with a clod of earth at its foot.
    if (this.riverSpadeHome() && !this.landing('river-spade')) {
      const [x, y] = RIVER_SPADE;
      add(x, y, () => {
        const w = this.wob('river-spade');
        ctx.fillStyle = 'rgba(92,70,42,.55)';
        ellipse(ctx, x, y - 1, 12, 5);
        ctx.fill();
        this.sprite('graafschep', x, y + 5, RIVER_SPADE_H, { rot: 0.14 + w.rot, lift: w.lift, scale: w.scale, shadow: false });
      });
    }

    // The inlet gate: its board goes up when you open it.
    const [gx, gy] = RIVER_GATE;
    add(gx, gy + 10, () => {
      const w = this.wob('river-gate');
      const q = sv.inlet ? clamp((this.time - this.riverOpenedAt) / RIVER_GATE_T) : 0;
      const o = { rot: w.rot, lift: w.lift, scale: w.scale, shadow: false };
      if (q < 1) this.sprite('inlaat', gx, gy + 12, RIVER_GATE_H, { ...o, alpha: 1 });
      if (q > 0) this.sprite('inlaat-open', gx, gy + 12, RIVER_GATE_H, { ...o, alpha: q });
      if (reached && sv.inlet && q >= 1) this.drawTick(gx + 24, gy - RIVER_GATE_H + 6, 0);
    });

    // The sheep. One that nibbles dips its head; standing in the water they have rings around their feet.
    this.riverFlock.forEach((s, i) => {
      add(s.x, s.y, () => {
        const w = this.wob(`river-sheep-${i}`);
        const trot = s.moving ? Math.abs(Math.sin(s.step)) * 4 : 0;
        const left = s.nibble - this.time;
        const nibble = !s.moving && left > 0 && left < 1.6 ? Math.sin((1.6 - left) * Math.PI * 4) * 0.07 + 0.1 : 0;
        if (!s.moving && this.riverFlooded(s.x, s.y)) {
          ctx.strokeStyle = 'rgba(255,255,255,.7)';
          ctx.lineWidth = 2;
          ellipse(ctx, s.x, s.y - 1, 17 + Math.sin(this.time * 2 + i) * 2, 6);
          ctx.stroke();
        }
        this.sprite('schaap', s.x, s.y, RIVER_SHEEP_H, { flip: !s.flip, lift: trot + w.lift, rot: (s.flip ? -1 : 1) * nibble });
      });
    });
  }
}

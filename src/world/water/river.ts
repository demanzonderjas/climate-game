import { fmt } from '../../i18n';
import { play, voice, type Ground } from '../../lib/sound';
import { ellipse, INK } from '../draw';
import type { Circle, Inter, Offer } from '../engine';
import type { P } from '../geo';
import { clamp, ease, mix, rnd } from '../waterland';
import type { Add, InView, JobCard, SeeThrough, Target, WaterFeature, WaterKit } from './feature';
import {
  RIVER_ART, RIVER_CHANNEL_HALF, RIVER_COURSE, RIVER_GATE, RIVER_GATE_H, RIVER_GATE_U, RIVER_MOUND, RIVER_MOUND_SPOTS, RIVER_SHEEP, RIVER_SHEEP_H,
  RIVER_SPADE, RIVER_SPADE_H, RIVER_STRETCHES, RIVER_TABLE, RIVER_TABLE_H, RIVER_THINGS,
} from './riverMap';
import type { RiverText } from './riverText';
import { s, W_RIVER } from './spread';

// Job 6: room for the river: the sand table, the side channel, the sheep to the mound, the inlet. See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('river'),
// its ops are 'river.x', and it reaches the game through its kit `k`. The engine has it as `river`.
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
const RIVER_FIELD = { x0: s(505), x1: s(1348), y0: s(1284), y1: W_RIVER - 69 };
/** How long the inlet gate takes to open. */
const RIVER_GATE_T = 0.9;

type RiverSheep = { x: number; y: number; flip: boolean; moving: boolean; step: number; nibble: number };

export class RiverFeature implements WaterFeature {
  protected text: RiverText;
  private sv: RiverSave;
  /** The sheep in the floodplain, and the trail you walked while they follow you (null: they are not following). */
  private flock: RiverSheep[] = [];
  private trail: P[] | null = null;
  /** The flock stopped at the edge of the floodplain (told once each time). */
  private stayed = false;
  /** How far the water has run through the channel (in stretches, 0-8), and how full the channel is (0-1). */
  private front = 0;
  private depth = 0;
  private seen = false;
  /** You wade through the channel. */
  private wading = false;
  /** When the inlet was opened (the gate goes up), and a line to say once the weather has turned. */
  private openedAt = -9;
  private say = '';
  private told = new Set<string>();
  private baaAt = 0;

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.river;
    this.k.load(RIVER_ART);
    this.sv = this.k.part('river', riverFresh());
    this.flockHome();
  }

  // ---------- for the storm drill ----------

  /** The side channel is dug from end to end. */
  channelDug(): boolean {
    return this.sv.dug.every((n) => n >= RIVER_SPITS);
  }

  /** The whole flock stands on the mound. */
  sheepSafe(): boolean {
    return this.sv.mound && this.flock.every((s, i) => Math.hypot(s.x - RIVER_MOUND_SPOTS[i][0], s.y - RIVER_MOUND_SPOTS[i][1]) < 24);
  }

  /** Sends the flock to the mound (`on`) or back to the grass by the river: they walk there by themselves. */
  sheepToMound(on: boolean) {
    this.trail = null;
    if (this.sv.mound === on) return;
    this.sv.mound = on;
    this.k.save();
  }

  // ---------- helpers ----------

  private holding(): boolean {
    const c = this.k.s.carry;
    return c?.kind === 'thing' && c.tag === RIVER_SPADE_TAG;
  }

  /** The spade stands at its place: not in your hands, and not put down somewhere. */
  private spadeHome(): boolean {
    return !this.holding() && !this.spadeLies();
  }

  private spadeLies(): { x: number; y: number } | null {
    return this.k.droppedHere().find((d) => d.carry.kind === 'thing' && d.carry.tag === RIVER_SPADE_TAG) ?? null;
  }

  private dugCount(): number {
    return this.sv.dug.filter((n) => n >= RIVER_SPITS).length;
  }

  /** The inlet is open and the channel is whole: water can run through. */
  private open(): boolean {
    return this.sv.inlet && this.channelDug();
  }

  /** A place on the course of the channel: `u` runs from 0 (the inlet) to 8 (the outlet), a little beyond both too. */
  private at(u: number): P {
    const i = Math.min(RIVER_COURSE.length - 2, Math.max(0, Math.floor(u)));
    const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
    return [a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i)];
  }

  /** The course from `u0` to `u1`, as corners to draw a line through. */
  private line(u0: number, u1: number): P[] {
    const pts: P[] = [this.at(u0)];
    for (let k = Math.floor(u0) + 1; k < u1 && k < RIVER_COURSE.length - 1; k++) if (k > 0) pts.push(RIVER_COURSE[k]);
    pts.push(this.at(u1));
    return pts;
  }

  /** How high the river stands above where the channel begins to take water (0-1). */
  private high(): number {
    return clamp((this.k.levels().river - RIVER_FLOW_AT) / RIVER_FLOW_FULL);
  }

  /** The low place of the floodplain the channel runs through: a high river fills it, with or without a channel. */
  private flooded(x: number, y: number): boolean {
    const i = this.k.wd.basins.findIndex((b) => b.id === 'uiterwaard-west');
    if (i < 0 || this.k.fill[i] < 0.03) return false;
    const o = this.k.pool(i);
    return ((x - o.x) / o.rx) ** 2 + ((y - o.y) / o.ry) ** 2 < 1;
  }

  /** The parts of the course that carry water now, each with how full it is. */
  private wet(): { u0: number; u1: number; deep: number; runs: boolean }[] {
    const dug = this.sv.dug.map((n) => n >= RIVER_SPITS);
    const high = this.high();
    const wet: { u0: number; u1: number; deep: number; runs: boolean }[] = [];
    // Both ends lie open to the river: when it is high, it stands in them up to the gate and a little way in at the outlet.
    if (high > 0.02 && dug[0]) wet.push({ u0: -0.2, u1: RIVER_GATE_U, deep: high, runs: false });
    if (high > 0.02 && dug[7] && !(this.open() && this.front >= 7.5)) wet.push({ u0: 7.55, u1: 8.2, deep: high, runs: false });
    // Through the open inlet the water runs on, as far as it has come.
    if (this.open() && this.front > RIVER_GATE_U && this.depth > 0.02) wet.push({ u0: -0.2, u1: Math.min(8.2, this.front), deep: this.depth, runs: true });
    // And when the whole floodplain stands under water, so does every stretch that lies in it.
    dug.forEach((d, i) => {
      const [x, y] = RIVER_STRETCHES[i];
      if (d && this.flooded(x, y)) wet.push({ u0: i, u1: i + 1, deep: 1, runs: false });
    });
    return wet;
  }

  /** Is there water in the channel at this place? */
  private wetAt(x: number, y: number): boolean {
    let best = -1;
    let least = RIVER_CHANNEL_HALF - 2;
    for (let i = 0; i < RIVER_COURSE.length - 1; i++) {
      const [a, b] = [RIVER_COURSE[i], RIVER_COURSE[i + 1]];
      const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
      const q = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / len2);
      const d = Math.hypot(x - a[0] - (b[0] - a[0]) * q, y - a[1] - (b[1] - a[1]) * q);
      if (d < least) [best, least] = [i + q, d];
    }
    return best >= 0 && this.wet().some((w) => best >= w.u0 && best <= w.u1 && w.deep > 0.25);
  }

  private inField(x: number, y: number): boolean {
    const f = RIVER_FIELD;
    return x > f.x0 && x < f.x1 && y > f.y0 && y < f.y1;
  }

  /** Where each sheep belongs now: on the mound, or in the grass by the river. */
  private homes(): P[] {
    return this.sv.mound ? RIVER_MOUND_SPOTS : RIVER_SHEEP;
  }

  /** Puts the flock where it belongs, at once. */
  private flockHome() {
    this.trail = null;
    this.flock = this.homes().map(([x, y], i) => ({ x, y, flip: i % 2 === 1, moving: false, step: 0, nibble: rnd(i + 3) * 6 }));
  }

  // ---------- the water in the channel, and the flock ----------

  ambient(dt: number) {
    this.waterOn(dt);
    this.flockOn(dt);
    if (this.say && !this.k.dialog) {
      this.k.note(this.say);
      this.say = '';
    }
  }

  private waterOn(dt: number) {
    const sv = this.sv;
    if (!this.k.wx) return;
    const open = this.open();
    const high = this.high();
    if (!this.seen) {
      // Arriving: the water is where this weather has it.
      this.seen = true;
      this.depth = open ? high : 0;
      this.front = open && high > 0.05 && sv.flowed ? 8.2 : 0;
    }
    this.depth = ease(this.depth, open ? high : 0, 0.5 * dt, 0.1 * dt);
    if (open && high > 0.05) {
      const was = this.front;
      this.front = Math.min(8.2, Math.max(this.front, RIVER_GATE_U) + RIVER_RUN * dt);
      // It gurgles along while it finds its way.
      if (was < 8 && Math.floor(was * 2) !== Math.floor(this.front * 2)) {
        const [x, y] = this.at(this.front);
        this.k.sfx('gurgle', x, y, 700, { vol: 0.5 });
      }
    } else if (this.depth < 0.02) this.front = 0;

    // The inlet is open and the high water has not come through yet: it is on its way (test weather).
    if (sv.inlet && !sv.flowed) {
      if (this.k.wx !== 'storm' && this.k.wx !== 'rain' && this.k.time > this.openedAt + 2) this.k.setWeather('storm');
      if (this.front >= 8) {
        sv.flowed = true;
        const [x, y] = this.at(7.6);
        play('splash');
        if (!this.k.score('river', x, y - 40)) this.k.save();
      }
    }

    // Wading through the channel: slower, with rings around your feet.
    const was = this.wading;
    this.wading = !this.k.punting && this.k.wading < 0 && this.wetAt(this.k.p.x, this.k.p.y);
    if (this.wading) {
      if (!was) play('splash', { vol: 0.6 });
      if (this.k.p.moving && this.k.time > this.k.nextStep) {
        this.k.rings.push({ x: this.k.p.x + (Math.random() - 0.5) * 10, y: this.k.p.y + 2, t0: this.k.time, big: 1.3 });
        this.k.nextStep = this.k.time + 0.22;
      }
      if (!this.told.has('wade') && !this.k.dialog && sv.flowed) {
        this.told.add('wade');
        this.k.note(this.text.hints.wadeChannel ?? '');
      }
    }
  }

  speed(): number {
    return this.wading ? 0.62 : 1;
  }

  ground(): Ground | undefined {
    return this.wading ? 'water' : undefined;
  }

  private flockOn(dt: number) {
    const sv = this.sv;
    const H = this.text.hints;
    const p = this.k.p;
    const flock = this.flock;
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

    const trail = this.trail;
    if (trail) {
      const first = flock[0];
      // Gone far away (the boat, a jump in the testing screen): they stop following, and amble back by themselves.
      if (Math.hypot(p.x - first.x, p.y - first.y) > 520 || this.k.punting) {
        this.trail = null;
        return;
      }
      // They follow where you walked, but stay in the grass of the floodplain.
      const inField = this.inField(p.x, p.y);
      const last = trail[trail.length - 1];
      if (inField && (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 10)) trail.push([p.x, p.y]);
      if (!inField && !this.stayed && Math.hypot(p.x - first.x, p.y - first.y) > 110) {
        this.stayed = true;
        this.k.note(H.stay ?? '');
      }
      if (inField) this.stayed = false;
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
        this.trail = null;
        sv.mound = true;
        this.baa(first.x, first.y);
        this.k.note(H.onMound ?? '');
        if (!sv.sheep) {
          sv.sheep = true;
          if (!this.k.score('river', mx, my - 70)) this.k.save();
        } else this.k.save();
      }
      return;
    }

    // By themselves: each to its own place, and there they graze.
    const homes = this.homes();
    flock.forEach((s, i) => {
      walk(s, homes[i][0], homes[i][1], RIVER_AMBLE, 2);
      if (!s.moving && this.k.time > s.nibble) s.nibble = this.k.time + 5 + rnd(i + Math.floor(this.k.time)) * 6;
    });
    // The river is high and they still stand in the low grass: wet feet.
    if (!sv.mound && this.k.reachedTask('river') && !this.k.dialog && !this.told.has('wet') && flock.some((s) => this.flooded(s.x, s.y)) && Math.hypot(p.x - flock[0].x, p.y - flock[0].y) < 700) {
      this.told.add('wet');
      this.baa(flock[0].x, flock[0].y);
      this.k.note(H.wetSheep ?? '');
    }
  }

  private baa(x: number, y: number) {
    if (this.k.time < this.baaAt) return;
    this.baaAt = this.k.time + 1.2;
    const vol = this.k.hears(x, y, 700);
    if (vol > 0.02) voice('schaap', { vol });
  }

  // ---------- what you can do ----------

  solids(): Circle[] {
    return this.k.solidsOf(RIVER_THINGS);
  }

  offers(offer: Offer) {
    if (!this.k.reachedTask('river')) return;
    const L = this.text.labels;
    const sv = this.sv;
    const busy = this.k.task() === 'river';
    const [tx, ty] = RIVER_TABLE;
    this.k.offerIsle(offer, tx, ty, 96, 'river.table', L.table, 'zandtafel', RIVER_TABLE_H, { pic: { art: 'zandtafel', h: RIVER_TABLE_H } });
    // The spade: to take, and to put back when the digging is done.
    const [sx, sy] = RIVER_SPADE;
    if (this.spadeHome() && !this.channelDug()) this.k.offerIsle(offer, sx, sy, 62, 'river.spade', L.spade, 'graafschep', RIVER_SPADE_H);
    if (this.holding() && this.channelDug()) this.k.offerIsle(offer, sx, sy, 62, 'river.back', L.back, 'graafschep', 20);
    // The stretches still to dig.
    if (busy) {
      sv.dug.forEach((n, i) => {
        const [x, y] = RIVER_STRETCHES[i];
        if (n < RIVER_SPITS) this.k.offerIsle(offer, x, y, 46, 'river.dig', L.dig, 'graafschep', 24, { i, done: n, of: RIVER_SPITS });
      });
    }
    // The sheep: to lead to the mound while they graze by the river; otherwise just to stroke.
    this.flock.forEach((s, i) => {
      if (this.trail) return;
      const lead = !sv.mound && !s.moving;
      this.k.offerIsle(offer, s.x, s.y, 58, lead ? 'river.come' : 'river.pet', lead ? L.come : L.pet, 'schaap', RIVER_SHEEP_H, { i });
    });
    // The inlet gate: to open; and once the job is done, to call the high water again and watch.
    const [gx, gy] = RIVER_GATE;
    if (!sv.inlet) this.k.offerIsle(offer, gx, gy, 66, 'river.inlet', L.inlet, 'inlaat', RIVER_GATE_H);
    else if (sv.flowed && this.high() < 0.05) this.k.offerIsle(offer, gx, gy, 66, 'river.test', L.test, 'inlaat-open', RIVER_GATE_H);
  }

  act(a: Inter): boolean {
    if (!a.isle!.op.startsWith('river.')) return false;
    this.doAct(a);
    return true;
  }

  private doAct(a: Inter) {
    const act = a.isle!;
    const sv = this.sv;
    const H = this.text.hints;
    switch (act.op) {
      case 'river.table': {
        this.k.face(RIVER_TABLE[0], RIVER_TABLE[1]);
        this.k.poked.set('river-table', { t0: this.k.time, how: 'bounce' });
        return this.k.openScreen('river.table');
      }
      case 'river.spade': {
        const [x, y] = RIVER_SPADE;
        this.k.face(x, y);
        if (!sv.table) return this.k.hint(H.tableFirst ?? '');
        if (this.k.s.carry) return this.k.hint(this.k.handsFull());
        this.k.pickUp({ kind: 'thing', art: 'graafschep', tag: RIVER_SPADE_TAG }, x, y - 30);
        this.k.note(H.gotSpade ?? '');
        this.k.save();
        return;
      }
      case 'river.back': {
        const [x, y] = RIVER_SPADE;
        this.k.face(x, y);
        this.k.putDown('river-spade', x, y - 30, () => {
          play('thud');
          this.k.poked.set('river-spade', { t0: this.k.time, how: 'shake' });
        });
        this.k.save();
        return;
      }
      case 'river.dig': {
        const i = act.i ?? -1;
        if (i < 0 || sv.dug[i] >= RIVER_SPITS) return;
        const [x, y] = RIVER_STRETCHES[i];
        this.k.face(x, y);
        if (!sv.table) return this.k.hint(H.tableFirst ?? '');
        if (!this.holding()) return this.k.hint(H.needSpade ?? '');
        // Still busy with the spit before this one.
        if (this.k.anim) return;
        this.k.act('dig', 0.5, { kind: 'tool', art: 'graafschep' }, () => {
          sv.dug[i] += 1;
          this.k.burst(x, y - 6, 8, '#8a6a48');
          play('thud', { vol: 0.6 });
          if (sv.dug[i] < RIVER_SPITS) {
            if (!this.told.has('sod')) {
              this.told.add('sod');
              this.k.note(H.sod ?? '');
            }
            return this.k.save();
          }
          const n = this.dugCount();
          const all = n >= RIVER_STRETCHES.length;
          this.k.note(all ? (sv.sheep ? H.allDugGate : H.allDug) ?? '' : fmt(H.dug ?? '', { n, of: RIVER_STRETCHES.length }));
          if (!this.k.score('river', x, y - 30)) this.k.save();
        });
        return;
      }
      case 'river.come': {
        const s = this.flock[act.i ?? 0];
        this.k.face(s.x, s.y);
        this.baa(s.x, s.y);
        if (!sv.table) return this.k.hint(H.tableFirst ?? '');
        // The one you called goes first.
        const i = this.flock.indexOf(s);
        this.flock.unshift(...this.flock.splice(i, 1));
        this.trail = [];
        this.stayed = false;
        this.flock.forEach((_, k) => this.k.poked.set(`river-sheep-${k}`, { t0: this.k.time + k * 0.08, how: 'hop' }));
        play('good');
        this.k.note(H.follow ?? '');
        return;
      }
      case 'river.pet': {
        const s = this.flock[act.i ?? 0];
        this.k.face(s.x, s.y);
        this.baaAt = 0;
        this.baa(s.x, s.y);
        this.k.poked.set(`river-sheep-${act.i ?? 0}`, { t0: this.k.time, how: 'hop' });
        return;
      }
      case 'river.inlet': {
        const [x, y] = RIVER_GATE;
        this.k.face(x, y);
        this.k.poked.set('river-gate', { t0: this.k.time, how: 'shake' });
        if (!sv.table) return this.k.hint(H.tableFirst ?? '');
        if (!this.channelDug()) return this.k.hint(H.digFirst ?? '');
        // The sheep come first: soon there is water where they graze.
        if (!sv.sheep) return this.k.hint(H.sheepFirst ?? '');
        sv.inlet = true;
        this.openedAt = this.k.time;
        // The wheel, and the board sliding up.
        play('ratchet', { dur: RIVER_GATE_T });
        play('creak', { at: 0.1, dur: RIVER_GATE_T });
        play('good', { at: RIVER_GATE_T });
        this.highWater(H.opened ?? '');
        this.k.save();
        return;
      }
      case 'river.test': {
        const [x, y] = RIVER_GATE;
        this.k.face(x, y);
        this.k.poked.set('river-gate', { t0: this.k.time, how: 'bounce' });
        play('tap');
        this.highWater(H.test ?? '');
        return;
      }
    }
  }

  /** Test weather: the high water comes now, so you see what the channel does. */
  private highWater(say: string) {
    if (this.k.wx !== 'storm') this.k.setWeather('storm');
    // Said once the weather has turned (the storm has a word of its own about branches in the water).
    this.say = say;
  }

  // ---------- the learning screen ----------

  tableSpec(): RiverTableSpec {
    return { again: this.sv.table };
  }

  /** The sand table closed: `ok` when all three rivers were tested and the driest one was found. */
  tableDone(ok: boolean) {
    const sv = this.sv;
    const [x, y] = RIVER_TABLE;
    this.k.poked.set('river-table', { t0: this.k.time, how: 'bounce' });
    if (!ok || sv.table) return;
    sv.table = true;
    this.k.note(this.text.hints.toSpade ?? '');
    if (!this.k.score('river', x, y - RIVER_TABLE_H)) this.k.save();
  }

  // ---------- the job card and the arrow ----------

  job(base: JobCard): JobCard | undefined {
    if (this.k.task() !== 'river' || this.k.s.carry?.kind === 'seed') return undefined;
    const text = this.k.jt(this.k.def.jobs[this.k.active()]).steps;
    const sv = this.sv;
    const n = this.dugCount();
    const of = RIVER_STRETCHES.length;
    const step = (k: number, done: boolean, vars: Record<string, string | number> = {}) => ({ text: fmt(text[k] ?? '', vars), done });
    return { ...base, steps: [step(0, sv.table), step(1, n >= of, { n, of }), step(2, sv.sheep), step(3, sv.inlet)] };
  }

  target(): Target | null | undefined {
    if (this.k.task() !== 'river' || this.k.s.carry?.kind === 'seed') return undefined;
    const sv = this.sv;
    if (!sv.table) return { x: RIVER_TABLE[0], y: RIVER_TABLE[1], h: RIVER_TABLE_H, wide: true };
    if (!this.channelDug()) {
      if (!this.holding()) {
        const lies = this.spadeLies();
        return lies ? { x: lies.x, y: lies.y, h: 40 } : { x: RIVER_SPADE[0], y: RIVER_SPADE[1], h: RIVER_SPADE_H };
      }
      const open = RIVER_STRETCHES.map(([x, y], i) => ({ x, y, i })).filter((s) => sv.dug[s.i] < RIVER_SPITS);
      const at = this.k.nearest(open);
      return at && { x: at.x, y: at.y, h: 20 };
    }
    if (!sv.sheep) {
      if (this.trail) return { x: RIVER_MOUND[0], y: RIVER_MOUND[1], h: 40, wide: true };
      const s = this.k.nearest(this.flock);
      return s && { x: s.x, y: s.y, h: RIVER_SHEEP_H };
    }
    if (!sv.inlet) return { x: RIVER_GATE[0], y: RIVER_GATE[1], h: RIVER_GATE_H };
    // The water is on its way: watch.
    return null;
  }

  // ---------- testing ----------

  debugJob(to: number) {
    this.k.resetPart(this.sv, riverFresh(to > this.k.jobOf('river')));
    if (this.k.s.dropped) this.k.s.dropped = this.k.s.dropped.filter((d) => !(d.carry.kind === 'thing' && d.carry.tag === RIVER_SPADE_TAG));
    this.flockHome();
    this.seen = false;
    this.openedAt = -9;
    this.say = '';
    this.told.clear();
    this.k.save();
  }

  // ---------- drawing ----------

  drawFlat(inView: InView, pulse: number) {
    if (inView(s(1060), s(1380), s(420))) this.drawChannel(pulse);
  }

  private drawChannel(pulse: number) {
    const ctx = this.k.ctx;
    const t = this.k.time;
    const sv = this.sv;
    const h = Math.min(1, this.k.shown / 100);
    const th = this.k.g.theme;
    const lv = this.k.levels();
    const tone = (two: [string, string]) => mix(two[0], two[1], h);
    const water = mix(tone(th.pond), '#8a8468', 0.24 * clamp((lv.river - 0.6) / 0.4));
    const mud = mix('#857861', '#a58d68', h);
    const earth = mix('#7d6247', '#96704a', h);
    const half = RIVER_CHANNEL_HALF;
    const reached = this.k.reachedTask('river');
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
    const ends = ([u0, u1]: [number, number]): P[] => this.line(u0 === 0 ? -0.16 : u0, u1 === n ? n + 0.16 : u1);
    for (const run of runs) line(this.line(run[0], run[1]), half * 2 + 6, tone(th.grassEdge), 'butt');
    // The bed lies lower: its north side is in the shade, the bottom lies a little to the south of it.
    for (const run of runs) line(ends(run), half * 2, mix(mud, '#3b2a1c', 0.42));
    ctx.translate(0, 3);
    for (const run of runs) line(ends(run), half * 2 - 6, mud);
    // The water in it.
    for (const w of this.wet()) {
      const wide = (half * 2 - 8) * (0.42 + 0.58 * w.deep);
      const pts = this.line(w.u0, w.u1);
      line(pts, wide, water);
      if (!w.runs) continue;
      // It runs west, back to the river: light streaks drift along, and a little foam where it comes first.
      ctx.setLineDash([14, 44]);
      ctx.lineDashOffset = -t * (26 + 34 * w.deep);
      line(pts, 3, `rgba(255,255,255,${0.25 + 0.2 * h})`);
      ctx.setLineDash([]);
      if (w.u1 < 8) {
        const [fx, fy] = this.at(w.u1);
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
        const [x, y] = this.at(i + 0.3 + 0.4 * k);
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
      if (this.k.task() === 'river' && this.holding()) {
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

  drawThings(add: Add, _seeThrough: SeeThrough, _pulse: number) {
    const sv = this.sv;
    const ctx = this.k.ctx;
    const reached = this.k.reachedTask('river');
    this.k.drawThing(add, 'river-table', 'zandtafel', RIVER_TABLE, RIVER_TABLE_H, reached && sv.table);

    // The spade stands in the ground, leaning a little, with a clod of earth at its foot.
    if (this.spadeHome() && !this.k.landing('river-spade')) {
      const [x, y] = RIVER_SPADE;
      add(x, y, () => {
        const w = this.k.wob('river-spade');
        ctx.fillStyle = 'rgba(92,70,42,.55)';
        ellipse(ctx, x, y - 1, 12, 5);
        ctx.fill();
        this.k.sprite('graafschep', x, y + 5, RIVER_SPADE_H, { rot: 0.14 + w.rot, lift: w.lift, scale: w.scale, shadow: false });
      });
    }

    // The inlet gate: its board goes up when you open it.
    const [gx, gy] = RIVER_GATE;
    add(gx, gy + 10, () => {
      const w = this.k.wob('river-gate');
      const q = sv.inlet ? clamp((this.k.time - this.openedAt) / RIVER_GATE_T) : 0;
      const o = { rot: w.rot, lift: w.lift, scale: w.scale, shadow: false };
      if (q < 1) this.k.sprite('inlaat', gx, gy + 12, RIVER_GATE_H, { ...o, alpha: 1 });
      if (q > 0) this.k.sprite('inlaat-open', gx, gy + 12, RIVER_GATE_H, { ...o, alpha: q });
      if (reached && sv.inlet && q >= 1) this.k.drawTick(gx + 24, gy - RIVER_GATE_H + 6, 0);
    });

    // The sheep. One that nibbles dips its head; standing in the water they have rings around their feet.
    this.flock.forEach((s, i) => {
      add(s.x, s.y, () => {
        const w = this.k.wob(`river-sheep-${i}`);
        const trot = s.moving ? Math.abs(Math.sin(s.step)) * 4 : 0;
        const left = s.nibble - this.k.time;
        const nibble = !s.moving && left > 0 && left < 1.6 ? Math.sin((1.6 - left) * Math.PI * 4) * 0.07 + 0.1 : 0;
        if (!s.moving && this.flooded(s.x, s.y)) {
          ctx.strokeStyle = 'rgba(255,255,255,.7)';
          ctx.lineWidth = 2;
          ellipse(ctx, s.x, s.y - 1, 17 + Math.sin(this.k.time * 2 + i) * 2, 6);
          ctx.stroke();
        }
        this.k.sprite('schaap', s.x, s.y, RIVER_SHEEP_H, { flip: !s.flip, lift: trot + w.lift, rot: (s.flip ? -1 : 1) * nibble });
      });
    });
  }
}

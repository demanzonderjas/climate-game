import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { drawPerson } from '../doll';
import { ellipse, INK, type Look } from '../draw';
import type { Circle, Inter, Offer, Poke } from '../engine';
import type { P } from '../geo';
import type { IsleEngine } from '../isle';
import { clamp, mix, rnd } from '../waterland';
import { smooth } from '../waterGeo';
import { RiverEngine } from './river';
import {
  DUNE_ART, DUNE_CRATE, DUNE_CRATE_H, DUNE_CUTS, DUNE_FAN, DUNE_FAN_H, DUNE_FENCE_H, DUNE_FENCE_SPOTS, DUNE_FENCES, DUNE_GATE, DUNE_GAUGE, DUNE_GAUGE_H,
  DUNE_GROWN, DUNE_PATCH, DUNE_PATCHES, DUNE_PATH, DUNE_SIGN_H, DUNE_SIGNS, DUNE_THINGS, DUNE_TRAY, DUNE_WHEEL, DUNE_WHEEL_H,
} from './duneMap';
import type { DuneText } from './duneText';
import { s } from './spread';

// Job 7: the coast: the fan test, marram grass, sand fences, the tide gate. See docs/waterland-plan.md.
//
// A layer of Waterland's engine: it extends the layer before it and overrides the hooks it needs, always
// calling `super`. Everything it adds is named after its task (members `dune...`, ops 'dune.x', save
// part 'dune'), so the layers never clash.
//
// The two dunes beside the gap are trampled bare: their sand blows away, and walkers cross them along three
// short cuts. First the fan test shows why (DuneWind.tsx). Then, in any order: plant marram grass on every
// bare patch (a tray from the cart plants four), set the four sand fences on the shoulders of the gap, and
// close the three short cuts with a sign, so the walkers keep to the one path. When all that is done the wind
// comes, and the sand stays put. Last comes the tide gate where the river meets the sea (DuneTide.tsx): read
// the gauge and Sami's forecast, and shut the gate when the two together reach the red line. Then the storm
// comes, and stays until you have looked at the gauge beside the gate: the sea stands high, the river behind
// the doors stays low. (The job ends there and not a step earlier, because the next job brings its own weather
// the moment it begins.) Afterwards the wheel beside the gate opens and shuts it whenever you like.

/**
 * What is saved of this job. `windy`: the test wind has come. `gate`: the tide gate screen is done. `seen`: you
 * looked at the gauge in the storm that came after it. `shut`: the gate is shut now.
 */
type DuneSave = { fan: boolean; planted: boolean[]; fences: boolean[]; cuts: boolean[]; windy: boolean; gate: boolean; seen: boolean; shut: boolean };
const duneFresh = (done = false): DuneSave => ({
  fan: done,
  planted: DUNE_PATCHES.map(() => done),
  fences: DUNE_FENCE_SPOTS.map(() => done),
  cuts: DUNE_CUTS.map(() => done),
  windy: done,
  gate: done,
  seen: done,
  shut: false,
});

/** What the fan test and the tide gate screens need: whether they were done before. */
export type DuneScreenSpec = { again: boolean };

/** What you carry in this job, by what its tag says, and its picture. */
const DUNE_HELD = { tray: 'helmgras-bak', fence: 'stuifscherm', sign: 'duinbord' } as const;
type DuneHeld = keyof typeof DUNE_HELD;
/** How tall the tufts of marram grass and a fence that stands are drawn. */
const TUFT_H = 50;
const FENCE_UP_H = 46;
/** Where the three tufts of a patch stand, from its middle. */
const TUFTS: P[] = [[-34, 4], [2, -10], [36, 8]];
/** How long the doors of the gate take to swing, and how long a leaf is. */
const GATE_T = 1.6;
/** A walker on the dunes: on the way up a route, at the beach, on the way back, or away for a moment. */
type Walker = { look: Look; route: P[]; len: number; at: number; dir: 1 | -1; wait: number; cut: number; seen: number };
const WALK_V = 62;
/** How `passerby` knows a walker in the dunes: this and its number. */
const DUNE_WALKER = 'dune-walker:';
const WALKERS: Look[] = [
  { skin: '#f3bd8c', hair: '#5a3a24', shirt: '#e8483f', pants: '#3b4f7a', shoes: '#2b1d14', cut: 'long', body: 'adult', bottom: 'shorts' },
  { skin: '#8a5a3c', hair: '#1f1611', shirt: '#ffd23f', pants: '#55698a', shoes: '#ffffff', cut: 'curls' },
  { skin: '#ffd9bd', hair: '#d9a441', shirt: '#7bd389', pants: '#8a5a34', shoes: '#2b1d14', cut: 'tails', body: 'adult', top: 'stripes' },
];

const lengthOf = (line: P[]) => line.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - line[i][0], y - line[i][1]), 0);
/** The place `at` far along a line, and the way it runs there. */
const along = (line: P[], at: number): { x: number; y: number; dx: number; dy: number } => {
  let left = Math.max(0, at);
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1];
    const dx = line[i][0] - ax;
    const dy = line[i][1] - ay;
    const d = Math.hypot(dx, dy) || 1;
    if (left <= d || i === line.length - 1) {
      const u = Math.min(1, left / d);
      return { x: ax + dx * u, y: ay + dy * u, dx: dx / d, dy: dy / d };
    }
    left -= d;
  }
  return { x: line[0][0], y: line[0][1], dx: 0, dy: -1 };
};
const soft = (q: number) => q * q * (3 - 2 * q);

export class DuneEngine extends RiverEngine {
  protected duneText: DuneText;
  private dune: DuneSave;
  /** How far the gate's doors are shut (0 open, 1 shut): it swings towards what `dune.shut` says. */
  private duneGateQ = 0;
  /** When each patch was planted, each fence set and each short cut closed (this visit): they pop in, and the track fades. */
  private dunePlantedAt = new Map<number, number>();
  private duneSetAt = new Map<number, number>();
  private duneClosedAt = new Map<number, number>();
  private duneWalkers: Walker[] = [];
  private duneTracks: P[][] = DUNE_CUTS.map((c) => smooth(c.track, 6));
  private dunePathLine: P[] = smooth(DUNE_PATH, 6);
  private duneTrackPaths: Path2D[];
  private dunePathPath: Path2D;

  constructor(...args: ConstructorParameters<typeof RiverEngine>) {
    super(...args);
    this.duneText = this.wt.parts.dune;
    this.load(DUNE_ART);
    const sv = (this.dune = this.part('dune', duneFresh()));
    // A save from a map with other numbers of patches, fences or short cuts.
    const fit = (list: boolean[] | undefined, n: number) => Array.from({ length: n }, (_, i) => !!list?.[i]);
    sv.planted = fit(sv.planted, DUNE_PATCHES.length);
    sv.fences = fit(sv.fences, DUNE_FENCE_SPOTS.length);
    sv.cuts = fit(sv.cuts, DUNE_CUTS.length);
    sv.seen = !!sv.seen;
    this.duneGateQ = sv.shut ? 1 : 0;
    const trace = (line: P[]) => {
      const path = new Path2D();
      line.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
      return path;
    };
    this.duneTrackPaths = this.duneTracks.map(trace);
    this.dunePathPath = trace(this.dunePathLine);
    this.duneWalkers = WALKERS.map((look, i) => ({ look, route: this.dunePathLine, len: lengthOf(this.dunePathLine), at: 0, dir: 1, wait: 1.5 + i * 3.2, cut: -1, seen: 0 }));
  }

  // ---------- for the other layers ----------

  /** Is the tide gate shut now? */
  duneGateShut(): boolean {
    return this.dune.shut;
  }

  /** Shuts or opens the tide gate (the storm drill does this from its plan). */
  duneSetGate(shut: boolean) {
    if (this.dune.shut === shut) return;
    this.dune.shut = shut;
    const mid = (DUNE_GATE.north + DUNE_GATE.south) / 2;
    this.sfx('creak', DUNE_GATE.x, mid, 900, { dur: GATE_T });
    this.sfx('thump', DUNE_GATE.x, mid, 900, { at: GATE_T, vol: 0.7 });
    this.save();
  }

  // ---------- how far the work is ----------

  private duneCount(list: boolean[]): number {
    return list.filter(Boolean).length;
  }

  private duneSlopeDone(): boolean {
    return this.dune.planted.every(Boolean);
  }

  private duneFencesDone(): boolean {
    return this.dune.fences.every(Boolean);
  }

  private duneCutsDone(): boolean {
    return this.dune.cuts.every(Boolean);
  }

  private duneDunesDone(): boolean {
    return this.duneSlopeDone() && this.duneFencesDone() && this.duneCutsDone();
  }

  /** What of this job is in your hands: 'tray' (with how many plants are left in it), 'fence' or 'sign'. */
  private duneHold(): { what: DuneHeld; n: number } | null {
    const c = this.carried();
    if (c?.kind !== 'dune') return null;
    const [what, n] = c.id.split('-');
    return what in DUNE_HELD ? { what: what as DuneHeld, n: Number(n) || 0 } : null;
  }

  private duneTake(what: DuneHeld, n: number, x: number, y: number) {
    this.pickUp({ kind: 'thing', art: DUNE_HELD[what], tag: `dune:-1:${what}-${n}` }, x, y);
  }

  /** How many of these lie on the ground somewhere, put down. */
  private duneLying(what: DuneHeld): number {
    return this.droppedHere().filter((d) => d.carry.kind === 'thing' && d.carry.tag.startsWith(`dune:-1:${what}-`)).length;
  }

  /** How many fences or signs still lie on their stack: the ones in your hands or put down somewhere are not there. */
  private duneStack(what: 'fence' | 'sign'): number {
    const list = what === 'fence' ? this.dune.fences : this.dune.cuts;
    return list.length - this.duneCount(list) - (this.duneHold()?.what === what ? 1 : 0) - this.duneLying(what);
  }

  /** Takes these out of your hands and off the ground: there is nothing left to do with them. */
  private duneClear(what?: DuneHeld) {
    const s = this.s;
    const mine = (tag: string) => tag.startsWith(what ? `dune:-1:${what}-` : 'dune:-1:');
    if (s.carry?.kind === 'thing' && mine(s.carry.tag)) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.isleIndex && d.carry.kind === 'thing' && mine(d.carry.tag)));
  }

  /** A step of the job is done. When all three of the dunes are: the wind comes, to show that the sand stays. */
  private duneStep(x: number, y: number, said: string) {
    const H = this.duneText.hints;
    const sv = this.dune;
    if (!this.score('dune', x, y)) this.save();
    if (this.duneDunesDone() && !sv.windy) {
      sv.windy = true;
      this.setWeather('wind');
      this.note(H.windTest ?? '');
      this.save();
    } else this.note(said);
  }

  // ---------- what you can do ----------

  protected override solids(): Circle[] {
    const list = super.solids();
    return this.punting ? list : [...list, ...this.solidsOf(DUNE_THINGS)];
  }

  /** Marram grass that grows (planted or always there): a tap tells again what it is good for. */
  protected override scenery(poke: (p: Poke, range?: number) => void) {
    super.scenery(poke);
    const grass = (key: string, x: number, y: number) =>
      poke({ key, x, y: y + 8, tall: TUFT_H + 6, art: 'helmgras', verb: 'look', how: 'shake', say: 'helmgras', colour: '#a9c48f', wide: 56 });
    DUNE_GROWN.forEach(([x, y], k) => grass(`helm:g${k}`, x, y));
    DUNE_PATCHES.forEach(([x, y], i) => this.dune.planted[i] && grass(`helm:p${i}`, x, y));
  }

  /** The people walking to the beach: names and looks of their own. */
  protected override passerby(who: string): { name: string; look: Look; kind: 'kid' | 'adult' | 'old'; walker?: number } | null {
    if (!who.startsWith(DUNE_WALKER)) return super.passerby(who);
    const i = Number(who.slice(DUNE_WALKER.length));
    const w = this.duneWalkers[i];
    if (!w) return null;
    const kind = w.look.body === 'adult' ? 'adult' : 'kid';
    const names = this.t.world.chatter.names[kind];
    return { name: names[(i * 7 + 3) % names.length], look: w.look, kind };
  }

  protected override offers(offer: Offer) {
    super.offers(offer);
    // The walkers on their way to the beach (not while they are still out of sight at the foot of the dunes).
    this.duneWalkers.forEach((w, i) => {
      if ((w.wait > 0 && w.at <= 0) || w.at < 30) return;
      const o = along(w.route, w.at);
      this.offerChat(offer, `${DUNE_WALKER}${i}`, o.x, o.y, w.look);
    });
    if (!this.reachedTask('dune')) return;
    const L = this.duneText.labels;
    const sv = this.dune;
    const hold = this.duneHold()?.what;

    this.offerIsle(offer, DUNE_FAN[0], DUNE_FAN[1], 86, 'dune.fan', (sv.fan ? L.fanAgain : L.fan) ?? '', 'windproef', DUNE_FAN_H, { pic: { art: 'windproef', h: DUNE_FAN_H } });

    if (!this.duneSlopeDone()) {
      if (hold !== 'tray') this.offerIsle(offer, DUNE_CRATE[0], DUNE_CRATE[1], 84, 'dune.tray', L.tray ?? '', 'helmgras-bak', DUNE_CRATE_H);
      DUNE_PATCHES.forEach(([x, y], i) => {
        if (sv.planted[i]) return;
        if (hold === 'tray') this.offerIsle(offer, x, y, DUNE_PATCH.reach, 'dune.plant', L.plant ?? '', 'helmgras', 24, { i });
        else if (!this.s.carry) this.offerIsle(offer, x, y, 40, 'dune.bare', L.bare ?? '', 'helmgras', 24, { i });
      });
    }
    if (!this.duneFencesDone()) {
      if (hold !== 'fence' && this.duneStack('fence') > 0) this.offerIsle(offer, DUNE_FENCES[0], DUNE_FENCES[1], 80, 'dune.fence', L.fence ?? '', 'stuifscherm', DUNE_FENCE_H);
      DUNE_FENCE_SPOTS.forEach(([x, y], i) => {
        if (sv.fences[i] || this.landing(`dune-fence-${i}`)) return;
        if (hold === 'fence') this.offerIsle(offer, x, y, 66, 'dune.set', L.set ?? '', 'stuifscherm', 30, { i });
        else if (!this.s.carry) this.offerIsle(offer, x, y, 40, 'dune.spot', L.spot ?? '', 'stuifscherm', 30, { i });
      });
    }
    if (!this.duneCutsDone()) {
      if (hold !== 'sign' && this.duneStack('sign') > 0) this.offerIsle(offer, DUNE_SIGNS[0], DUNE_SIGNS[1], 78, 'dune.sign', L.sign ?? '', 'duinbord', DUNE_SIGN_H);
      DUNE_CUTS.forEach((c, i) => {
        if (sv.cuts[i] || this.landing(`dune-sign-${i}`)) return;
        const [x, y] = c.sign;
        if (hold === 'sign') this.offerIsle(offer, x, y, 66, 'dune.close', L.close ?? '', 'duinbord', 30, { i });
        else if (!this.s.carry) this.offerIsle(offer, x, y, 40, 'dune.cut', L.cut ?? '', 'duinbord', 30, { i });
      });
    }
    // The tide gate: the wheel that moves its doors, and the gauge in the water (read from the bank).
    const [wx, wy] = DUNE_WHEEL;
    this.offerIsle(offer, wx, wy, 78, 'dune.wheel', (!sv.gate ? L.gate : sv.shut ? L.openIt : L.shutIt) ?? '', 'sluiswiel', DUNE_WHEEL_H);
    const [gx, gy] = DUNE_GAUGE;
    this.offerIsle(offer, gx, DUNE_GATE.north - 14, 52, 'dune.gauge', (!sv.gate ? L.gate : this.duneToLook() ? L.look : L.gateAgain) ?? '', 'peilpaal', 30, { hit: { x: gx, y: gy, tall: DUNE_GAUGE_H } });
  }

  /** A tray of marram grass, a fence or a sign from the cart gets a sum first now and then (see Engine.sumGate). */
  protected override pickupArt(a: Inter): string | null {
    const op = a.isle?.op;
    if (op !== 'dune.tray' && op !== 'dune.fence' && op !== 'dune.sign') return super.pickupArt(a);
    if (this.s.carry || !this.dune.fan) return null;
    return DUNE_HELD[op === 'dune.tray' ? 'tray' : op === 'dune.fence' ? 'fence' : 'sign'];
  }

  protected override isleAct(a: Inter) {
    const act = a.isle!;
    if (!act.op.startsWith('dune.')) return super.isleAct(a);
    const sv = this.dune;
    const H = this.duneText.hints;
    const s = this.s;
    const i = act.i ?? -1;
    switch (act.op) {
      case 'dune.fan':
        this.face(DUNE_FAN[0], DUNE_FAN[1]);
        return this.openScreen('dune.wind');

      case 'dune.tray': {
        const [x, y] = DUNE_CRATE;
        this.face(x, y);
        if (!sv.fan) return this.hint(H.testFirst ?? '');
        if (s.carry) return this.hint(this.handsFull());
        this.poked.set('dune-cart', { t0: this.time, how: 'shake' });
        this.duneTake('tray', Math.min(DUNE_TRAY, sv.planted.length - this.duneCount(sv.planted)), x, y - DUNE_CRATE_H * 0.7);
        return this.note(H.trayTaken ?? '');
      }
      case 'dune.bare':
        return this.hint((sv.fan ? H.needTray : H.testFirst) ?? '');
      case 'dune.plant': {
        const hold = this.duneHold();
        if (hold?.what !== 'tray' || sv.planted[i]) return;
        const [x, y] = DUNE_PATCHES[i];
        const item = s.carry!;
        this.face(x, y);
        s.carry = null;
        play('dig');
        this.act('shake', 0.55, item, () => {
          sv.planted[i] = true;
          this.dunePlantedAt.set(i, this.time);
          play('rustle');
          play('grow', { at: 0.1 });
          this.burst(x, y - 16, 8, '#a9c48f');
          const open = sv.planted.length - this.duneCount(sv.planted);
          const left = Math.min(hold.n - 1, open);
          if (left > 0) s.carry = { kind: 'thing', art: DUNE_HELD.tray, tag: `dune:-1:tray-${left}` };
          if (!open) {
            // Every tray goes back on the cart.
            this.duneClear('tray');
            return this.duneStep(x, y - 40, H.slopeDone ?? '');
          }
          play('good');
          this.note(fmt((left > 0 ? H.planted : H.trayEmpty) ?? '', { n: open }));
          this.save();
        });
        return;
      }

      case 'dune.fence':
      case 'dune.sign': {
        const fence = act.op === 'dune.fence';
        const [x, y] = fence ? DUNE_FENCES : DUNE_SIGNS;
        this.face(x, y);
        if (!sv.fan) return this.hint(H.testFirst ?? '');
        if (s.carry) return this.hint(this.handsFull());
        this.poked.set(fence ? 'dune-fences' : 'dune-signs', { t0: this.time, how: 'shake' });
        this.duneTake(fence ? 'fence' : 'sign', 0, x, y - 30);
        return this.note((fence ? H.fenceTaken : H.signTaken) ?? '');
      }
      case 'dune.spot':
        return this.hint((sv.fan ? H.needFence : H.testFirst) ?? '');
      case 'dune.cut':
        return this.hint((sv.fan ? H.needSign : H.testFirst) ?? '');
      case 'dune.set': {
        if (this.duneHold()?.what !== 'fence' || sv.fences[i]) return;
        const [x, y] = DUNE_FENCE_SPOTS[i];
        this.face(x, y);
        this.putDown(`dune-fence-${i}`, x, y - 14, () => {
          sv.fences[i] = true;
          this.duneSetAt.set(i, this.time);
          // Knocked into the sand.
          play('thud');
          play('hammer', { at: 0.12, vol: 0.7 });
          this.burst(x, y - 8, 8, '#f6e2a8');
          const open = sv.fences.length - this.duneCount(sv.fences);
          if (!open) return this.duneStep(x, y - 50, H.fencesDone ?? '');
          play('good');
          this.note(fmt(H.fenceSet ?? '', { n: open }));
          this.save();
        });
        return;
      }
      case 'dune.close': {
        if (this.duneHold()?.what !== 'sign' || sv.cuts[i]) return;
        const [x, y] = DUNE_CUTS[i].sign;
        this.face(x, y);
        this.putDown(`dune-sign-${i}`, x, y - 20, () => {
          sv.cuts[i] = true;
          this.duneClosedAt.set(i, this.time);
          play('thud');
          play('hammer', { at: 0.12, vol: 0.7 });
          this.burst(x, y - 8, 8, '#f6e2a8');
          const open = sv.cuts.length - this.duneCount(sv.cuts);
          if (!open) return this.duneStep(x, y - 60, H.cutsDone ?? '');
          play('good');
          this.note(fmt(H.signSet ?? '', { n: open }));
          this.save();
        });
        return;
      }

      case 'dune.wheel': {
        const [x, y] = DUNE_WHEEL;
        this.face(x, y);
        if (!sv.gate) {
          if (!this.duneDunesDone()) return this.hint(H.dunesFirst ?? '');
          return this.openScreen('dune.tide');
        }
        // Yours to open and shut from now on. A word about whether that suits the weather.
        const shut = !sv.shut;
        this.poked.set('dune-wheel', { t0: this.time, how: 'spin' });
        play('ratchet', { dur: 0.6 });
        this.duneSetGate(shut);
        const high = this.levels().sea > 0.6;
        return this.note((shut ? (high ? H.gateShut : H.gateShutCalm) : high ? H.gateOpenStorm : H.gateOpen) ?? '');
      }
      case 'dune.gauge':
        this.face(DUNE_GAUGE[0], DUNE_GAUGE[1]);
        if (!sv.gate && !this.duneDunesDone()) return this.hint(H.dunesFirst ?? '');
        if (this.duneToLook()) {
          // The last thing of the job: the storm is here, and the gauge shows what the gate does.
          if (!sv.shut) return this.hint(H.shutFirst ?? '');
          sv.seen = true;
          play('good');
          if (!this.score('dune', DUNE_GAUGE[0], DUNE_GAUGE[1] - DUNE_GAUGE_H)) {
            this.note(H.held ?? '');
            this.save();
          }
          return;
        }
        return this.openScreen('dune.tide');
      default:
        return super.isleAct(a);
    }
  }

  // ---------- the learning screens ----------

  duneWindSpec(): DuneScreenSpec {
    return { again: this.dune.fan };
  }

  /** The fan test closed: `ok` when all three tests were seen. */
  duneWindDone(ok: boolean) {
    const sv = this.dune;
    this.poked.set('dune-fan', { t0: this.time, how: 'bounce' });
    if (!ok || sv.fan) return;
    sv.fan = true;
    if (!this.score('dune', DUNE_FAN[0], DUNE_FAN[1] - DUNE_FAN_H)) this.save();
  }

  duneTideSpec(): DuneScreenSpec {
    return { again: this.dune.gate };
  }

  /** The tide gate is read and shut, and the storm it was shut for has not been looked at yet. */
  private duneToLook(): boolean {
    return this.dune.gate && !this.dune.seen && this.task() === 'dune';
  }

  /** The tide gate screen closed: `ok` when every round was read right. The first time the gate shuts for real, and the storm comes. */
  duneTideDone(ok: boolean) {
    const sv = this.dune;
    this.poked.set('dune-wheel', { t0: this.time, how: 'spin' });
    if (!ok || sv.gate) return;
    sv.gate = true;
    this.duneSetGate(true);
    if (this.task() === 'dune') this.setWeather('storm');
    if (!this.score('dune', DUNE_WHEEL[0], DUNE_WHEEL[1] - DUNE_WHEEL_H)) this.save();
    if (this.duneToLook()) this.note(this.duneText.hints.stormCome ?? '');
  }

  // ---------- the job card and the arrow ----------

  protected override job(): ReturnType<IsleEngine['job']> {
    const base = super.job();
    if (this.task() !== 'dune' || this.s.carry?.kind === 'seed') return base;
    const text = this.jt(this.def.jobs[this.active()]).steps;
    const sv = this.dune;
    const step = (k: number, list: boolean[] | boolean) =>
      typeof list === 'boolean'
        ? { text: text[k] ?? '', done: list }
        : { text: fmt(text[k] ?? '', { n: this.duneCount(list), of: list.length }), done: list.every(Boolean) };
    return { ...base, steps: [step(0, sv.fan), step(1, sv.planted), step(2, sv.fences), step(3, sv.cuts), step(4, sv.gate), step(5, sv.seen)] };
  }

  protected override target(): { x: number; y: number; h: number; wide?: boolean } | null {
    if (this.task() !== 'dune' || this.s.carry?.kind === 'seed') return super.target();
    const sv = this.dune;
    const spot = ([x, y]: P, h: number) => ({ x, y, h });
    if (!sv.fan) return spot(DUNE_FAN, DUNE_FAN_H);
    const open = (list: boolean[], at: (i: number) => P) => {
      const best = this.nearest(list.map((done, i) => ({ done, x: at(i)[0], y: at(i)[1] })).filter((o) => !o.done));
      return best && { x: best.x, y: best.y, h: 24 };
    };
    const hold = this.duneHold()?.what;
    if (hold === 'tray') return open(sv.planted, (i) => DUNE_PATCHES[i]);
    if (hold === 'fence') return open(sv.fences, (i) => DUNE_FENCE_SPOTS[i]);
    if (hold === 'sign') return open(sv.cuts, (i) => DUNE_CUTS[i].sign);
    // Something you put down comes first: you will need it.
    const lies = this.droppedGoal();
    if (lies) return lies;
    if (!this.duneSlopeDone()) return spot(DUNE_CRATE, DUNE_CRATE_H);
    if (!this.duneFencesDone()) return spot(DUNE_FENCES, DUNE_FENCE_H);
    if (!this.duneCutsDone()) return spot(DUNE_SIGNS, DUNE_SIGN_H);
    if (!sv.gate) return spot(DUNE_WHEEL, DUNE_WHEEL_H);
    if (!sv.seen) return spot(DUNE_GAUGE, DUNE_GAUGE_H);
    return null;
  }

  // ---------- testing ----------

  override debugJob(to: number | 'points') {
    super.debugJob(to);
    if (to === 'points') return;
    this.resetPart(this.dune, duneFresh(to > this.jobOf('dune')));
    this.duneGateQ = 0;
    this.dunePlantedAt.clear();
    this.duneSetAt.clear();
    this.duneClosedAt.clear();
    this.duneClear();
    this.save();
  }

  // ---------- what goes by itself ----------

  protected override ambient(dt: number) {
    super.ambient(dt);
    const want = this.dune.shut ? 1 : 0;
    this.duneGateQ += Math.sign(want - this.duneGateQ) * Math.min(Math.abs(want - this.duneGateQ), dt / GATE_T);
    // The storm the gate was shut for stays until you have looked at what the gate does.
    if (this.duneToLook() && this.wx && !this.dialog) {
      if (this.wx !== 'storm') this.setWeather('storm');
      else this.wxWait = Math.max(this.wxWait, 6);
    }
    this.duneWalk(dt);
  }

  /** How hard the wind blows over the dunes (0.35 on a quiet day, more in wind and storm). */
  private duneWind(): number {
    return this.wx === 'storm' ? 1.5 : this.wx === 'wind' ? 1.1 : 0.35;
  }

  /**
   * The walkers: up a route to the beach, a while there, and back. While a short cut is open most of them take
   * one (and trample it); once all are closed everybody keeps to the path. In a storm nobody goes to the beach.
   */
  private duneWalk(dt: number) {
    const sv = this.dune;
    for (const [i, w] of this.duneWalkers.entries()) {
      // Talking with you: they stand still for it.
      if (this.chattingWith(`${DUNE_WALKER}${i}`)) continue;
      // A sign went up on the short cut this walker is on: turn round, and walk back to the foot.
      if (w.cut >= 0 && sv.cuts[w.cut] && w.at > 0 && (w.dir > 0 || w.wait > 0)) {
        w.dir = -1;
        w.wait = 0;
      }
      if (w.wait > 0) {
        w.wait -= dt;
        if (w.wait > 0 || w.at > 0) continue;
        // Setting off again: which way?
        if (this.wx === 'storm') {
          w.wait = 4;
          continue;
        }
        const open = sv.cuts.map((done, i) => (done ? -1 : i)).filter((i) => i >= 0);
        w.cut = open.length && Math.random() < 0.75 ? open[Math.floor(Math.random() * open.length)] : -1;
        w.route = w.cut < 0 ? this.dunePathLine : this.duneTracks[w.cut];
        w.len = lengthOf(w.route);
        w.dir = 1;
        w.seen = this.time;
        continue;
      }
      w.at += w.dir * WALK_V * dt;
      if (w.at >= w.len) {
        w.at = w.len;
        w.dir = -1;
        w.wait = 2.5 + Math.random() * 4;
      } else if (w.at <= 0) {
        w.at = 0;
        w.dir = 1;
        w.wait = 2 + Math.random() * 5;
      }
    }
  }

  // ---------- drawing ----------

  protected override drawFlat(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    super.drawFlat(inView, pulse);
    this.duneDrawSand(inView, pulse);
    this.duneDrawGate(inView);
  }

  /** On the dunes: the one path, the short cuts, the green of what is planted, the places that wait, and the sand in the wind. */
  private duneDrawSand(inView: (x: number, y: number, pad?: number) => boolean, pulse: number) {
    if (!inView(s(1400), s(280), s(760))) return;
    const ctx = this.ctx;
    const t = this.time;
    const sv = this.dune;
    const h = this.coping();
    const th = this.g.theme;
    const sand = mix(th.sand[0], th.sand[1], h);
    const green = mix(mix(th.grass[0], th.grass[1], h), '#9aa98c', 0.55);
    const hold = this.reachedTask('dune') ? this.duneHold()?.what : undefined;
    const wind = this.duneWind();
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // What grows: a soft grey-green under the tufts. On the outer dunes it was always there.
    const patch = (x: number, y: number, k: number, grow: number) => {
      const { rx, ry } = DUNE_PATCH;
      ctx.fillStyle = green;
      ctx.globalAlpha = 0.5 * Math.min(1, grow);
      for (const [ox, oy, s] of [[-0.3, 0.1, 0.72], [0.28, -0.08, 0.78], [0, 0.12, 0.9]]) {
        ellipse(ctx, x + ox * rx + (rnd(k) - 0.5) * 8, y + oy * ry, rx * s * grow, ry * s * grow);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    DUNE_GROWN.forEach(([x, y], k) => inView(x, y, 90) && patch(x, y, k + 40, 1));
    DUNE_PATCHES.forEach(([x, y], i) => {
      if (!inView(x, y, 90)) return;
      if (sv.planted[i]) return patch(x, y, i, this.pop(this.dunePlantedAt.get(i) ?? -9, 1.6));
      // Bare: ripples the wind leaves in loose sand.
      ctx.strokeStyle = mix(sand, '#8a744c', 0.3);
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const rx = 16 + rnd(i * 5 + k) * 12;
        ctx.beginPath();
        ctx.ellipse(x + (rnd(i * 9 + k) - 0.5) * 70, y - 8 + k * 11, rx, 5, 0, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
      if (hold === 'tray') {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 3.5;
        ellipse(ctx, x, y, DUNE_PATCH.rx * 0.7 + pulse * 3, DUNE_PATCH.ry * 0.7 + pulse * 1.5);
        ctx.stroke();
      }
    });

    // The one path through the gap to the beach: pale, trodden shell sand.
    for (const [width, colour] of [[42, mix(sand, '#8a744c', 0.42)], [33, mix(sand, '#ffffff', 0.5)]] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke(this.dunePathPath);
    }

    // The short cuts: trampled tracks with footprints. A closed one fades, and is gone once the grass is back.
    const regrown = this.duneSlopeDone();
    DUNE_CUTS.forEach((_c, i) => {
      const since = this.duneClosedAt.get(i);
      const alpha = !sv.cuts[i] ? 1 : since === undefined ? (regrown ? 0 : 0.3) : Math.max(regrown ? 0 : 0.3, 1 - (t - since) / 4);
      if (alpha <= 0.01) return;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 24;
      ctx.strokeStyle = mix(sand, '#7a6240', 0.34);
      ctx.stroke(this.duneTrackPaths[i]);
      ctx.fillStyle = mix(sand, '#5f4a2c', 0.5);
      const line = this.duneTracks[i];
      const len = lengthOf(line);
      for (let d = 14, k = 0; d < len - 6; d += 17, k++) {
        const o = along(line, d);
        const side = k % 2 ? 5 : -5;
        ctx.save();
        ctx.translate(o.x - o.dy * side, o.y + o.dx * side);
        ctx.rotate(Math.atan2(o.dy, o.dx));
        ellipse(ctx, 0, 0, 5, 2.6);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    });

    // Where a fence goes: a dotted line across the wind. Behind a fence that stands, the sand piles up.
    DUNE_FENCE_SPOTS.forEach(([x, y], i) => {
      if (sv.fences[i]) {
        const since = this.duneSetAt.get(i);
        const grown = since === undefined ? 1 : Math.min(1, 0.25 + (t - since) / 8);
        ctx.fillStyle = mix(sand, '#8a744c', 0.3);
        ellipse(ctx, x + 6, y + 13, 44 * grown, 12 * grown);
        ctx.fill();
        ctx.fillStyle = mix(sand, '#ffffff', 0.45);
        ellipse(ctx, x + 4, y + 9, 40 * grown, 11 * grown);
        ctx.fill();
        return;
      }
      if (!this.reachedTask('dune')) return;
      const lit = hold === 'fence';
      ctx.strokeStyle = `rgba(255,255,255,${lit ? 0.6 + pulse * 0.4 : 0.75})`;
      ctx.lineWidth = lit ? 5 : 3.5;
      ctx.setLineDash([3, 10]);
      ctx.beginPath();
      ctx.moveTo(x - 34, y);
      ctx.lineTo(x + 34, y);
      ctx.stroke();
      ctx.setLineDash([]);
    });
    // Where a sign goes: a dotted ring at the start of each open short cut.
    if (this.reachedTask('dune')) {
      DUNE_CUTS.forEach((c, i) => {
        if (sv.cuts[i]) return;
        const lit = hold === 'sign';
        ctx.strokeStyle = `rgba(255,255,255,${lit ? 0.6 + pulse * 0.4 : 0.75})`;
        ctx.lineWidth = lit ? 5 : 3.5;
        ctx.setLineDash([3, 9]);
        ellipse(ctx, c.sign[0], c.sign[1], 17 + (lit ? pulse * 3 : 0), 9 + (lit ? pulse * 1.5 : 0));
        ctx.stroke();
        ctx.setLineDash([]);
      });
    }

    // Sand in the wind: it streams off every bare patch, to the south-east, and harder the harder it blows.
    ctx.lineWidth = 2.5;
    DUNE_PATCHES.forEach(([x, y], i) => {
      if (sv.planted[i] || !inView(x, y, 160)) return;
      for (let k = 0; k < 6; k++) {
        const q = (t * (0.3 + 0.28 * wind) + rnd(i * 7 + k)) % 1;
        const sx = x - 50 + q * (130 + 90 * wind) + (rnd(i * 3 + k) - 0.5) * 40;
        const sy = y - 20 + rnd(i * 13 + k) * 40 + q * 22;
        const long = 9 + 9 * wind;
        ctx.strokeStyle = `rgba(255,246,220,${Math.sin(Math.PI * q) * Math.min(0.85, 0.35 + 0.35 * wind)})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + long, sy + long * 0.16);
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  /** How high the sea stands at the gate, from 0 to 1. */
  private duneSea(): number {
    return clamp(this.levels().sea);
  }

  /** Where the two doors of the gate are now: each from its hinge on the bank to its tip. */
  private duneDoors(): [P, P][] {
    const { x, north, south } = DUNE_GATE;
    const half = (south - north) / 2;
    const long = Math.hypot(half, 20);
    // Shut, they meet in a point that faces the sea: the higher the sea, the tighter it presses them together.
    const shutAt = Math.atan2(half, -20);
    const a = 0.05 + (shutAt - 0.05) * soft(this.duneGateQ);
    return [
      [[x, north], [x + Math.cos(a) * long, north + Math.sin(a) * long]],
      [[x, south], [x + Math.cos(a) * long, south - Math.sin(a) * long]],
    ];
  }

  /** The tide gate, flat on the water: the sea's side of the river, the fish, and the two doors. */
  private duneDrawGate(inView: (x: number, y: number, pad?: number) => boolean) {
    const { x: gx, north, south } = DUNE_GATE;
    const mid = (north + south) / 2;
    if (!inView(gx - 60, mid, 320)) return;
    const ctx = this.ctx;
    const t = this.time;
    const h = this.coping();
    const th = this.g.theme;
    const sea = this.duneSea();
    const q = this.duneGateQ;
    const rh = this.wd.river.half;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';

    // West of the gate the river is the sea's: its water stands as high as the tide, whatever the river does.
    ctx.save();
    ctx.clip(this.sand);
    ctx.beginPath();
    ctx.rect(gx - 420, north - 60, 420, south - north + 120);
    ctx.clip();
    ctx.lineCap = 'butt';
    ctx.lineWidth = rh * 2;
    ctx.strokeStyle = mix('#857861', '#a58d68', h);
    ctx.stroke(this.riverPath);
    ctx.lineWidth = rh * 2 * (0.52 + 0.48 * sea);
    ctx.strokeStyle = mix(mix(th.pond[0], th.pond[1], h), '#3f86c0', 0.3);
    ctx.stroke(this.riverPath);
    // The swell rolls in.
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255,255,255,${0.22 + 0.3 * sea})`;
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      const u = (t * (0.1 + 0.16 * sea) + k / 4) % 1;
      const wx = gx - 150 + u * 132;
      const wide = (14 + 16 * sea) * Math.sin(Math.PI * u);
      ctx.globalAlpha = Math.sin(Math.PI * u);
      ctx.beginPath();
      ctx.ellipse(wx, mid + (k % 2 ? 16 : -14), 5, wide, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // The fish: through an open gate they swim up the river and back; a shut one keeps them waiting at sea.
    const calm = clamp((0.85 - sea) / 0.25);
    if (calm > 0.02) {
      ctx.fillStyle = `rgba(31,51,80,${0.42 * calm})`;
      for (let k = 0; k < 4; k++) {
        const u = t * 0.11 + k * 0.27;
        const open = 1 - soft(q);
        const fx = gx - 66 + Math.sin(u * Math.PI * 2) * (34 + 118 * open) + 90 * open;
        const fy = mid + Math.sin(u * 5.3 + k) * 9 + (k - 1.5) * 9;
        const dir = Math.cos(u * Math.PI * 2) >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(dir, 1);
        ellipse(ctx, 0, 0, 8, 3.4);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-6, 0);
        ctx.lineTo(-13, -4 + Math.sin(t * 9 + k) * 1.5);
        ctx.lineTo(-13, 4 + Math.sin(t * 9 + k) * 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // The two doors: their shadow on the water, then the doors themselves, dark green with a pale walkway on top.
    const doors = this.duneDoors();
    ctx.lineCap = 'round';
    for (const [width, colour, drop] of [[15, 'rgba(20,40,70,.22)', 7], [15, INK, 0], [10, '#2f7d5b', 0], [3, '#bfe3c9', -2]] as const) {
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      for (const [[ax, ay], [bx, by]] of doors) {
        ctx.beginPath();
        ctx.moveTo(ax, ay + drop);
        ctx.lineTo(bx, by + drop);
        ctx.stroke();
      }
    }
    // A high sea against shut doors: foam along their sea side.
    if (q > 0.9 && sea > 0.55) {
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.3 * Math.sin(t * 3)})`;
      ctx.lineWidth = 4;
      for (const [[ax, ay], [bx, by]] of doors) {
        for (let k = 0; k < 4; k++) {
          const u = 0.14 + k * 0.22;
          const fx = ax + (bx - ax) * u - 11 - Math.sin(t * 2.6 + k * 1.7) * 3;
          const fy = ay + (by - ay) * u;
          ctx.beginPath();
          ctx.arc(fx, fy, 6, Math.PI * 0.6, Math.PI * 1.4);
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
    const ctx = this.ctx;
    const sv = this.dune;
    const t = this.time;
    const mine = this.reachedTask('dune');
    const sway = (k: number) => Math.sin(t * (1.3 + this.duneWind()) + k * 1.9) * 0.03 * (0.6 + this.duneWind());

    this.drawThing(add, 'dune-fan', 'windproef', DUNE_FAN, DUNE_FAN_H, mine && sv.fan);
    this.drawThing(add, 'dune-cart', 'helmgras-kar', DUNE_CRATE, DUNE_CRATE_H, mine && this.duneSlopeDone());

    // The marram grass: what always grew on the outer dunes, and what you planted.
    // (Tapped, a patch wobbles: see `scenery`.)
    const tufts = (x: number, y: number, k: number, grow: number, key: string) => {
      TUFTS.forEach(([ox, oy], n) => {
        const tx = x + ox;
        const ty = y + oy;
        add(tx, ty, () => {
          const w = this.wob(key);
          this.sprite('helmgras', tx, ty, TUFT_H * (0.86 + 0.24 * rnd(k * 3 + n)), { rot: sway(k + n) + w.rot, lift: w.lift, scale: grow * w.scale, flip: (k + n) % 2 === 1 });
        });
      });
    };
    DUNE_GROWN.forEach(([x, y], k) => tufts(x, y, k + 40, 1, `helm:g${k}`));
    DUNE_PATCHES.forEach(([x, y], i) => sv.planted[i] && tufts(x, y, i, this.pop(this.dunePlantedAt.get(i) ?? -9, 1.6), `helm:p${i}`));

    // The stacks: a pallet, with as many fences or signs on it as are still to be fetched.
    const pallet = (x: number, y: number) => {
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#b98652';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 34, y - 12, 68, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const k of [-17, 0, 17]) {
        ctx.moveTo(x + k, y - 11);
        ctx.lineTo(x + k, y + 3);
      }
      ctx.stroke();
      ctx.restore();
    };
    const [fx, fy] = DUNE_FENCES;
    add(fx, fy, () => {
      const w = this.wob('dune-fences');
      pallet(fx, fy);
      const n = this.duneStack('fence');
      for (let k = 0; k < n; k++) this.sprite('stuifscherm', fx + (k - (n - 1) / 2) * 7, fy - 6 - k * 3, DUNE_FENCE_H, { shadow: false, rot: w.rot + (k - (n - 1) / 2) * 0.05, lift: w.lift });
      if (mine && this.duneFencesDone()) this.drawTick(fx + 18, fy - 34, 0);
    });
    const [sx, sy] = DUNE_SIGNS;
    add(sx, sy, () => {
      const w = this.wob('dune-signs');
      pallet(sx, sy);
      const n = this.duneStack('sign');
      for (let k = 0; k < n; k++) this.sprite('duinbord', sx + (k - (n - 1) / 2) * 20, sy - 4, DUNE_SIGN_H * 0.86, { shadow: false, rot: w.rot + (k - (n - 1) / 2) * 0.16, lift: w.lift });
      if (mine && this.duneCutsDone()) this.drawTick(sx + 18, sy - 34, 0);
    });
    // The fences and the signs that stand.
    DUNE_FENCE_SPOTS.forEach(([x, y], i) => {
      if (sv.fences[i]) add(x, y, () => this.sprite('stuifscherm', x, y + 4, FENCE_UP_H, { scale: this.pop(this.duneSetAt.get(i) ?? -9) }));
    });
    DUNE_CUTS.forEach((c, i) => {
      const [x, y] = c.sign;
      if (sv.cuts[i]) add(x, y, () => this.sprite('duinbord', x, y, DUNE_SIGN_H, { scale: this.pop(this.duneClosedAt.get(i) ?? -9) }));
    });

    // The walkers.
    for (const w of this.duneWalkers) {
      if (w.wait > 0 && w.at <= 0) continue;
      const o = along(w.route, w.at);
      const dx = o.dx * w.dir;
      const dy = o.dy * w.dir;
      const moving = w.wait <= 0;
      // They come out of nowhere at the foot of the dunes and go again there: softly.
      const alpha = Math.min(1, w.at / 30, (this.time - w.seen) / 0.6);
      add(o.x, o.y, () => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        const facing = !moving ? 'up' : Math.abs(dx) > Math.abs(dy) * 1.2 ? 'side' : dy < 0 ? 'up' : 'down';
        drawPerson(ctx, o.x, o.y, w.look, { facing, flip: dx < 0, phase: w.at * 0.058, moving, time: t });
        ctx.restore();
      });
    }

    // The tide gate: a stone pier on each bank where a door hinges, the wheel, and the gauge in the water.
    const { x: gx, north, south } = DUNE_GATE;
    for (const y of [north, south]) {
      add(gx, y + 6, () => {
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.5;
        ctx.fillStyle = '#8f98a3';
        ctx.beginPath();
        ctx.roundRect(gx - 15, y - 26, 30, 34, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#c3cad2';
        ctx.beginPath();
        ctx.roundRect(gx - 17, y - 32, 34, 14, 5);
        ctx.fill();
        ctx.stroke();
        // Red and white: this is something that moves.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(gx - 9, y - 14, 18, 6);
        ctx.fillStyle = '#e8483f';
        ctx.fillRect(gx - 9, y - 14, 6, 6);
        ctx.fillRect(gx + 3, y - 14, 6, 6);
        ctx.restore();
      });
    }
    add(DUNE_WHEEL[0], DUNE_WHEEL[1], () => {
      const [x, y] = DUNE_WHEEL;
      const w = this.wob('dune-wheel');
      this.sprite('sluiswiel', x, y, DUNE_WHEEL_H, { rot: w.rot + Math.sin(w.spin || 0) * 0.12, lift: w.lift, scale: w.scale });
      // (The tick only while this is the job: in a later job, the storm drill, the wheel may be something still to do.)
      if (this.task() === 'dune' && sv.gate) this.drawTick(x + 20, y - DUNE_WHEEL_H - 2, 0);
    });
    const [px, py] = DUNE_GAUGE;
    add(px, py, () => this.duneDrawGauge(px, py));
  }

  /** The tide gauge: a white pole with a mark for every step and a red band where the sea must not come. The water covers what is under it. */
  private duneDrawGauge(x: number, y: number) {
    const ctx = this.ctx;
    const H = DUNE_GAUGE_H;
    const under = 16 + (H - 34) * this.duneSea();
    ctx.save();
    ctx.translate(x, y);
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-8, -H, 16, H, 3);
    ctx.fill();
    // The red band near the top, and a mark at every step below it.
    ctx.fillStyle = '#e8483f';
    ctx.fillRect(-8, -H + 12, 16, 9);
    ctx.fillStyle = INK;
    for (let m = 14; m < H - 26; m += 12) ctx.fillRect(-8, -m - 1, m % 24 === 14 ? 10 : 6, 2);
    ctx.beginPath();
    ctx.roundRect(-8, -H, 16, H, 3);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.roundRect(-10, -H - 6, 20, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,150,200,.62)';
    ctx.fillRect(-9.5, -under, 19, under);
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.lineWidth = 2;
    ellipse(ctx, 0, -under, 14 + Math.sin(this.time * 2.4) * 1.5, 4.5);
    ctx.stroke();
    ctx.restore();
  }
}

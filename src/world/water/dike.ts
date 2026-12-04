import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { ellipse, INK } from '../draw';
import { dist, type Circle, type Inter, type Offer } from '../engine';
import type { P } from '../geo';
import { clamp, mix, rnd } from '../waterland';
import type { Add, InView, JobCard, SeeThrough, Target, WaterFeature, WaterKit } from './feature';
import { DIKE_ART, DIKE_CLAY, DIKE_FLOCK, DIKE_GRAZE, DIKE_LOW, DIKE_MEADOW, DIKE_MEADOW_NEAR, DIKE_PEN, DIKE_SPOTS, type DikeKind } from './dikeMap';
import type { DikeText } from './dikeText';

// Job 5: look after the dike: five weak spots, the sheep, building the dike in cross-section. See docs/waterland-plan.md.
//
// A feature of Waterland's engine (feature.ts): it keeps its own state and its part of the save ('dike'),
// its ops are 'dike.x', and it reaches the game through its kit `k`. The engine has it as `dike`.
//
// What you do, in order:
//   1. Jet gives you her list. On the dike are five weak spots (a mole hill, a crack, a wet patch, a bare patch,
//      a hole). No arrow points at them: you walk the dike and look. Looking at one finds it (the list on the job
//      card says so); then you take a lump of clay from the heap, carry it there and close the spot.
//   2. The sheep: you let the flock out of its pen by the dike watch house and it follows you, over the little
//      bridge, up onto the dike. There it stays and grazes: hooves keep the dike firm.
//   3. The low stretch: the build screen (DikeScreens.tsx). After it the stretch is drawn raised, and a storm
//      is called up to show that the dike holds.

/** What is saved: you have Jet's list; which spots are found and closed; the sheep are on the dike; the low stretch is built; the test storm came. */
type DikeSave = { list: boolean; found: number[]; fixed: number[]; sheep: boolean; built: boolean; stormed: boolean };
const freshSave = (): DikeSave => ({ list: false, found: DIKE_SPOTS.map(() => 0), fixed: DIKE_SPOTS.map(() => 0), sheep: false, built: false, stormed: false });

/** What the build screen needs to know: whether the dike was built before (then it is only for fun). */
export type DikeBuildSpec = { again: boolean };

/** One of the flock. `route`: places to walk to first, in order (the way up onto the dike); then it grazes around `home`. */
type DikeSheep = { x: number; y: number; flip: boolean; moving: boolean; route: P[]; home: P; tx: number; ty: number; wait: number; phase: number };

const CLAY_H = 56;
const SHEEP_H = 46;
const MOLE_H = 34;
/** Following: how far behind you the first sheep walks, and each next one behind it; how fast they can go. */
const FOLLOW_FIRST = 44;
const FOLLOW_GAP = 34;
const FOLLOW_SPEED = 260;
/** Further than this from the flock and it has lost you. */
const FOLLOW_LOST = 560;
const GRAZE_SPEED = 26;
const WALK_SPEED = 96;
/** The fence of the pen: how tall, and how far apart the circles are that keep you out of it. */
const FENCE_H = 24;
const FENCE_STEP = 13;
/** How long the gate takes to swing open. */
const GATE_T = 0.5;
/** The low stretch: how high it is next to the rest of the dike, and how much higher than the rest it is once built up. */
const LOW = 0.45;
const BUILT = 1.1;
/** Over how far the dike runs down to the low stretch at each end. */
const LOW_RAMP = 40;

export class DikeFeature implements WaterFeature {
  protected text: DikeText;
  private sv: DikeSave;
  private flock: DikeSheep[] = [];
  /** The flock: in its pen, walking behind you, or waiting where it lost you. */
  private herd: 'pen' | 'follow' | 'wait' = 'pen';
  /** Where you walked since you let the flock out (the newest place last): the sheep follow this line. */
  private trail: P[] = [];
  /** When the gate of the pen was opened. */
  private gateAt = -9;
  /** The weak spot Jet pointed out (the arrow shows it until you find it), or -1. */
  private tip = -1;
  /** When the low stretch was built up (it pops up), and whether the test storm is still to be looked at. */
  private raisedAt = -9;
  private watch = false;
  private toldClay = false;
  private toldLow = false;
  private fence: Circle[] = [];
  private gate: Circle[] = [];
  /** The island's low place behind the low stretch (its place in the basins). */
  private basin: number;

  constructor(private readonly k: WaterKit) {
    this.text = this.k.wt.parts.dike;
    this.k.load(DIKE_ART);
    this.sv = this.k.part('dike', freshSave());
    this.basin = this.k.wd.basins.findIndex((b) => b.fix === 'dike');
    // The fence around the pen, as a row of small circles; the gate's are apart (they go when it opens).
    const pen = DIKE_PEN;
    const post = (x: number, y: number): Circle => ({ x, y, r: 7 });
    for (let x = pen.x; x <= pen.x + pen.w; x += FENCE_STEP) this.fence.push(post(x, pen.y), post(x, pen.y + pen.h));
    for (let y = pen.y; y <= pen.y + pen.h; y += FENCE_STEP) {
      this.fence.push(post(pen.x, y));
      (y > pen.gate && y < pen.gate + pen.gateH ? this.gate : this.fence).push(post(pen.x + pen.w, y));
    }
    this.flockHome();
  }

  // ---------- for the other features ----------

  /** The low stretch of the dike has been built up (the storm drill asks). */
  raised(): boolean {
    return this.sv.built;
  }

  // ---------- helpers ----------

  /** The low stretch lies lower than the rest of the dike, until it is built up (then it pops up, a little higher than the rest). */
  dikeHeight(x: number, full: number): number {
    const { x0, x1 } = DIKE_LOW;
    const e = Math.min(1, Math.max(0, Math.min(x - (x0 - LOW_RAMP), x1 + LOW_RAMP - x) / LOW_RAMP));
    if (!e) return full;
    const k = e * e * (3 - 2 * e);
    const now = this.sv.built ? LOW + (BUILT - LOW) * this.k.pop(this.raisedAt, 1.4) : LOW;
    return full * (1 + (now - 1) * k);
  }

  /** How far south the crest of the dike lies at `x`. */
  private crest(x: number): number {
    const line = this.k.waters.dike;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1];
      const [bx, by] = line[i];
      if (x <= bx || i === line.length - 1) return ay + ((by - ay) * clamp((x - ax) / (bx - ax || 1)));
    }
    return line[0][1];
  }

  /** The sheep stand where they belong: on the dike once they were brought there, else in the pen. */
  private flockHome() {
    const on = this.sv.sheep;
    this.herd = 'pen';
    this.trail = [];
    this.flock = DIKE_FLOCK.map(([px, py], i): DikeSheep => {
      const home = DIKE_GRAZE[i % DIKE_GRAZE.length];
      const [x, y] = on ? home : [px, py];
      return { x, y, flip: i % 2 === 0, moving: false, route: [], home, tx: x, ty: y, wait: 1 + rnd(i + 3) * 4, phase: rnd(i) * 6 };
    });
  }

  private left(): number {
    return this.sv.fixed.filter((n) => !n).length;
  }

  /** You hold a lump of clay. */
  private holds(): boolean {
    const c = this.k.carried();
    return c?.kind === 'dike' && c.id === 'clay';
  }

  /** The clay that is left when the last spot is closed (in your hands, or put down somewhere) goes back to the heap. */
  private tidy() {
    const s = this.k.s;
    const mine = (c: { kind: string; tag?: string } | null | undefined) => c?.kind === 'thing' && !!c.tag?.startsWith('dike:');
    if (mine(s.carry)) s.carry = null;
    if (s.dropped) s.dropped = s.dropped.filter((d) => !(d.isle === this.k.isleIndex && mine(d.carry)));
  }

  /** The gate of the pen: 0 shut, 1 open. */
  private gateOpen(): number {
    if (this.sv.sheep || this.herd !== 'pen') return clamp((this.k.time - this.gateAt) / GATE_T);
    return 0;
  }

  /** The place `far` back along the line you walked, counted from where you are now; and which stretch of the line that is on. */
  private back(far: number): { at: P; i: number } {
    const trail = this.trail;
    let left = far;
    let [x, y]: P = [this.k.p.x, this.k.p.y];
    for (let i = trail.length - 1; i >= 0; i--) {
      const [tx, ty] = trail[i];
      const d = dist(x, y, tx, ty);
      if (d >= left && d > 0) return { at: [x + ((tx - x) * left) / d, y + ((ty - y) * left) / d], i: i + 1 };
      left -= d;
      [x, y] = [tx, ty];
    }
    // Past the start of the line: a little further on behind it, so the sheep do not all stand on one spot.
    return { at: [x - left * 0.5, y], i: 0 };
  }

  // ---------- what you can do ----------

  offers(offer: Offer) {
    if (!this.k.reachedTask('dike')) return;
    const L = this.text.labels;
    const sv = this.sv;
    const on = this.k.task() === 'dike';
    const low = DIKE_LOW.at;
    const zone = { x: low[0], y: low[1], rx: (DIKE_LOW.x1 - DIKE_LOW.x0) / 2, ry: 22 };
    if (on) {
      const clay = this.holds();
      // The weak spots: look at one to find it, then close it with clay.
      DIKE_SPOTS.forEach((s, i) => {
        if (sv.fixed[i] || this.k.landing(`dike-spot-${i}`)) return;
        const [x, y] = s.at;
        const tall = s.kind === 'mole' ? MOLE_H : 22;
        if (sv.found[i] && clay) this.k.offerIsle(offer, x, y, 64, 'dike.fill', L.fill, 'kleikluit', tall, { i });
        else this.k.offerIsle(offer, x, y, 64, 'dike.look', L.look, 'dijklijst', tall, { i });
      });
      if (!clay && this.left()) this.k.offerIsle(offer, DIKE_CLAY[0], DIKE_CLAY[1], 64, 'dike.clay', L.clay, 'kleikluit', CLAY_H);
      // The sheep: let them out of the pen; call them when they lost you.
      if (!sv.sheep) {
        const pen = DIKE_PEN;
        if (this.herd === 'pen') this.k.offerIsle(offer, pen.x + pen.w + 14, pen.gate + pen.gateH / 2 + 6, 70, 'dike.gate', L.gate, 'schaap', 44);
        // Any of them: they all come when you call.
        if (this.herd === 'wait') this.flock.forEach((s, i) => this.k.offerIsle(offer, s.x, s.y, 80, 'dike.call', L.call, 'schaap', SHEEP_H + 6, { i }));
      }
      if (!sv.built) this.k.offerIsle(offer, low[0], low[1], 70, 'dike.build', L.build, 'shovel', 34, { zone });
    }
    // Built: the screen can be played again, for fun.
    if (sv.built) this.k.offerIsle(offer, low[0], low[1], 60, 'dike.build', L.again, 'shovel', 34);
  }

  /** A clod of clay from the pile gets a sum first now and then (see Engine.sumGate). */
  pickupArt(a: Inter): string | null | undefined {
    if (a.isle?.op !== 'dike.clay') return undefined;
    const sv = this.sv;
    return !this.k.s.carry && sv.list && sv.found.some((n, i) => n && !sv.fixed[i]) ? 'kleikluit' : null;
  }

  act(a: Inter): boolean {
    if (!a.isle!.op.startsWith('dike.')) return false;
    this.doAct(a);
    return true;
  }

  private doAct(a: Inter) {
    const act = a.isle!;
    const sv = this.sv;
    const H = this.text.hints;
    const j = this.k.jobOf('dike');
    switch (act.op) {
      case 'dike.look': {
        const i = act.i!;
        const spot = DIKE_SPOTS[i];
        const [x, y] = spot.at;
        this.k.face(x, y);
        this.k.poked.set(`dike-spot-${i}`, { t0: this.k.time, how: 'bounce' });
        if (!sv.list) return this.k.hint(H.askJet);
        if (sv.found[i]) return this.k.hint(H.needClay);
        // Found: it goes onto the list.
        sv.found[i] = 1;
        if (this.tip === i) this.tip = -1;
        play('write');
        play('good', { at: 0.2 });
        this.k.burst(x, y - 12, 8, '#ffd23f');
        this.k.hopAt = this.k.time;
        // The first time: what to do about it.
        this.k.note(sv.found.filter(Boolean).length === 1 ? `${this.text.found[spot.kind]} ${H.getClay}` : this.text.found[spot.kind]);
        this.k.save();
        return;
      }
      case 'dike.clay': {
        const [x, y] = DIKE_CLAY;
        this.k.face(x, y);
        if (this.k.s.carry) return this.k.hint(this.k.handsFull());
        if (!sv.list) return this.k.hint(H.askJet);
        // Clay is for a spot you found: looking comes first.
        if (!sv.found.some((n, i) => n && !sv.fixed[i])) return this.k.hint(H.noSpot);
        this.k.poked.set('dike-clay', { t0: this.k.time, how: 'shake' });
        this.k.pickUp({ kind: 'thing', art: 'kleikluit', tag: `dike:${j}:clay` }, x, y - CLAY_H * 0.5);
        if (!this.toldClay) this.k.note(H.gotClay);
        this.toldClay = true;
        return;
      }
      case 'dike.fill': {
        const i = act.i!;
        const [x, y] = DIKE_SPOTS[i].at;
        if (!this.holds() || sv.fixed[i]) return;
        this.k.face(x, y);
        this.k.putDown(`dike-spot-${i}`, x, y - 8, () => {
          sv.fixed[i] = 1;
          this.k.appeared.set(`dike-spot-${i}`, this.k.time);
          // Pressed in and stamped down.
          play('squish');
          play('thump', { at: 0.18, vol: 0.7 });
          play('thump', { at: 0.4, vol: 0.7 });
          this.k.burst(x, y - 6, 10, '#9c9284');
          const left = this.left();
          if (!left) this.tidy();
          this.k.note(left ? fmt(H.fixed, { n: left }) : H.allFixed);
          if (!this.k.score('dike', x, y - 30)) this.k.save();
        });
        return;
      }
      case 'dike.gate': {
        const pen = DIKE_PEN;
        this.k.face(pen.x + pen.w, pen.gate + pen.gateH / 2);
        if (this.left()) return this.k.hint(H.sheepLater);
        if (this.k.s.carry) return this.k.hint(this.k.handsFull());
        this.herd = 'follow';
        this.gateAt = this.k.time;
        // They come out through the gate, one behind the other, and then along the way you walk.
        this.trail = [[pen.x + pen.w * 0.5, pen.gate + pen.gateH / 2], [pen.x + pen.w + 4, pen.gate + pen.gateH / 2], [this.k.p.x, this.k.p.y]];
        play('creak', { dur: GATE_T });
        this.k.call('schaap', pen.x + pen.w / 2, pen.y + pen.h / 2, 900, { at: 0.3 });
        this.k.hopAt = this.k.time;
        this.k.note(H.follow);
        return;
      }
      case 'dike.call': {
        const first = this.flock[0];
        const s = this.flock[act.i ?? 0] ?? first;
        this.k.face(s.x, s.y);
        this.herd = 'follow';
        this.trail = [[first.x, first.y], [this.k.p.x, this.k.p.y]];
        this.k.call('schaap', first.x, first.y, 900);
        this.k.hopAt = this.k.time;
        this.k.note(H.follow);
        return;
      }
      case 'dike.build': {
        const [x, y] = DIKE_LOW.at;
        this.k.face(x, y);
        if (!sv.built && (this.left() || !sv.sheep)) return this.k.hint(H.buildLater);
        if (this.k.s.carry) return this.k.hint(this.k.handsFull());
        return this.k.openScreen('dike.build');
      }
    }
  }

  /** Jet hands you her list; later she points out a weak spot you have not found yet. */
  talk(id: string, a: Inter): boolean {
    const sv = this.sv;
    if (id !== 'jet' || this.k.task() !== 'dike') return false;
    const H = this.text.hints;
    if (!sv.list) {
      this.k.deed('talk');
      this.k.say('jet', this.text.give, () => {
        sv.list = true;
        play('good');
        play('page', { at: 0.3 });
        this.k.burst(a.x, a.y - 60, 12, '#ffd23f');
        this.k.flights.push({ t0: this.k.time, dur: 0.45, from: { x: a.x, y: a.y - 34 }, to: () => this.k.hands(), item: { kind: 'tool', art: 'dijklijst' } });
        this.k.catching = this.k.time + 0.45;
        this.k.hopAt = this.k.time;
        this.k.note(H.gotList);
        this.k.save();
      });
      return true;
    }
    // Still searching: she saw one. The arrow shows it.
    const open = DIKE_SPOTS.map((s, i) => ({ x: s.at[0], y: s.at[1], i })).filter((s) => !sv.found[s.i]);
    // One is found and still open: she says what it needs.
    if (sv.found.some((n, i) => n && !sv.fixed[i])) {
      this.k.deed('talk');
      this.k.say('jet', [this.holds() ? H.gotClay : H.getClay]);
      return true;
    }
    if (open.length) {
      const near = this.k.nearest(open)!;
      this.tip = near.i;
      this.k.deed('talk');
      this.k.say('jet', [near.x < this.k.p.x ? H.tipWest : H.tipEast]);
      return true;
    }
    return false;
  }

  // ---------- the build screen ----------

  buildSpec(): DikeBuildSpec {
    return { again: this.sv.built };
  }

  /** The build screen closed: `ok` when your dike held against the wave. */
  buildDone(ok: boolean) {
    const sv = this.sv;
    const [x, y] = DIKE_LOW.at;
    if (!ok || sv.built) return;
    sv.built = true;
    this.raisedAt = this.k.time;
    play('thud');
    this.k.burst(x, y - 14, 14, '#7fd45c');
    this.k.note(this.text.hints.raised);
    if (!this.k.score('dike', x, y - 40)) this.k.save();
  }

  // ---------- the job card and the arrow ----------

  job(base: JobCard): JobCard | undefined {
    if (this.k.task() !== 'dike' || this.k.s.carry?.kind === 'seed') return undefined;
    const T = this.text;
    const text = T.job.steps;
    const sv = this.sv;
    if (!sv.list) return { ...base, steps: [{ text: text[0], done: false }] };
    const left = this.left();
    if (left) {
      // Jet's list: every kind of weak spot, ticked when it is closed.
      const n = DIKE_SPOTS.length - left;
      return {
        ...base,
        steps: [
          { text: fmt(text[1], { n, of: DIKE_SPOTS.length }), done: false },
          ...DIKE_SPOTS.map((s, i) => ({ text: sv.found[i] && !sv.fixed[i] ? fmt(T.open, { what: T.kinds[s.kind] }) : T.kinds[s.kind], done: !!sv.fixed[i] })),
        ],
      };
    }
    return { ...base, steps: [{ text: text[2], done: sv.sheep }, { text: text[3], done: sv.built }] };
  }

  target(): Target | null | undefined {
    if (this.k.task() !== 'dike' || this.k.s.carry?.kind === 'seed') return undefined;
    const sv = this.sv;
    if (!sv.list) {
      const jet = this.k.def.npcs.find((n) => n.id === 'jet');
      return jet ? { x: jet.x, y: jet.y, h: 84 } : null;
    }
    if (this.left()) {
      const open = DIKE_SPOTS.map((s, i) => ({ x: s.at[0], y: s.at[1], i })).filter((s) => sv.found[s.i] && !sv.fixed[s.i]);
      // With clay in your hands: to the spot it is for. A spot you found and no clay: to the heap.
      if (this.holds()) {
        const to = this.k.nearest(open);
        return to && { x: to.x, y: to.y, h: 40 };
      }
      if (open.length) return { x: DIKE_CLAY[0], y: DIKE_CLAY[1], h: CLAY_H };
      // Jet pointed one out.
      if (this.tip >= 0 && !sv.found[this.tip]) return { x: DIKE_SPOTS[this.tip].at[0], y: DIKE_SPOTS[this.tip].at[1], h: 40 };
      // Nothing found yet and not on the dike: the arrow only shows the way up. On the dike you look for yourself.
      if (!sv.found.some(Boolean) && this.k.p.y < this.k.canal.y + this.k.canal.half) return { x: DIKE_CLAY[0] - 54, y: this.crest(DIKE_CLAY[0] - 54), h: 40 };
      return null;
    }
    if (!sv.sheep) {
      const pen = DIKE_PEN;
      if (this.herd === 'pen') return { x: pen.x + pen.w + 14, y: pen.gate + pen.gateH / 2 + 6, h: 50 };
      if (this.herd === 'wait') return { x: this.flock[0].x, y: this.flock[0].y, h: SHEEP_H + 10 };
      return { x: DIKE_MEADOW[0], y: DIKE_MEADOW[1], h: 60 };
    }
    return sv.built ? null : { x: DIKE_LOW.at[0], y: DIKE_LOW.at[1], h: 60 };
  }

  // ---------- what stands in the way ----------

  solids(): Circle[] {
    const list: Circle[] = [];
    list.push({ x: DIKE_CLAY[0], y: DIKE_CLAY[1] - 8, r: 14 });
    list.push(...this.fence);
    if (this.gateOpen() < 0.5) list.push(...this.gate);
    return list;
  }

  // ---------- the flock, and the test storm ----------

  ambient(dt: number) {
    this.sheepOn(dt);
    const sv = this.sv;
    const H = this.text.hints;
    if (this.k.dialog || this.k.paused || this.k.finished) return;
    // The job is done and Bo has had his say: here comes the storm, to show that the dike holds.
    if (sv.built && !sv.stormed && this.k.guard('dike') >= 1) {
      sv.stormed = true;
      this.watch = true;
      this.k.setWeather('storm');
      this.k.note(H.storm);
      this.k.save();
    }
    if (this.watch && this.k.levels().river > 0.9) {
      this.watch = false;
      this.k.note(H.holds);
    }
    // The sheep are on the dike: now the low stretch. Said once, when you come near it.
    if (this.k.task() === 'dike' && sv.sheep && !sv.built && !this.toldLow && dist(this.k.p.x, this.k.p.y, DIKE_LOW.at[0], DIKE_LOW.at[1]) < 260) {
      this.toldLow = true;
      this.k.note(H.lowHere);
    }
  }

  private sheepOn(dt: number) {
    const sv = this.sv;
    const H = this.text.hints;
    const flock = this.flock;
    const p = this.k.p;
    const step = (s: DikeSheep, tx: number, ty: number, speed: number): boolean => {
      const d = dist(s.x, s.y, tx, ty);
      if (d < 1.5) return true;
      const go = Math.min(d, speed * dt);
      if (Math.abs(tx - s.x) > 2) s.flip = tx < s.x;
      s.x += ((tx - s.x) / d) * go;
      s.y += ((ty - s.y) / d) * go;
      s.moving = true;
      s.phase += dt * 12;
      return d - go < 1.5;
    };
    for (const s of flock) s.moving = false;

    if (!sv.sheep && this.herd === 'follow') {
      const first = flock[0];
      // Sheep do not go by punt, and they do not find you from far away: they wait where they are.
      if (this.k.punting || dist(first.x, first.y, p.x, p.y) > FOLLOW_LOST) {
        this.herd = 'wait';
        this.trail = [];
        this.k.hint(this.k.punting ? H.noPunt : H.lost);
        return;
      }
      const trail = this.trail;
      const last = trail[trail.length - 1];
      if (!last || dist(p.x, p.y, last[0], last[1]) > 8) trail.push([p.x, p.y]);
      // Only the last stretch matters: the sheep are never further behind than that.
      if (trail.length > 90) trail.splice(0, trail.length - 90);
      flock.forEach((s, k) => {
        const far = FOLLOW_FIRST + k * FOLLOW_GAP;
        const { at } = this.back(far);
        // A little to one side of the line, so they walk as a flock and not as beads on a string.
        const side = (k % 2 ? 1 : -1) * 5;
        const d = dist(s.x, s.y, at[0], at[1] + side);
        if (d > 3) step(s, at[0], at[1] + side, Math.min(FOLLOW_SPEED, 40 + d * 5));
      });
      // Up on the dike with you, the first of them at least: they are where they have to be.
      const crest = this.crest(p.x);
      const up = (y: number) => y > crest - this.k.wd.dike.half - 6;
      if (up(p.y) && up(first.y) && dist(p.x, p.y, DIKE_MEADOW[0], DIKE_MEADOW[1]) < DIKE_MEADOW_NEAR) {
        // The rest walk the last bit of your line (over the bridge), then each goes to its own place to graze.
        flock.forEach((s, k) => {
          const { i } = this.back(FOLLOW_FIRST + k * FOLLOW_GAP);
          const mid: P = [(p.x + s.home[0]) / 2, this.crest((p.x + s.home[0]) / 2)];
          s.route = [...trail.slice(i), [p.x, p.y], mid, s.home];
        });
        sv.sheep = true;
        this.trail = [];
        this.k.call('schaap', first.x, first.y, 900);
        this.k.call('schaap', first.x, first.y, 900, { at: 0.5, rate: 1.15 });
        this.k.note(H.onDike);
        if (!this.k.score('dike', DIKE_MEADOW[0], DIKE_MEADOW[1] - 50)) this.k.save();
      }
      return;
    }

    if (!sv.sheep) return;
    // On the dike: first the way there, then a few steps now and then, grazing in between.
    flock.forEach((s, k) => {
      if (s.route.length) {
        const [tx, ty] = s.route[0];
        if (step(s, tx, ty, WALK_SPEED)) s.route.shift();
        if (!s.route.length) [s.tx, s.ty] = [s.x, s.y];
        return;
      }
      if (dist(s.x, s.y, s.tx, s.ty) < 2) {
        s.wait -= dt;
        if (s.wait > 0) return;
        const x = s.home[0] + (Math.random() - 0.5) * 150;
        [s.tx, s.ty] = [x, this.crest(x) + (Math.random() - 0.5) * 26];
        s.wait = 3 + Math.random() * 6 + k;
        return;
      }
      step(s, s.tx, s.ty, GRAZE_SPEED);
    });
  }

  // ---------- testing ----------

  debugJob(to: number) {
    const sv = this.k.resetPart(this.sv, freshSave());
    if (to > this.k.jobOf('dike')) {
      sv.list = sv.sheep = sv.built = sv.stormed = true;
      sv.found = DIKE_SPOTS.map(() => 1);
      sv.fixed = DIKE_SPOTS.map(() => 1);
    }
    this.tidy();
    this.tip = -1;
    this.watch = false;
    this.toldClay = this.toldLow = false;
    this.raisedAt = this.gateAt = -9;
    this.flockHome();
    this.k.save();
  }

  // ---------- drawing ----------

  drawFlat(inView: InView, pulse: number) {
    const ctx = this.k.ctx;
    const t = this.k.time;
    const sv = this.sv;
    const th = this.k.g.theme;
    const h = Math.min(1, this.k.shown / 100);
    const grass = mix(th.grass[0], th.grass[1], h);
    const edge = mix(th.grassEdge[0], th.grassEdge[1], h);
    const lv = this.k.levels();
    const dk = this.k.wd.dike.half;
    const { x0, x1 } = DIKE_LOW;
    const mx = (x0 + x1) / 2;
    const my = this.crest(mx);
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineJoin = 'round';

    if (inView(mx, my, 260)) {
      // The crest of the low stretch, as high as it is drawn.
      const crest = new Path2D();
      for (let x = x0; x <= x1; x += 10) (x === x0 ? crest.moveTo : crest.lineTo).call(crest, x, this.crest(x) - this.k.dikeHeight(x));
      const stroke = (width: number, colour: string, dy = 0, cap: CanvasLineCap = 'round') => {
        ctx.save();
        ctx.translate(0, dy);
        ctx.lineCap = cap;
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.stroke(crest);
        ctx.restore();
      };
      // A very high river stands against the foot of the dike here.
      const high = clamp((lv.river - 0.8) / 0.2);
      const water = mix(mix(th.pond[0], th.pond[1], h), '#8a8468', 0.24 * clamp((lv.river - 0.6) / 0.4));
      if (high > 0.02) {
        ctx.globalAlpha = 0.85 * high;
        ctx.fillStyle = water;
        ellipse(ctx, mx, my + this.k.dikeRidge.foot + 6, (x1 - x0) / 2 + 56, 27);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      const up = sv.built ? this.k.pop(this.raisedAt, 1.4) : 0;
      if (up > 0) {
        // Built up (the dike itself stands higher now: dikeHeight): fresh green on its new crest.
        stroke(dk * 1.4, mix(grass, '#c4f58a', 0.3 * Math.min(1, up)), 0, 'butt');
        // The water laps against it, and stays where it is.
        if (high > 0.05) {
          ctx.strokeStyle = `rgba(255,255,255,${0.75 * high})`;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          for (let x = x0 - 20; x < x1 + 20; x += 34) {
            const q = Math.sin(t * 2.2 + x * 0.05);
            ctx.beginPath();
            ctx.arc(x + 10, my + this.k.dikeRidge.foot + 4 + q * 3, 9, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
          }
        }
      } else {
        // Low: no light crest and no shaded slope, only a flat, worn strip with a trodden track.
        stroke(dk * 2 - 4, mix(grass, '#6f6a48', 0.22), 0, 'butt');
        stroke(dk * 0.9, mix(grass, '#7a6a48', 0.4), 2, 'butt');
        // Where the dike steps down to it, at both ends.
        ctx.strokeStyle = mix(edge, '#3d4a2c', 0.5);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const [x, dir] of [[x0, 1], [x1, -1]] as const) {
          const y = this.crest(x);
          ctx.beginPath();
          for (let k = -2; k <= 2; k++) {
            const up = this.k.groundLift(x, y + k * 9);
            ctx.moveTo(x, y + k * 9 - up);
            ctx.lineTo(x + dir * 9, y + k * 9 + 2 - up);
          }
          ctx.stroke();
        }
        // The river comes over it: a stream across the dike, down to the canal and the low land behind it.
        const over = this.basin >= 0 ? clamp(this.k.fill[this.basin] * 4) * clamp((lv.river - 0.82) / 0.1) : 0;
        if (over > 0.02) {
          ctx.save();
          // Over the low crest, which stands this high.
          ctx.translate(0, -this.k.dikeHeight(mx) * 0.6);
          ctx.globalAlpha = 0.8 * over;
          ctx.fillStyle = water;
          ctx.beginPath();
          ctx.moveTo(mx - 60, my + dk + 10);
          ctx.quadraticCurveTo(mx - 20, my, mx - 26, my - dk - 12);
          ctx.lineTo(mx + 26, my - dk - 12);
          ctx.quadraticCurveTo(mx + 20, my, mx + 60, my + dk + 10);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.7)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 16]);
          ctx.lineDashOffset = t * 40;
          for (const dx of [-14, 0, 14]) {
            ctx.beginPath();
            ctx.moveTo(mx + dx * 1.6, my + dk + 4);
            ctx.lineTo(mx + dx, my - dk - 10);
            ctx.stroke();
          }
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
    }

    // The weak spots that lie flat on the dike, and the clay on the ones that are closed.
    DIKE_SPOTS.forEach((s, i) => {
      const [x, y] = s.at;
      if (!inView(x, y, 60)) return;
      const w = this.k.wob(`dike-spot-${i}`);
      const up = this.k.groundLift(x, y);
      ctx.save();
      ctx.translate(x, y - up);
      ctx.scale(w.scale, w.scale);
      if (sv.fixed[i]) this.clayPatch(i, grass);
      else this.weak(s.kind, grass, t);
      ctx.restore();
      // Found, and you hold the clay for it: it lights up.
      if (!sv.fixed[i] && sv.found[i] && this.holds() && this.k.task() === 'dike') {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 4;
        ellipse(ctx, x, y - up, 34 + pulse * 3, 14 + pulse * 1.5);
        ctx.stroke();
      }
    });

    // Where the flock has to go.
    if (this.k.task() === 'dike' && !sv.sheep && this.herd === 'follow') {
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.4})`;
      ctx.lineWidth = 4;
      ellipse(ctx, DIKE_MEADOW[0], DIKE_MEADOW[1] - this.k.groundLift(DIKE_MEADOW[0], DIKE_MEADOW[1]), 60 + pulse * 3, 18 + pulse * 1.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** A weak spot, drawn flat around (0, 0). (The mole hill is a picture: see drawThings.) */
  private weak(kind: DikeKind, grass: string, t: number) {
    const ctx = this.k.ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (kind === 'crack') {
      // A long jagged split with two side branches, dry and pale at its edges.
      const line: P[] = [[-30, -4], [-18, 2], [-9, -3], [2, 4], [12, -1], [22, 5], [31, 1]];
      const trace = () => {
        ctx.beginPath();
        line.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.moveTo(-9, -3);
        ctx.lineTo(-4, -10);
        ctx.moveTo(12, -1);
        ctx.lineTo(17, 9);
      };
      ctx.strokeStyle = mix(grass, '#d8c98a', 0.6);
      ctx.lineWidth = 11;
      trace();
      ctx.stroke();
      ctx.strokeStyle = '#3a2c1c';
      ctx.lineWidth = 4.5;
      trace();
      ctx.stroke();
    } else if (kind === 'wet') {
      // Soggy dark ground with water welling up in it.
      ctx.fillStyle = mix(grass, '#3f5a44', 0.55);
      ellipse(ctx, 0, 0, 34, 14);
      ctx.fill();
      ctx.fillStyle = 'rgba(92,200,244,.8)';
      for (const [x, y, r] of [[-12, -2, 9], [8, 3, 11], [20, -4, 5]]) {
        ellipse(ctx, x, y, r, r * 0.42);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 2;
      const q = (t * 0.7) % 1;
      ellipse(ctx, 8, 3, 3 + 9 * q, 1.4 + 3.6 * q);
      ctx.globalAlpha = 1 - q;
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (kind === 'bare') {
      // Bare earth where the grass is gone, with a few stubs left.
      ctx.fillStyle = '#b89a6a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 33, 13, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a3855a';
      for (const [x, y] of [[-16, -3], [4, 4], [18, -2], [-4, -6]]) {
        ellipse(ctx, x, y, 4, 2);
        ctx.fill();
      }
      ctx.strokeStyle = mix(grass, '#3d4a2c', 0.3);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const [x, y] of [[-24, 2], [12, -7], [25, 4]]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y - 7);
        ctx.moveTo(x + 3, y);
        ctx.lineTo(x + 5, y - 6);
      }
      ctx.stroke();
    } else if (kind === 'hole') {
      // A burrow: a dark hole with the earth that was dug out beside it.
      ctx.fillStyle = '#a3855a';
      ellipse(ctx, 14, 5, 20, 8);
      ctx.fill();
      ctx.fillStyle = '#8d7049';
      ellipse(ctx, 0, 0, 20, 10.5);
      ctx.fill();
      ctx.fillStyle = '#20160d';
      ellipse(ctx, -1, 0.5, 15, 7.5);
      ctx.fill();
    } else {
      // Under the mole hill: loose earth.
      ctx.fillStyle = '#7a5a3a';
      ellipse(ctx, 0, 2, 24, 8);
      ctx.fill();
    }
  }

  /** A closed spot: a patch of smooth clay, pressed flat, with the grass already coming back at its rim. */
  private clayPatch(i: number, grass: string) {
    const ctx = this.k.ctx;
    const k = this.k.pop(this.k.appeared.get(`dike-spot-${i}`) ?? -9, 3);
    ctx.scale(k, k);
    ctx.fillStyle = '#7f766a';
    ellipse(ctx, 0, 1.5, 31, 12.5);
    ctx.fill();
    ctx.fillStyle = '#a39a8c';
    ellipse(ctx, 0, 0, 30, 11.5);
    ctx.fill();
    ctx.fillStyle = '#b5ad9f';
    ellipse(ctx, -6, -3, 14, 4);
    ctx.fill();
    ctx.strokeStyle = mix(grass, '#3d4a2c', 0.25);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let n = 0; n < 7; n++) {
      const a = Math.PI * (0.08 + 0.84 * rnd(i * 13 + n)) + (n % 2 ? Math.PI : 0);
      const x = Math.cos(a) * 29;
      const y = Math.sin(a) * 11;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 1.5, y - 6);
    }
    ctx.stroke();
  }

  drawThings(add: Add, _seeThrough: SeeThrough, _pulse: number) {
    const ctx = this.k.ctx;
    const sv = this.sv;
    const t = this.k.time;
    this.k.drawThing(add, 'dike-clay', 'kleihoop', DIKE_CLAY, CLAY_H);
    // The mole hill stands up from the dike.
    DIKE_SPOTS.forEach((s, i) => {
      if (s.kind !== 'mole' || sv.fixed[i]) return;
      const [x, y] = s.at;
      add(x, y + 6, () => {
        const w = this.k.wob(`dike-spot-${i}`);
        this.k.sprite('molshoop', x, y + 8, MOLE_H, { scale: w.scale, shadow: false });
      });
    });
    // The low stretch: two stakes with a line between them show how high the dike has to be.
    if (!sv.built) {
      const { x0, x1 } = DIKE_LOW;
      const y = this.crest(x0) - this.k.wd.dike.half + 4;
      add((x0 + x1) / 2, y, () => {
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#e8483f';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([9, 7]);
        ctx.beginPath();
        ctx.moveTo(x0 + 8, y - 26);
        ctx.quadraticCurveTo((x0 + x1) / 2, y - 22, x1 - 8, y - 26);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const x of [x0 + 8, x1 - 8]) {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(x - 4, y - 32, 8, 32, 3);
          ctx.fill();
          ctx.fillStyle = '#e8483f';
          ctx.fillRect(x - 3, y - 26, 6, 6);
          ctx.fillRect(x - 3, y - 13, 6, 6);
          ctx.beginPath();
          ctx.roundRect(x - 4, y - 32, 8, 32, 3);
          ctx.stroke();
        }
        ctx.restore();
      });
    }
    this.penDraw(add);
    for (const s of this.flock) {
      add(s.x, s.y, () => {
        // Walking: a little trot. Standing on the dike: now and then the head goes down to graze.
        const trot = s.moving ? Math.abs(Math.sin(s.phase)) * 3 : 0;
        const graze = !s.moving && sv.sheep && Math.sin(t * 0.7 + s.phase) > 0.3 ? 0.1 : 0;
        this.k.sprite('schaap', s.x, s.y, SHEEP_H, { flip: !s.flip, lift: trot, rot: (s.flip ? -1 : 1) * graze });
      });
    }
  }

  /** The pen: a wooden fence around its box, drawn side by side so the sheep stand behind the front of it and before the back. */
  private penDraw(add: (x: number, y: number, draw: () => void) => void) {
    const ctx = this.k.ctx;
    const pen = DIKE_PEN;
    const open = this.gateOpen();
    const [xa, xb, ya, yb] = [pen.x, pen.x + pen.w, pen.y, pen.y + pen.h];
    const rail = (ax: number, ay: number, bx: number, by: number, wood = '#c6935c') => {
      for (const up of [9, 18]) {
        for (const [width, colour] of [[6.5, INK], [3.5, wood]] as const) {
          ctx.lineWidth = width;
          ctx.strokeStyle = colour;
          ctx.beginPath();
          ctx.moveTo(ax, ay - up);
          ctx.lineTo(bx, by - up);
          ctx.stroke();
        }
      }
    };
    const post = (x: number, y: number) => {
      ctx.fillStyle = '#a8763f';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 4, y - FENCE_H, 8, FENCE_H + 2, 3);
      ctx.fill();
      ctx.stroke();
    };
    const run = (y: number) => {
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      rail(xa, y, xb, y);
      for (let x = xa; x <= xb + 1; x += pen.w / 3) post(x, y);
      ctx.restore();
    };
    // The back, then the two sides (in pieces, so whoever stands beside them is drawn in the right order), then the front.
    add((xa + xb) / 2, ya, () => run(ya));
    const side = (x: number, from: number, to: number) =>
      add(x, to, () => {
        ctx.save();
        ctx.setLineDash([]);
        ctx.lineCap = 'round';
        rail(x, from, x, to);
        ctx.restore();
      });
    side(xa, ya, yb);
    side(xb, ya, pen.gate);
    side(xb, pen.gate + pen.gateH, yb);
    // The gate, hinged at its north end: shut it lies in the fence, open it points away from the pen.
    add(xb + 2, pen.gate + pen.gateH * (1 - open) + 1, () => {
      const a = (open * Math.PI) / 2;
      const ex = xb + Math.sin(a) * pen.gateH;
      const ey = pen.gate + Math.cos(a) * pen.gateH;
      ctx.save();
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
      rail(xb, pen.gate, ex, ey, '#e2b87a');
      for (const [width, colour] of [[6.5, INK], [3.5, '#e2b87a']] as const) {
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.moveTo(xb, pen.gate - 18);
        ctx.lineTo(ex, ey - 9);
        ctx.stroke();
      }
      post(xb, pen.gate);
      post(ex, ey);
      ctx.restore();
    });
    add((xa + xb) / 2, yb, () => run(yb));
  }
}

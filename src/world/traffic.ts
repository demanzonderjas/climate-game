import type { P } from './geo';
import type { Roads } from './isles/types';

// Traffic on the streets of an island (Stadseiland): cars that keep to the right, follow each other,
// turn at junctions, wait for red lights and stop for anyone on a zebra crossing. Nobody ever gets
// hurt: a car always stops for a person in front of it, and honks when that person is on the street
// where there is no crossing.
//
// The streets are straight, along x or along y, between junctions (see Roads). A car on a street is a
// distance `s` along its lane; on a junction it follows a curve to the lane of the next street.

/** Half the width of the asphalt, and the width of the pavement on both sides. */
export const ROAD = 80;
export const WALK = 26;
const LANE = 38; // from the middle of the street to the middle of a lane
const BOX = ROAD; // half the size of a junction
const GAP = 28; // room between two cars that wait
const CROSS = 38; // half the width of a crossing, along the street
const STOP = CROSS + 16; // where cars wait before a crossing, from its middle

export type VKind = 'car' | 'suv' | 'taxi' | 'ecar' | 'bus' | 'bike';

/** Each vehicle: the height of its side picture and of its front/back picture, how long it is, how fast. */
export const VEHICLES: Record<VKind, { side: number; front: number; len: number; speed: number; smoke: boolean }> = {
  car: { side: 135, front: 112, len: 132, speed: 150, smoke: true },
  taxi: { side: 135, front: 112, len: 132, speed: 160, smoke: true },
  ecar: { side: 135, front: 112, len: 132, speed: 150, smoke: false },
  suv: { side: 142, front: 125, len: 142, speed: 140, smoke: true },
  bus: { side: 205, front: 150, len: 205, speed: 120, smoke: false },
  // A kid on a bike: drawn by the island (drawCyclist), riding close to the side of the street.
  bike: { side: 0, front: 0, len: 70, speed: 120, smoke: false },
};
const BIKE_LANE = LANE + 20;

export const trafficArt = (): string[] => [
  ...Object.keys(VEHICLES).filter((k) => k !== 'bike').flatMap((k) => ['r', 'd', 'u'].map((v) => `drive-${k}-${v}`)),
  'licht-rood', 'licht-oranje', 'licht-groen', 'voet-rood', 'voet-groen', 'smoke',
];

type Light = 'g' | 'o' | 'r';
type Turn = { node: number; p0: P; p1: P; p2: P; len: number; d: number; e: number; fwd: boolean };
export type Vehicle = {
  id: number;
  kind: VKind;
  e: number;
  fwd: boolean;
  s: number;
  v: number;
  turn: Turn | null;
  next: { e: number; fwd: boolean } | null;
  alpha: number;
  going: boolean;
  honk: number; // until when it shows "toet"
  honked: number; // when it honked last
  dist: number; // how far it has gone (turns a bike's wheels)
  puff: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
};
export type Person = { x: number; y: number; player?: boolean };
/** A car honked (or a bike rang its bell) at somebody in its way. */
/** `bump`: somebody ran into the car itself, not only stood in its way. */
export type Honk = { who: Person; bike: boolean; x: number; y: number; bump?: boolean };
export type Puff = { x: number; y: number; age: number; vx: number };
export type Pole = { x: number; y: number; art: string; walk?: number };

/** A walkers' crossing with lights, as it goes: cars first; after the button, amber, then red, then walk. */
type WalkState = { mode: 'cars' | 'amber' | 'red' | 'walk' | 'clear'; t: number };
const WALK_TIMES = { amber: 1.8, red: 0.9, walk: 7, clear: 1.6 };
/** The junction lights: the streets along x get green, amber, all red; then the streets along y. */
const CYCLE: [number, Light, Light][] = [
  [8, 'g', 'r'],
  [2, 'o', 'r'],
  [1.2, 'r', 'r'],
  [6, 'r', 'g'],
  [2, 'r', 'o'],
  [1.2, 'r', 'r'],
];
const CYCLE_LEN = CYCLE.reduce((n, c) => n + c[0], 0);

export class Traffic {
  readonly roads: Roads;
  cars: Vehicle[] = [];
  puffs: Puff[] = [];
  private walks: WalkState[];
  private clock = 0;
  /** Bikes and buses first: a light turns green soon for one that waits (after the lever on Stadseiland). */
  priority = false;
  private flashUntil = -1;
  private nextId = 1;
  private rnd: () => number;

  /** The traffic's own clock, in seconds. */
  get now(): number {
    return this.clock;
  }

  constructor(roads: Roads) {
    this.roads = roads;
    this.walks = roads.walks.map(() => ({ mode: 'cars', t: 0 }));
    let seed = 99;
    this.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  }

  // ---------- geometry ----------

  private ends(e: number, fwd: boolean): [P, P] {
    const [a, b] = this.roads.edges[e];
    const A = this.roads.nodes[a];
    const B = this.roads.nodes[b];
    return fwd ? [A, B] : [B, A];
  }

  private lengthOf(e: number): number {
    const [A, B] = this.ends(e, true);
    return Math.abs(B[0] - A[0]) + Math.abs(B[1] - A[1]);
  }

  /** Which way a lane goes, and to which side of the middle it lies (the right, as seen by the driver). */
  private dirOf(e: number, fwd: boolean): { d: P; n: P } {
    const [A, B] = this.ends(e, fwd);
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const d: P = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
    return { d, n: [-d[1], d[0]] };
  }

  private lanePoint(e: number, fwd: boolean, s: number, side = LANE): P {
    const [A] = this.ends(e, fwd);
    const { d, n } = this.dirOf(e, fwd);
    return [A[0] + d[0] * s + n[0] * side, A[1] + d[1] * s + n[1] * side];
  }

  private sideOf(c: { kind: VKind }) {
    return c.kind === 'bike' ? BIKE_LANE : LANE;
  }

  /** Where along a lane a crossing lies. */
  private crossS(e: number, fwd: boolean, at: number): number {
    const [A, B] = this.ends(e, true);
    const along = A[1] === B[1] ? at - A[0] : at - A[1];
    const s = Math.abs(along);
    return fwd ? s : this.lengthOf(e) - s;
  }

  private crossPoint(e: number, at: number): P {
    const [A, B] = this.ends(e, true);
    return A[1] === B[1] ? [at, A[1]] : [A[0], at];
  }

  /** Whether a place is on the asphalt (not on the pavement). */
  onRoad(x: number, y: number, pad = 0): boolean {
    return this.roads.edges.some((_, e) => {
      const [A, B] = this.ends(e, true);
      const r = ROAD + pad;
      return x > Math.min(A[0], B[0]) - r && x < Math.max(A[0], B[0]) + r && y > Math.min(A[1], B[1]) - r && y < Math.max(A[1], B[1]) + r;
    });
  }

  /** Both ends of every zebra crossing, on the pavement on either side of the street. */
  zebraEnds(): [P, P][] {
    return this.roads.zebras.map((c) => {
      const [A, B] = this.ends(c.edge, true);
      const [cx, cy] = this.crossPoint(c.edge, c.at);
      const off = ROAD + WALK * 0.5;
      return A[1] === B[1] ? [[cx, cy - off], [cx, cy + off]] : [[cx - off, cy], [cx + off, cy]];
    });
  }

  /** The crossing at a place (its stripes and the pavement at both ends), and whether walking over it is fine now. */
  crossingAt(x: number, y: number): { kind: 'zebra' | 'walk'; i: number; ok: boolean } | null {
    const inZone = (edge: number, at: number) => {
      const [A, B] = this.ends(edge, true);
      const [cx, cy] = this.crossPoint(edge, at);
      const across = ROAD + WALK + 8;
      return A[1] === B[1] ? Math.abs(x - cx) < CROSS + 6 && Math.abs(y - cy) < across : Math.abs(y - cy) < CROSS + 6 && Math.abs(x - cx) < across;
    };
    const z = this.roads.zebras.findIndex((c) => inZone(c.edge, c.at));
    if (z >= 0) return { kind: 'zebra', i: z, ok: true };
    const w = this.roads.walks.findIndex((c) => inZone(c.edge, c.at));
    if (w >= 0) return { kind: 'walk', i: w, ok: this.walks[w].mode === 'walk' };
    return null;
  }

  // ---------- lights ----------

  /** The lights blink orange for a moment: somebody pulled the lever of the traffic lights. */
  flash(seconds: number) {
    this.flashUntil = this.clock + seconds;
  }

  /** With priority: a bike or bus waits at red, so the other street gets amber at once (and this one green soon after). */
  private givePriority() {
    const t = this.clock % CYCLE_LEN;
    const base = this.clock - t;
    for (const node of this.roads.lights) {
      for (const c of this.cars) {
        if (c.turn || (c.kind !== 'bike' && c.kind !== 'bus')) continue;
        const end = c.fwd ? this.roads.edges[c.e][1] : this.roads.edges[c.e][0];
        if (end !== node || this.lengthOf(c.e) - c.s > 260) continue;
        const alongX = this.dirOf(c.e, c.fwd).d[1] === 0;
        if (this.junctionLight(node, alongX) === 'g') continue;
        // The other street has green: end it now (its amber starts).
        if (!alongX && t < 8) this.clock = base + 8;
        if (alongX && t >= 11.2 && t < 17.2) this.clock = base + 17.2;
      }
    }
  }

  private junctionLight(_node: number, alongX: boolean): Light {
    if (this.clock < this.flashUntil) return Math.floor(this.clock * 4) % 2 ? 'o' : 'r';
    let t = this.clock % CYCLE_LEN;
    for (const [dur, x, y] of CYCLE) {
      if (t < dur) return alongX ? x : y;
      t -= dur;
    }
    return 'r';
  }

  /** The light for cars at a walkers' crossing. */
  private walkCarLight(i: number): Light {
    const m = this.walks[i].mode;
    return m === 'cars' ? 'g' : m === 'amber' ? 'o' : 'r';
  }

  walkGreen(i: number): boolean {
    return this.walks[i].mode === 'walk';
  }

  /** Somebody pressed the button: soon the walkers get green. False when it already is (or will be). */
  press(i: number): boolean {
    const w = this.walks[i];
    if (w.mode !== 'cars') return false;
    w.mode = 'amber';
    w.t = 0;
    return true;
  }

  // ---------- the cars ----------

  /** Makes the traffic match this list: cars that are too many drive off (fade), missing ones come in. */
  setFleet(kinds: VKind[], visible?: (x: number, y: number) => boolean) {
    const want = new Map<VKind, number>();
    kinds.forEach((k) => want.set(k, (want.get(k) ?? 0) + 1));
    const have = new Map<VKind, Vehicle[]>();
    this.cars.filter((c) => !c.going).forEach((c) => have.set(c.kind, [...(have.get(c.kind) ?? []), c]));
    for (const [k, list] of have) list.slice(want.get(k) ?? 0).forEach((c) => (c.going = true));
    for (const [k, n] of want) for (let i = have.get(k)?.length ?? 0; i < n; i++) this.spawn(k, visible);
  }

  private spawn(kind: VKind, visible?: (x: number, y: number) => boolean) {
    const len = VEHICLES[kind].len;
    for (let tries = 0; tries < 60; tries++) {
      const e = Math.floor(this.rnd() * this.roads.edges.length);
      const fwd = this.rnd() < 0.5;
      const L = this.lengthOf(e);
      if (L - 2 * BOX < len + 20) continue;
      const s = BOX + len / 2 + this.rnd() * (L - 2 * BOX - len);
      if (this.cars.some((c) => !c.turn && c.e === e && c.fwd === fwd && Math.abs(c.s - s) < (c.kind === kind ? len : (len + VEHICLES[c.kind].len) / 2) + GAP + 20)) continue;
      const [x, y] = this.lanePoint(e, fwd, s, kind === 'bike' ? BIKE_LANE : LANE);
      // A new car comes in where nobody looks, if it can.
      if (visible && tries < 40 && visible(x, y)) continue;
      const { d } = this.dirOf(e, fwd);
      this.cars.push({
        id: this.nextId++, kind, e, fwd, s, v: 0, turn: null, next: null, alpha: visible ? 0 : 1, going: false,
        honk: -9, honked: -9, dist: 0, puff: this.rnd(), x, y, dx: d[0], dy: d[1],
      });
      return;
    }
  }

  /** The streets a car can take from a junction (not straight back, unless there is no other way). */
  private choose(node: number, cameBy: number): { e: number; fwd: boolean } {
    const options = this.roads.edges.map(([a, b], e) => ({ e, a, b })).filter((o) => (o.a === node || o.b === node) && o.e !== cameBy);
    const pick = options.length ? options[Math.floor(this.rnd() * options.length)] : { e: cameBy, a: node, b: -1 };
    return { e: pick.e, fwd: pick.a === node };
  }

  private carLen(c: Vehicle) {
    return VEHICLES[c.kind].len;
  }

  /** Whether a car can drive from its junction onto a lane: the start of that lane is free. */
  private roomOn(e: number, fwd: boolean, len: number, me: Vehicle): boolean {
    for (const c of this.cars) {
      if (c === me) continue;
      if (!c.turn && c.e === e && c.fwd === fwd && c.s - this.carLen(c) / 2 < BOX + len + GAP) return false;
      if (c.turn && c.turn.e === e && c.turn.fwd === fwd) return false;
    }
    return true;
  }

  private boxBusy(node: number, me: Vehicle): boolean {
    return this.cars.some((c) => c !== me && c.turn?.node === node);
  }

  /** Somebody on the street at the start of a lane, where a car coming off the junction would drive. */
  private personOn(people: Person[], e: number, fwd: boolean, len: number): Person | undefined {
    const [sx, sy] = this.lanePoint(e, fwd, 0);
    const { d, n } = this.dirOf(e, fwd);
    return people.find((p) => {
      if (!this.onRoad(p.x, p.y, -2)) return false;
      const along = (p.x - sx) * d[0] + (p.y - sy) * d[1];
      const side = (p.x - sx) * n[0] + (p.y - sy) * n[1];
      return Math.abs(side) < LANE + 26 && along > 0 && along < BOX + len + 60;
    });
  }

  private personIn(people: Person[], node: number): boolean {
    const [x, y] = this.roads.nodes[node];
    return people.some((p) => Math.abs(p.x - x) < BOX + 10 && Math.abs(p.y - y) < BOX + 10);
  }

  /**
   * One step of time. Returns the people a car honked at (somebody on the street where there is no
   * crossing, right in front of a car).
   */
  update(dt: number, people: Person[]): Honk[] {
    this.clock += dt;
    if (this.priority) this.givePriority();
    const honkedAt: Honk[] = [];
    this.walks.forEach((w) => {
      w.t += dt;
      if (w.mode === 'amber' && w.t > WALK_TIMES.amber) Object.assign(w, { mode: 'red', t: 0 });
      else if (w.mode === 'red' && w.t > WALK_TIMES.red) Object.assign(w, { mode: 'walk', t: 0 });
      else if (w.mode === 'walk' && w.t > WALK_TIMES.walk) Object.assign(w, { mode: 'clear', t: 0 });
      else if (w.mode === 'clear' && w.t > WALK_TIMES.clear) Object.assign(w, { mode: 'cars', t: 0 });
    });

    for (const c of this.cars) {
      const spec = VEHICLES[c.kind];
      c.alpha = c.going ? Math.max(0, c.alpha - dt * 1.2) : Math.min(1, c.alpha + dt * 1.5);
      if (c.turn) {
        this.driveTurn(c, dt, people);
        continue;
      }
      const L = this.lengthOf(c.e);
      const half = spec.len / 2;
      const front = c.s + half;
      const end = c.fwd ? this.roads.edges[c.e][1] : this.roads.edges[c.e][0];
      const { d, n } = this.dirOf(c.e, c.fwd);
      let limit = L - BOX - 4; // the front may not go further than this
      let honk: Person | null = null;

      // The car ahead in the same lane.
      for (const o of this.cars) {
        if (o === c || o.turn || o.e !== c.e || o.fwd !== c.fwd || o.s <= c.s) continue;
        limit = Math.min(limit, o.s - this.carLen(o) / 2 - GAP);
      }
      // People: on a crossing (or waiting at one) the car stops before it; anyone else in front of it, it stops for and honks.
      const crossings = [
        ...this.roads.zebras.map((z, i) => ({ ...z, i, walk: false })),
        ...this.roads.walks.map((w, i) => ({ ...w, i, walk: true })),
      ].filter((k) => k.edge === c.e);
      for (const k of crossings) {
        const sc = this.crossS(c.e, c.fwd, k.at);
        const line = sc - STOP;
        if (front > line + 6) continue; // already at or past it
        if (k.walk) {
          const light = this.walkCarLight(k.i);
          if (light === 'r' || (light === 'o' && front < line - 40)) limit = Math.min(limit, line);
        }
        const [cx, cy] = this.crossPoint(c.e, k.at);
        const someone = people.some((p) => {
          const hit = this.crossingAt(p.x, p.y);
          return hit && Math.hypot(p.x - cx, p.y - cy) < ROAD + WALK + CROSS + 20 && hit.kind === (k.walk ? 'walk' : 'zebra') && hit.i === k.i;
        });
        if (someone) limit = Math.min(limit, line);
      }
      for (const p of people) {
        if (!this.onRoad(p.x, p.y, -2)) continue; // on the pavement: no reason to stop
        const [sx, sy] = this.lanePoint(c.e, c.fwd, 0);
        const along = (p.x - sx) * d[0] + (p.y - sy) * d[1];
        const side = (p.x - sx) * n[0] + (p.y - sy) * n[1];
        if (Math.abs(side) > LANE + 26 || along > front + 190) continue;
        if (along < front - 20) {
          // Not in front: only touching its side (a bike riding into it) keeps it from driving on over you.
          // Behind it, it just drives away; no honk here (bumping into it honks, below).
          const touch = this.solidsOf(c).some(
            (s) => Math.hypot(p.x - s.x, p.y - s.y) < s.r + 16 && (p.x - s.x) * d[0] + (p.y - s.y) * d[1] > -s.r * 0.5,
          );
          if (touch) limit = Math.min(limit, front);
          continue;
        }
        limit = Math.min(limit, along - 34);
        if (!this.crossingAt(p.x, p.y) && this.onRoad(p.x, p.y, -8)) honk = p;
      }

      // The junction at the end: a light, the junction itself must be free, and the street after it.
      if (front >= L - BOX - 8 && limit >= L - BOX - 4) {
        c.next ??= this.choose(end, c.e);
        const lit = this.roads.lights.includes(end);
        const along = d[1] === 0;
        const light = lit ? this.junctionLight(end, along) : 'g';
        const may = light === 'g' && !this.boxBusy(end, c) && this.roomOn(c.next.e, c.next.fwd, spec.len, c) && !this.personIn(people, end);
        const inWay = this.personOn(people, c.next.e, c.next.fwd, spec.len);
        if (inWay && !this.crossingAt(inWay.x, inWay.y)) honk = inWay;
        if (may && !inWay && !c.going) {
          this.startTurn(c, end);
          continue;
        }
        if (may && !inWay && c.going) {
          // A car that leaves the island just turns into the next street and is gone.
          this.startTurn(c, end);
          continue;
        }
      }
      const room = limit - front;
      const want = room <= 0 ? 0 : Math.min(spec.speed, room * 2.2 + 10);
      c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 8 : 2.5));
      const before = c.s;
      c.s = Math.min(c.s + c.v * dt, Math.max(c.s, limit - half));
      c.dist += Math.max(0, c.s - before);
      [c.x, c.y] = this.lanePoint(c.e, c.fwd, c.s, this.sideOf(c));
      c.dx = d[0];
      c.dy = d[1];
      if (honk && c.v < 30 && this.clock - c.honked > 2.6) {
        c.honked = this.clock;
        c.honk = this.clock + 1.2;
        honkedAt.push({ who: honk, bike: c.kind === 'bike', x: c.x, y: c.y });
      }
      this.smoke(c, dt);
    }
    // Somebody bumped into a car (a bike riding into its side): it honks at once, moving or not.
    for (const p of people) {
      if (!p.player) continue;
      for (const c of this.cars) {
        if (c.alpha < 0.5 || this.clock - c.honked < 1.4) continue;
        if (!this.solidsOf(c).some((s) => Math.hypot(p.x - s.x, p.y - s.y) < s.r + 18)) continue;
        c.honked = this.clock;
        c.honk = this.clock + 1.2;
        honkedAt.push({ who: p, bike: c.kind === 'bike', x: c.x, y: c.y, bump: true });
      }
    }
    this.cars = this.cars.filter((c) => !(c.going && c.alpha <= 0));
    this.puffs.forEach((p) => {
      p.age += dt;
      p.y -= 22 * dt;
      p.x += p.vx * dt;
    });
    this.puffs = this.puffs.filter((p) => p.age < 1.6);
    return honkedAt;
  }

  private startTurn(c: Vehicle, node: number) {
    const next = c.next!;
    const half = this.carLen(c) / 2;
    const p0: P = [c.x, c.y];
    const p2 = this.lanePoint(next.e, next.fwd, BOX + half, this.sideOf(c));
    const { d } = this.dirOf(c.e, c.fwd);
    const { d: d2 } = this.dirOf(next.e, next.fwd);
    // The corner where the two lanes meet; straight on, just the middle.
    const p1: P = d[0] * d2[0] + d[1] * d2[1] > 0.5 ? [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2] : d[1] === 0 ? [p2[0], p0[1]] : [p0[0], p2[1]];
    let len = 0;
    let last = p0;
    for (let k = 1; k <= 16; k++) {
      const pt = bez(p0, p1, p2, k / 16);
      len += Math.hypot(pt[0] - last[0], pt[1] - last[1]);
      last = pt;
    }
    c.turn = { node, p0, p1, p2, len, d: 0, e: next.e, fwd: next.fwd };
    c.next = null;
  }

  private driveTurn(c: Vehicle, dt: number, people: Person[]) {
    const t = c.turn!;
    const spec = VEHICLES[c.kind];
    // Somebody walked onto the junction: wait.
    const blocked = people.some(
      (p) =>
        Math.hypot(p.x - c.x - c.dx * 60, p.y - c.y - c.dy * 60) < 70 ||
        this.solidsOf(c).some((s) => Math.hypot(p.x - s.x, p.y - s.y) < s.r + 16 && (p.x - s.x) * c.dx + (p.y - s.y) * c.dy > -s.r * 0.5),
    );
    const want = blocked ? 0 : spec.speed * 0.75;
    c.v += (want - c.v) * Math.min(1, dt * (blocked ? 8 : 3));
    t.d += c.v * dt;
    c.dist += c.v * dt;
    const u = Math.min(1, t.d / t.len);
    const pt = bez(t.p0, t.p1, t.p2, u);
    const ahead = bez(t.p0, t.p1, t.p2, Math.min(1, u + 0.02));
    const back = bez(t.p0, t.p1, t.p2, Math.max(0, u - 0.02));
    const vx = ahead[0] - back[0];
    const vy = ahead[1] - back[1];
    const vl = Math.hypot(vx, vy) || 1;
    [c.x, c.y] = pt;
    c.dx = vx / vl;
    c.dy = vy / vl;
    if (u >= 1) {
      c.e = t.e;
      c.fwd = t.fwd;
      c.s = BOX + this.carLen(c) / 2;
      c.turn = null;
    }
    this.smoke(c, dt);
  }

  private smoke(c: Vehicle, dt: number) {
    if (!VEHICLES[c.kind].smoke || c.alpha < 0.5) return;
    c.puff -= dt * (c.v > 20 ? 1.6 : 0.7);
    if (c.puff > 0) return;
    c.puff = 1;
    const half = this.carLen(c) / 2;
    const side = Math.abs(c.dx) > Math.abs(c.dy);
    this.puffs.push({ x: c.x - (side ? c.dx * half : 0) + (side ? 0 : 26), y: c.y - (side ? 14 : 20), age: 0, vx: side ? -c.dx * 18 : 8 });
  }

  /** How a car is drawn: its picture, how tall, mirrored or not. */
  look(c: Vehicle): { art: string; h: number; flip: boolean } {
    const spec = VEHICLES[c.kind];
    if (Math.abs(c.dx) >= Math.abs(c.dy) * 0.9) return { art: `drive-${c.kind}-r`, h: spec.side, flip: c.dx < 0 };
    return { art: `drive-${c.kind}-${c.dy > 0 ? 'd' : 'u'}`, h: spec.front, flip: false };
  }

  /** Circles to bump into: a car stands in the way like anything else. */
  solids(): { x: number; y: number; r: number }[] {
    return this.cars.filter((c) => c.alpha >= 0.5).flatMap((c) => this.solidsOf(c));
  }

  private solidsOf(c: Vehicle): { x: number; y: number; r: number }[] {
    if (c.kind === 'bike') return [{ x: c.x, y: c.y - 6, r: 16 }];
    if (Math.abs(c.dx) >= Math.abs(c.dy)) {
      const k = this.carLen(c) * 0.28;
      return [{ x: c.x - k, y: c.y - 8, r: 26 }, { x: c.x + k, y: c.y - 8, r: 26 }, { x: c.x, y: c.y - 8, r: 26 }];
    }
    return [{ x: c.x, y: c.y - 10, r: 36 }];
  }

  /** The traffic lights to draw, and the walkers' lights (with their button). */
  poles(): Pole[] {
    const out: Pole[] = [];
    const art = (l: Light) => (l === 'g' ? 'licht-groen' : l === 'o' ? 'licht-oranje' : 'licht-rood');
    const side = ROAD + 16;
    for (const node of this.roads.lights) {
      const [x, y] = this.roads.nodes[node];
      this.roads.edges.forEach(([a, b], e) => {
        if (a !== node && b !== node) return;
        const fwd = b === node; // cars on this street that drive towards the junction
        const { d, n } = this.dirOf(e, fwd);
        out.push({ x: x - d[0] * (BOX + 14) + n[0] * side, y: y - d[1] * (BOX + 14) + n[1] * side, art: art(this.junctionLight(node, d[1] === 0)) });
      });
    }
    this.roads.walks.forEach((w, i) => {
      const [cx, cy] = this.crossPoint(w.edge, w.at);
      const { d, n } = this.dirOf(w.edge, true);
      // Only the walkers' lights, one on each side: the cars wait at their white line when the walkers have green.
      const walker = this.walks[i].mode === 'walk' ? 'voet-groen' : 'voet-rood';
      out.push({ x: cx + d[0] * (CROSS + 22) + n[0] * side, y: cy + d[1] * (CROSS + 22) + n[1] * side, art: walker, walk: i });
      out.push({ x: cx - d[0] * (CROSS + 22) - n[0] * side, y: cy - d[1] * (CROSS + 22) - n[1] * side, art: walker, walk: i });
    });
    return out;
  }

  // ---------- drawing the streets ----------

  draw(ctx: CanvasRenderingContext2D, colour: { walk: string; curb: string; road: string; line: string }, inView: (x: number, y: number, pad?: number) => boolean) {
    const { nodes, edges } = this.roads;
    const rect = (e: number, r: number, endPad: number) => {
      const [A, B] = this.ends(e, true);
      const x0 = Math.min(A[0], B[0]) - (A[1] === B[1] ? endPad : r);
      const x1 = Math.max(A[0], B[0]) + (A[1] === B[1] ? endPad : r);
      const y0 = Math.min(A[1], B[1]) - (A[1] === B[1] ? r : endPad);
      const y1 = Math.max(A[1], B[1]) + (A[1] === B[1] ? r : endPad);
      return [x0, y0, x1 - x0, y1 - y0] as const;
    };
    // Pavement with a kerb, then the asphalt.
    ctx.fillStyle = colour.curb;
    edges.forEach((_, e) => {
      ctx.beginPath();
      ctx.roundRect(...rect(e, ROAD + WALK + 3, ROAD + WALK + 3), 26);
      ctx.fill();
    });
    ctx.fillStyle = colour.walk;
    edges.forEach((_, e) => {
      ctx.beginPath();
      ctx.roundRect(...rect(e, ROAD + WALK, ROAD + WALK), 24);
      ctx.fill();
    });
    // Tiles on the pavement.
    ctx.strokeStyle = 'rgba(0,0,0,.07)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    edges.forEach((_, e) => {
      const [A, B] = this.ends(e, true);
      const alongX = A[1] === B[1];
      const from = alongX ? Math.min(A[0], B[0]) : Math.min(A[1], B[1]);
      const to = alongX ? Math.max(A[0], B[0]) : Math.max(A[1], B[1]);
      for (let v = from - ROAD - WALK + 30; v < to + ROAD + WALK; v += 30) {
        for (const sgn of [-1, 1]) {
          if (alongX) {
            if (!inView(v, A[1])) continue;
            ctx.moveTo(v, A[1] + sgn * ROAD);
            ctx.lineTo(v, A[1] + sgn * (ROAD + WALK));
          } else {
            if (!inView(A[0], v)) continue;
            ctx.moveTo(A[0] + sgn * ROAD, v);
            ctx.lineTo(A[0] + sgn * (ROAD + WALK), v);
          }
        }
      }
    });
    ctx.stroke();
    ctx.fillStyle = colour.road;
    edges.forEach((_, e) => {
      ctx.beginPath();
      ctx.roundRect(...rect(e, ROAD, ROAD), 10);
      ctx.fill();
    });

    // A dashed line in the middle, not over the junctions and crossings.
    ctx.fillStyle = colour.line;
    edges.forEach((_, e) => {
      const [A, B] = this.ends(e, true);
      const alongX = A[1] === B[1];
      const from = (alongX ? Math.min(A[0], B[0]) : Math.min(A[1], B[1])) + BOX + 14;
      const to = (alongX ? Math.max(A[0], B[0]) : Math.max(A[1], B[1])) - BOX - 14;
      const stops = [...this.roads.zebras, ...this.roads.walks].filter((k) => k.edge === e).map((k) => k.at);
      for (let v = from; v + 28 < to; v += 52) {
        if (stops.some((at) => v + 28 > at - STOP - 6 && v < at + STOP + 6)) continue;
        if (alongX) ctx.fillRect(v, A[1] - 3, 28, 6);
        else ctx.fillRect(A[0] - 3, v, 6, 28);
      }
    });

    // Zebra crossings: white bars along the street, side by side across it.
    this.roads.zebras.forEach((z) => {
      const [cx, cy] = this.crossPoint(z.edge, z.at);
      const [A, B] = this.ends(z.edge, true);
      const alongX = A[1] === B[1];
      ctx.fillStyle = colour.line;
      for (let k = -ROAD + 8; k + 18 <= ROAD - 4; k += 32) {
        if (alongX) ctx.fillRect(cx - CROSS, cy + k, CROSS * 2, 18);
        else ctx.fillRect(cx + k, cy - CROSS, 18, CROSS * 2);
      }
    });
    // Crossings with lights: two rows of white blocks, and a line where the cars wait.
    this.roads.walks.forEach((w) => {
      const [cx, cy] = this.crossPoint(w.edge, w.at);
      const [A, B] = this.ends(w.edge, true);
      const alongX = A[1] === B[1];
      ctx.fillStyle = colour.line;
      for (const edge of [-CROSS, CROSS - 10]) {
        for (let k = -ROAD + 6; k + 10 <= ROAD; k += 20) {
          if (alongX) ctx.fillRect(cx + edge, cy + k, 10, 10);
          else ctx.fillRect(cx + k, cy + edge, 10, 10);
        }
      }
      for (const sgn of [-1, 1]) {
        // The lane on the side the cars come from.
        if (alongX) ctx.fillRect(cx + sgn * STOP - 3, sgn < 0 ? cy : cy - ROAD, 6, ROAD);
        else ctx.fillRect(sgn < 0 ? cx - ROAD : cx, cy + sgn * STOP - 3, ROAD, 6);
      }
    });
    // Stop lines at junctions with lights.
    for (const node of this.roads.lights) {
      const [x, y] = nodes[node];
      edges.forEach(([a, b], e) => {
        if (a !== node && b !== node) return;
        const { d, n } = this.dirOf(e, b === node);
        const px = x - d[0] * (BOX + 4);
        const py = y - d[1] * (BOX + 4);
        if (d[1] === 0) ctx.fillRect(px - 3, n[1] > 0 ? py : py - ROAD, 6, ROAD);
        else ctx.fillRect(n[0] > 0 ? px : px - ROAD, py - 3, ROAD, 6);
      });
    }
  }

  /** Points on the streets, to keep flowers and such off them. */
  points(): P[] {
    const out: P[] = [];
    this.roads.edges.forEach((_, e) => {
      const L = this.lengthOf(e);
      const [A] = this.ends(e, true);
      const { d, n } = this.dirOf(e, true);
      for (let s = -BOX; s <= L + BOX; s += 30) for (let k = -ROAD - WALK + 10; k <= ROAD + WALK - 10; k += 30) out.push([A[0] + d[0] * s + n[0] * k, A[1] + d[1] * s + n[1] * k]);
    });
    return out;
  }
}

function bez(a: P, b: P, c: P, u: number): P {
  const v = 1 - u;
  return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]];
}

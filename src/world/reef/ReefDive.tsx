import { useEffect, useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { drawPerson, useDollReady } from '../doll';
import type { DiveResult, DiveSpec } from './base';
import { CutFree } from './CutFree';
import { useDrag } from '../sciDrag';
import type { CreatureText, CutText, DiveText } from './types';
import './reef.css';

// The dive view: under a dive buoy you go down, and the reef is seen from the side, under water. You swim
// with your finger (hold it where you want to go) or the arrow keys; you are your own kid, in mask and
// flippers, kicking along. The air runs out slowly: then you go up by yourself, keeping what you did.
//
// What there is to do comes from the spec (base.ts and the layers):
//   find   the animal of a trail buoy hides behind a coral head; swim near and it peeks out; tap it for its card.
//   count  animals of a few kinds swim about: tap each one once and it gets a tally mark on Lani's slate.
//   nets   an animal is caught in a net on the reef: tap it and cut it free (the same screen as on the beach).
// The reef itself shows how healthy the island is: coral heads keep their colour or are bleached white, and
// the water is clear or murky.

type Props = {
  spec: DiveSpec;
  text: DiveText;
  cut: CutText;
  creatures: Record<string, CreatureText>;
  onDone: (r: DiveResult) => void;
  debug?: boolean;
};

/** The dive in its own units: how wide and high, where the sand is, where the surface. */
const WORLD = 2600;
const HIGH = 1000;
const FLOOR = 860;
const TOP = 150;
/** How fast you swim (units per second), how near something has to be to tap it, and how big you are. */
const SWIM = 300;
/** How high you swim when you go up: through the surface, out of sight. */
const OUT = -140;
/** How steeply you can point up or down while swimming (about 70 degrees). */
const TILT = 1.2;
const speedOf = (vx: number, vy: number) => Math.hypot(vx, vy);
const NEAR = 300;
const KID = 2.1;
const CORALS = ['rif-tak', 'rif-brein', 'rif-waaier', 'rif-tafel'] as const;
/** How much each kind of coral bends in the current: branches and fans a lot, the brain coral hardly. */
const BEND: Record<string, number> = { 'rif-tak': 0.16, 'rif-waaier': 0.2, 'rif-tafel': 0.07, 'rif-brein': 0.025 };

/**
 * The current along the reef, -1..1 (positive: toward the right). It comes in slow waves that roll along the
 * reef, mostly one way, so the coral bends together and things drift.
 */
function current(x: number, t: number): number {
  return 0.35 + 0.65 * Math.sin(t * 0.55 - x * 0.0025) * (0.75 + 0.25 * Math.sin(t * 0.21));
}

/** Specks of plankton in the water: they drift with the current. Positions in world units. */
type Speck = { x: number; y: number; r: number; p: number };
function makeSpecks(): Speck[] {
  const rnd = seeded(7);
  return Array.from({ length: 90 }, () => ({ x: rnd() * WORLD, y: TOP + rnd() * (FLOOR - TOP), r: 1.5 + rnd() * 3, p: rnd() * 6 }));
}

type Fish = { art: string; x: number; y: number; vx: number; h: number; phase: number; counted: boolean; kind: 'count' | 'look' | 'find' | 'net'; free: number };
type Coral = { art: string; x: number; h: number };
type Puff = { x: number; y: number; vx: number; vy: number; t: number; life: number; r: number; kind: 'sand' | 'spark' };
/** A piece of broken coral: lying on the sand, then (from `t`, the dive's time it was picked up) flying into the bag. */
type Piece = { art: string; x: number; got: boolean; t: number; landed: boolean };
/** How long a piece takes from the sand into the bag: the hop up, then the flight. */
const HOP = 0.22;
const FLY = 0.45;
const PIECE_H = 74;
/** Picking coral up takes swimming to it: down by the sand, right beside it. */
const inReach = (s: { x: number; y: number }, p: Piece) => Math.abs(s.x - p.x) < 140 && s.y > FLOOR - 230;
const ease = (u: number) => 1 - (1 - u) * (1 - u);
/** Where the net bag hangs from you: at your belt (the body is drawn turned, head first, as in the loop). */
function bagAt(s: { x: number; y: number; flip: boolean; tilt: number; time: number }) {
  const a = (s.flip ? -1 : 1) * (Math.PI / 2 + s.tilt);
  const belt = 4 * KID;
  return { x: s.x - Math.sin(a) * belt, y: s.y + Math.sin(s.time * 2) * 4 + Math.cos(a) * belt };
}
/** Where a picked-up piece is now, how big, and how far it has turned; null once it is in the bag. */
function pieceFlight(p: Piece, s: Parameters<typeof bagAt>[0]) {
  const age = s.time - p.t;
  if (p.landed || age >= HOP + FLY) return null;
  if (age < HOP) {
    // A hop up out of the sand, squashed a little as it comes free.
    const u = age / HOP;
    return { x: p.x, y: FLOOR + 30 - 70 * ease(u), h: PIECE_H * (1 + 0.15 * Math.sin(u * Math.PI)), rot: 1.25 - u * 0.6, u: 0 };
  }
  // Then in an arc into the bag, turning over, smaller as it goes in.
  const u = (age - HOP) / FLY;
  const e = u * u * (3 - 2 * u);
  const to = bagAt(s);
  const from = { x: p.x, y: FLOOR - 40 };
  const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 50 };
  const x = (1 - e) * (1 - e) * from.x + 2 * (1 - e) * e * mid.x + e * e * to.x;
  const y = (1 - e) * (1 - e) * from.y + 2 * (1 - e) * e * mid.y + e * e * to.y;
  return { x, y: y + PIECE_H * 0.5, h: PIECE_H * (1 - 0.55 * e), rot: 0.65 + e * Math.PI * 2.5, u };
}

const images = new Map<string, HTMLImageElement>();
function pic(id: string): HTMLImageElement | null {
  let im = images.get(id);
  if (!im) {
    im = new Image();
    im.src = artUrl(id);
    images.set(id, im);
  }
  return im.complete && im.naturalWidth > 0 ? im : null;
}

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

/** The reef of this buoy: coral heads along the sand, white where the island is not healthy enough yet. */
function makeReef(seed: number, health: number): Coral[] {
  const rnd = seeded(seed);
  const list: Coral[] = [];
  for (let x = 120; x < WORLD - 80; x += 150 + rnd() * 110) {
    const art = CORALS[Math.floor(rnd() * CORALS.length)];
    const white = rnd() * 100 > health;
    list.push({ art: white ? `${art}-wit` : art, x, h: 150 + rnd() * 110 });
  }
  return list;
}

/** The animal pictures drawn looking left (the others look right): they are turned the other way to swim. */
const FACES_LEFT = new Set(['clownvis', 'zeepaardje']);

const HEIGHTS: Record<string, number> = { 'vis-zij': 62, clownvis: 64, papegaaivis: 92, 'schildpad-zij': 130, zeepaardje: 96, rog: 150, octopus: 110, rifhaai: 170 };

/** Where an animal is drawn: one hiding behind its coral peeks out to the side as you come near. */
function seenX(f: Fish) {
  return f.kind === 'find' ? f.x + f.free * 70 : f.x;
}

export function ReefDive({ spec, text, cut, creatures, onDone, debug }: Props) {
  useDollReady();
  const canvas = useRef<HTMLCanvasElement>(null);
  const h = Math.max(0, Math.min(100, spec.health));
  const reef = useMemo(() => (spec.flat ? [] : makeReef(spec.seed, h)), [spec.seed, spec.flat, h]);
  /** Everything that moves, kept out of React: the game loop changes it every frame. */
  const st = useRef({
    x: 260,
    y: 420,
    vx: 0,
    vy: 0,
    flip: false,
    phase: 0,
    cam: 0,
    air: spec.air,
    aim: null as { x: number; y: number } | null,
    keys: { l: false, r: false, u: false, d: false },
    bubbles: [] as { x: number; y: number; r: number; t: number }[],
    nextBubble: 0,
    moved: false,
    time: 0,
    fish: [] as Fish[],
    paused: false,
    k: 1,
    /** How long you have been pushing up against the surface: a moment of that and you come up. */
    surfacing: 0,
    /** How far your body points up (negative) or down: follows the way you swim. */
    tilt: 0,
    /** Swimming up to end the dive (seconds since it began), or -1. You no longer steer then. */
    rising: -1,
    specks: makeSpecks(),
    /** Sand stirred up and sparkles (picking up coral): they drift, sink or fade, and are gone after `life` seconds. */
    puffs: [] as Puff[],
    /** What is in your net bag (the coral pieces), and when the last one dropped in: the bag jumps then. */
    bag: [] as string[],
    jolt: -9,
    /** The piece you tapped and are swimming to: picked up as soon as you reach it. */
    want: null as Piece | null,
    /** A school of little fish far off, in the background: where it is across the screen (0..1+), or below 0 while away. */
    school: -0.4,
  });
  const [say, setSay] = useState(() => (spec.find ? text.find : spec.count ? text.count : spec.nets ? text.nets : text.look));
  const [tally, setTally] = useState<Record<string, number>>({});
  const [card, setCard] = useState<string | null>(null);
  const [found, setFound] = useState(false);
  const [freed, setFreed] = useState(0);
  const [cutting, setCutting] = useState<Fish | null>(null);
  const [air, setAir] = useState(1);
  const [howShown, setHowShown] = useState(true);
  const done = useRef(false);
  const counted = useRef(false);
  // Broken coral (spec.pieces, the nursery in warm.ts): pieces lying on the sand along the reef; swim near and tap
  // one to put it in your bag.
  const pieces = useMemo<Piece[]>(
    () => (spec.pieces ? spec.pieces.arts.map((art, i) => ({ art, x: 560 + i * 620 + ((spec.seed * 37 + i * 211) % 200), got: false, t: 0, landed: false })) : []),
    [spec.pieces, spec.seed],
  );
  /** The pieces in the bag, in the order they dropped in (the slate shows them). */
  const [bagged, setBagged] = useState<string[]>([]);
  const gotN = bagged.length;
  /** A piece dropped into the bag (the loop calls it through landRef). */
  const land = () => {
    const s = st.current;
    setBagged([...s.bag]);
    if (spec.pieces && s.bag.length >= pieces.length) {
      play('good', { at: 0.15 });
      setSay(spec.pieces.done);
    }
  };
  const landRef = useRef(land);
  landRef.current = land;
  useEffect(() => {
    if (spec.pieces) setSay(spec.pieces.say);
  }, [spec.pieces]);

  // The animals of this dive.
  useEffect(() => {
    const rnd = seeded(spec.seed + 101);
    const fish: Fish[] = [];
    const swimmer = (art: string, kind: Fish['kind'], x = 300 + rnd() * (WORLD - 600), y = 260 + rnd() * 460): Fish => ({
      art, x, y, vx: (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 50), h: HEIGHTS[art] ?? 70, phase: rnd() * 6, counted: false, kind, free: 0,
    });
    if (spec.count) {
      for (const [art, n] of Object.entries(spec.count)) for (let i = 0; i < n; i++) fish.push(swimmer(art, 'count'));
    } else {
      // A few to look at: more of them on a healthier reef.
      const n = 2 + Math.round((h / 100) * 5);
      for (let i = 0; i < n; i++) fish.push(swimmer(rnd() < 0.7 ? 'vis-zij' : 'papegaaivis', 'look'));
    }
    if (spec.find) {
      // Behind a coral head somewhere along the reef, a different one every dive (not right where you start),
      // peeking out when you come near.
      const away = reef.filter((c) => c.x > 700);
      const c = away[Math.floor(Math.random() * away.length)] ?? reef[reef.length - 1];
      fish.push({ ...swimmer(spec.find, 'find', c.x, FLOOR - c.h * 0.45), vx: 0 });
    }
    spec.nets?.forEach((art, i) => {
      const c = reef[Math.floor(reef.length * (0.4 + i * 0.25))] ?? reef[0];
      fish.push({ ...swimmer(art, 'net', c.x, FLOOR - c.h * 0.55), vx: 0 });
    });
    st.current.fish = fish;
  }, [spec, reef, h]);

  // Planting (spec.plant, the seagrass meadow): marked spots in the sand; drag a shoot from the tray onto one near
  // you (or tap the tray, then the spot). When all are planted, the animal of the meadow comes back.
  const plantSpots = useMemo(() => (spec.plant ? Array.from({ length: spec.plant.n }, (_, i) => 480 + i * Math.min(320, 1700 / Math.max(1, spec.plant!.n - 1))) : []), [spec.plant]);
  /** Which spots are planted, and when (the dive's own time): they grow up from then. */
  const plantedAt = useRef(new Map<number, number>(spec.plant?.grown ? plantSpots.map((_, i) => [i, -10] as [number, number]) : []));
  const [plantedN, setPlantedN] = useState(plantedAt.current.size);
  const plantBack = (animal: string, x: number) => {
    st.current.fish.push({ art: animal, x: x - 260, y: FLOOR - 260, vx: 45, h: HEIGHTS[animal] ?? 90, phase: 0, counted: false, kind: 'look', free: 0 });
  };
  useEffect(() => {
    const p = spec.plant;
    if (!p) return;
    setSay(p.grown ? p.done : p.say);
    if (p.grown && p.animal) plantBack(p.animal, plantSpots[Math.floor(plantSpots.length / 2)] ?? 800);
    // Once when the dive opens: the animals list was just made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec]);
  const plantAt = (at: { x: number; y: number }) => {
    const p = spec.plant;
    if (!p) return;
    const s = st.current;
    const done = plantedAt.current;
    const spot = plantSpots
      .map((x, i) => ({ x, i }))
      .filter((o) => !done.has(o.i))
      .sort((a, b) => Math.abs(a.x - at.x) - Math.abs(b.x - at.x))[0];
    if (!spot || Math.abs(spot.x - at.x) > 150 || at.y < FLOOR - 300) {
      play('hmm');
      setSay(p.where);
      return;
    }
    if (Math.abs(s.x - spot.x) > NEAR + 260) {
      play('hmm');
      setSay(text.closer);
      return;
    }
    done.set(spot.i, s.time);
    setPlantedN(done.size);
    play('squish');
    play('grow', { at: 0.15 });
    if (done.size >= p.n) {
      play('win', { at: 0.4 });
      setSay(p.done);
      if (p.animal) plantBack(p.animal, spot.x);
    } else setSay(p.good);
  };
  const shoot = useDrag<string>((_, x, y) => {
    const r = canvas.current!.getBoundingClientRect();
    const s = st.current;
    plantAt({ x: (x - r.left) / s.k + s.cam, y: (y - r.top) / s.k });
  });

  const finish = () => {
    if (done.current) return;
    done.current = true;
    const s = st.current;
    const all = s.fish.filter((f) => f.kind === 'count');
    const r: DiveResult = {};
    if (found) r.found = true;
    if (spec.count && all.length && all.every((f) => f.counted)) r.tally = { ...spec.count };
    if (freed) r.freed = freed;
    if (spec.plant && plantedAt.current.size >= spec.plant.n) r.planted = plantedAt.current.size;
    const got = pieces.filter((p) => p.got).length;
    if (got) r.pieces = got;
    play('splash');
    onDone(r);
  };
  /** Naar boven: you swim up and out of the water, then the dive ends. */
  const rise = () => {
    const s = st.current;
    if (s.rising < 0) {
      s.rising = 0;
      s.aim = null;
      play('bubble');
    }
  };
  // `finish` reads the latest state; the loop calls it through this.
  const finishRef = useRef(finish);
  finishRef.current = finish;

  // Keys: the arrows (or WASD) swim.
  useEffect(() => {
    const set = (e: KeyboardEvent, on: boolean) => {
      const k = st.current.keys;
      const key = e.key.toLowerCase();
      if (key === 'arrowleft' || key === 'a') k.l = on;
      else if (key === 'arrowright' || key === 'd') k.r = on;
      else if (key === 'arrowup' || key === 'w') k.u = on;
      else if (key === 'arrowdown' || key === 's') k.d = on;
      else return;
      e.preventDefault();
      if (on) {
        st.current.moved = true;
        st.current.want = null;
      }
    };
    const down = (e: KeyboardEvent) => set(e, true);
    const up = (e: KeyboardEvent) => set(e, false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // The game loop.
  useEffect(() => {
    const cv = canvas.current!;
    const ctx = cv.getContext('2d')!;
    let raf = 0;
    let prev = performance.now();
    let hudAt = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = st.current;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cv.clientWidth;
      const H = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      const k = H / HIGH;
      s.k = k;
      const viewW = W / k;
      if (!s.paused) {
        s.time += dt;
        // Swimming: toward the finger, or with the keys.
        let ax = 0;
        let ay = 0;
        if (s.aim) {
          const dx = s.aim.x - s.x;
          const dy = s.aim.y - s.y;
          const d = Math.hypot(dx, dy);
          if (d > 20) {
            ax = dx / d;
            ay = dy / d;
          }
        }
        const kk = s.keys;
        if (s.rising >= 0) {
          // Up to the surface, a little forward: the way out.
          s.rising += dt;
          ax = (s.flip ? -1 : 1) * 0.3;
          ay = -1;
        } else if (kk.l || kk.r || kk.u || kk.d) {
          ax = (kk.r ? 1 : 0) - (kk.l ? 1 : 0);
          ay = (kk.d ? 1 : 0) - (kk.u ? 1 : 0);
          const n = Math.hypot(ax, ay) || 1;
          ax /= n;
          ay /= n;
        }
        const ease = 1 - Math.exp(-dt * 4);
        const pace = s.rising >= 0 ? SWIM * 1.5 : SWIM;
        s.vx += (ax * pace - s.vx) * ease;
        s.vy += (ay * pace - s.vy) * ease;
        // The current carries you a little when you are not swimming yourself.
        const still = ax === 0 && ay === 0 ? 1 : 0.25;
        s.x = Math.max(80, Math.min(WORLD - 80, s.x + (s.vx + current(s.x, s.time) * 22 * still) * dt));
        // Rising, you go on through the surface and out of sight.
        s.y = Math.max(s.rising >= 0 ? OUT : TOP, Math.min(FLOOR - 60, s.y + s.vy * dt));
        if (Math.abs(s.vx) > 20) s.flip = s.vx < 0;
        // Head first where you swim: steeply up or down when you swim up or down, level when you lie still.
        const goal = speedOf(s.vx, s.vy) > 40 ? Math.max(-TILT, Math.min(TILT, Math.atan2(s.vy, Math.abs(s.vx)))) : 0;
        s.tilt += (goal - s.tilt) * (1 - Math.exp(-dt * 6));
        const speed = Math.hypot(s.vx, s.vy);
        s.phase += dt * (3 + speed / 40);
        s.cam += (Math.max(0, Math.min(WORLD - viewW, s.x - viewW / 2)) - s.cam) * (1 - Math.exp(-dt * 5));
        // Pushing up against the surface for a moment takes you up and out, as the button does.
        s.surfacing = s.rising < 0 && s.y <= TOP + 4 && ay < -0.3 ? s.surfacing + dt : 0;
        if (s.surfacing > 0.35) s.rising = 0;
        if (s.rising >= 0 && (s.y <= OUT + 10 || s.rising > 4)) {
          finishRef.current();
          return;
        }
        // The air. When it is gone, up you go.
        s.air = Math.max(0, s.air - dt);
        if (s.air <= 0 && s.rising < 0) s.rising = 0;
        // Bubbles from the snorkel.
        if (s.time > s.nextBubble) {
          const dir = s.flip ? -1 : 1;
          s.bubbles.push({ x: s.x + dir * 70, y: s.y - 20, r: 5 + Math.random() * 6, t: s.time });
          s.nextBubble = s.time + 0.5 + Math.random() * 0.7;
          if (Math.random() < 0.3) play('bubble', { vol: 0.25 });
        }
        s.bubbles = s.bubbles.filter((b) => b.y > 40 && s.time - b.t < 5);
        for (const b of s.bubbles) {
          b.y -= dt * (90 + b.r * 6);
          b.x += dt * current(b.x, s.time) * 40;
        }
        for (const p of s.specks) {
          p.x += dt * (current(p.x, s.time) * 45 + 4);
          p.y += dt * Math.sin(s.time * 0.8 + p.p) * 8;
          if (p.x > WORLD) p.x -= WORLD;
          if (p.x < 0) p.x += WORLD;
        }
        // Swum all the way to the piece you tapped: now you take it.
        if (s.want && !s.want.got && s.rising < 0 && inReach(s, s.want)) {
          const p = s.want;
          s.want = null;
          s.aim = null;
          grabRef.current(p);
        }
        // Coral on its way into the bag: a trail of sparkles, and a jump of the bag when it drops in.
        for (const p of pieces) {
          if (!p.got || p.landed) continue;
          const f = pieceFlight(p, s);
          if (!f) {
            p.landed = true;
            s.bag.push(p.art);
            s.jolt = s.time;
            const b = bagAt(s);
            for (let i = 0; i < 10; i++) {
              const a = (i / 10) * Math.PI * 2;
              s.puffs.push({ x: b.x, y: b.y + 40, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 40, t: s.time, life: 0.6, r: 7 + Math.random() * 5, kind: 'spark' });
            }
            play('plop', { vol: 0.8 });
            play('sparkle', { at: 0.05, vol: 0.4 });
            landRef.current();
          } else if (f.u > 0 && Math.random() < 0.6) {
            s.puffs.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - f.h * 0.5 + (Math.random() - 0.5) * 30, vx: 0, vy: -30, t: s.time, life: 0.5, r: 4 + Math.random() * 5, kind: 'spark' });
          }
        }
        s.puffs = s.puffs.filter((p) => s.time - p.t < p.life);
        for (const p of s.puffs) {
          const drag = Math.exp(-dt * (p.kind === 'sand' ? 2.5 : 4));
          p.vx *= drag;
          p.vy = p.kind === 'sand' ? p.vy * drag + 90 * dt : p.vy * drag;
          p.x += (p.vx + current(p.x, s.time) * 20) * dt;
          p.y = Math.min(FLOOR + 40, p.y + p.vy * dt);
        }
        // Now and then a school passes far away, with the current.
        s.school += dt * 0.045;
        if (s.school > 1.4) s.school = -0.6 - Math.random() * 0.8;
        // The animals.
        for (const f of s.fish) {
          f.phase += dt * 3;
          if (f.kind === 'find') {
            // Peeks out from behind its coral when you come near.
            const near = Math.hypot(s.x - f.x, s.y - f.y) < NEAR * 1.3;
            f.free = Math.max(0, Math.min(1, f.free + (near ? dt * 1.5 : -dt)));
            continue;
          }
          if (f.kind === 'net') {
            if (f.free > 0) {
              // Freed: away it swims.
              f.free += dt;
              f.x += dt * 260;
              f.y -= dt * 60;
            }
            continue;
          }
          f.x += (f.vx + current(f.x, s.time) * 18) * dt;
          f.y += Math.sin(f.phase) * dt * 14;
          if (f.x < 120 || f.x > WORLD - 120) f.vx = -f.vx;
          f.x = Math.max(120, Math.min(WORLD - 120, f.x));
        }
      }

      // ---- drawing ----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // The backdrop, side by side with itself, slower than the reef: far away. Murky over clear as the island is sick.
      const back = (id: string, alpha: number) => {
        const im = pic(id);
        if (!im || alpha <= 0) return;
        const bw = (H * im.naturalWidth) / im.naturalHeight;
        const off = -((s.cam * k * 0.4) % bw);
        ctx.globalAlpha = alpha;
        for (let x = off; x < W; x += bw) ctx.drawImage(im, x, 0, bw + 1, H);
        ctx.globalAlpha = 1;
      };
      back('duik-rif', 1);
      // Warmth whitens the coral, not the water: the sea stays blue, with only a light haze of dirt while it is ill.
      back('duik-rif-ziek', (1 - h / 100) * 0.3);
      // The school far off: small, pale, all turning together.
      const fishPic = pic('vis-zij');
      if (fishPic && s.school > -0.2 && s.school < 1.2) {
        const fh = H * 0.035;
        const fw = (fh * fishPic.naturalWidth) / fishPic.naturalHeight;
        ctx.globalAlpha = 0.32;
        for (let i = 0; i < 9; i++) {
          const fx = s.school * (W + 300) - 150 - (i % 3) * fw * 1.4 - Math.floor(i / 3) * fw * 0.7;
          const fy = H * 0.34 + Math.floor(i / 3) * fh * 1.2 + Math.sin(s.time * 1.5 + i) * fh * 0.3 + Math.sin(s.school * 6) * H * 0.04;
          ctx.drawImage(fishPic, fx, fy, fw, fh);
        }
        ctx.globalAlpha = 1;
      }
      ctx.setTransform(dpr * k, 0, 0, dpr * k, -s.cam * dpr * k, 0);
      // Plankton drifting in the light.
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (const p of s.specks) {
        if (p.x < s.cam - 20 || p.x > s.cam + viewW + 20) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const sprite = (id: string, x: number, y: number, hh: number, o: { flip?: boolean; alpha?: number; rot?: number; bend?: number } = {}) => {
        const im = pic(id);
        if (!im) return;
        const w = (hh * im.naturalWidth) / im.naturalHeight;
        ctx.save();
        ctx.translate(x, y);
        if (o.rot) ctx.rotate(o.rot);
        // Bent from the foot: the top leans over, the foot stays in the sand.
        if (o.bend) ctx.transform(1, 0, -o.bend, 1, 0, 0);
        if (o.flip) ctx.scale(-1, 1);
        if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
        ctx.drawImage(im, -w / 2, -hh, w, hh);
        ctx.restore();
      };
      /** A little four-pointed glint. */
      const star = (x: number, y: number, r: number, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = '#fff8c8';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const d = i % 2 ? r * 0.3 : r;
          ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      // What hides behind the coral goes first.
      for (const f of s.fish) {
        if (f.kind !== 'find') continue;
        sprite(f.art, seenX(f), f.y + f.h / 2 + Math.sin(f.phase) * 3, f.h);
      }
      // The coral heads, standing in the sand.
      for (const c of reef) {
        const kind = c.art.replace(/-wit$/, '');
        const own = Math.sin(s.time * 1.6 + c.x * 0.013) * 0.35;
        sprite(c.art, c.x, FLOOR + 26, c.h, { bend: (BEND[kind] ?? 0.08) * (current(c.x, s.time) + own) });
      }
      // The meadow (spec.plant): the spots still bare, marked in the sand; the shoots planted, growing up and swaying.
      if (spec.plant) {
        const pl = spec.plant;
        const all = plantedAt.current.size >= pl.n;
        plantSpots.forEach((x, i) => {
          const t0 = plantedAt.current.get(i);
          if (t0 === undefined) {
            const q = 0.5 + 0.5 * Math.sin(s.time * 3 + i);
            ctx.strokeStyle = `rgba(255,255,255,${0.45 + q * 0.4})`;
            ctx.lineWidth = 5;
            ctx.setLineDash([14, 12]);
            ctx.beginPath();
            ctx.ellipse(x, FLOOR + 14, 62 + q * 6, 16, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            return;
          }
          const g = Math.min(1, (s.time - t0) / 1.2);
          const bend = 0.14 * (current(x, s.time) + Math.sin(s.time * 1.4 + i) * 0.3);
          sprite(pl.art, x, FLOOR + 30, 190 * (0.3 + 0.7 * g), { bend });
          // Once the whole meadow is planted it fills in between, too.
          if (all && i > 0) {
            const mx = (x + plantSpots[i - 1]) / 2;
            sprite(pl.art, mx, FLOOR + 34, 150 * Math.min(1, g * 0.8 + 0.2), { bend: bend * 1.1, flip: true });
          }
        });
      }
      // Broken coral lying on the sand (spec.pieces), rocking a little in the current.
      for (const p of pieces) {
        if (p.got) continue;
        // Near enough to pick up: it gives a little wiggle and a glint, so you see it can be taken.
        const near = !!spec.pieces && inReach(s, p);
        const wig = near ? Math.sin(s.time * 9) * 0.06 : 0;
        sprite(p.art, p.x, FLOOR + 30, PIECE_H, { rot: 1.25 + Math.sin(s.time * 1.3 + p.x) * 0.04 + wig });
        if (near) star(p.x + 26, FLOOR - 40 + Math.sin(s.time * 3) * 6, 9 + Math.sin(s.time * 5) * 3, 0.9);
      }
      // Animals caught in nets on the coral, wriggling; and the swimmers.
      for (const f of s.fish) {
        if (f.kind === 'find') continue;
        const wob = f.kind === 'net' && f.free === 0 ? Math.sin(s.time * 7) * 0.08 : 0;
        const y = f.y + f.h / 2;
        sprite(f.art, f.x, y, f.h, { flip: f.vx < 0 !== FACES_LEFT.has(f.art), rot: wob, alpha: f.kind === 'net' && f.free > 0 ? Math.max(0, 1 - f.free / 2) : 1 });
        if (f.kind === 'net' && f.free === 0) sprite('net', f.x, y + 10, f.h * 1.15, { alpha: 0.92, rot: -wob });
        if (f.kind === 'count' && f.counted) {
          // A little tick: this one is counted.
          ctx.fillStyle = '#3cc35a';
          ctx.strokeStyle = '#1f3350';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(f.x, f.y - f.h * 0.5 - 18, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(f.x - 7, f.y - f.h * 0.5 - 18);
          ctx.lineTo(f.x - 1, f.y - f.h * 0.5 - 12);
          ctx.lineTo(f.x + 9, f.y - f.h * 0.5 - 25);
          ctx.stroke();
        }
      }
      // You: lying in the water, head first, kicking your flippers.
      const dir = s.flip ? -1 : 1;
      if (spec.pieces) {
        // Your net bag, hanging from your belt (drawn first: it hangs on your far side): it swings behind you as you swim, and jumps when a piece drops in.
        const b = bagAt(s);
        const since = s.time - s.jolt;
        const jump = since < 1.2 ? Math.sin(since * 16) * Math.exp(-since * 5) : 0;
        // It trails behind you, toward your flippers, and sinks a little: never in front of your face, even head down.
        const a = dir * (Math.PI / 2 + s.tilt);
        const back = { x: -Math.sin(a) * 0.8, y: Math.cos(a) * 0.8 + 0.6 };
        const swing = Math.atan2(-back.x, back.y) + Math.max(-0.3, Math.min(0.3, -s.vx / 900)) + Math.sin(s.time * 1.8) * 0.06 + jump * 0.35;
        const grow = 1.3 + Math.min(4, s.bag.length) * 0.07 + Math.abs(jump) * 0.18;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(swing);
        ctx.strokeStyle = '#1f3350';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 18);
        ctx.stroke();
        ctx.translate(0, 18);
        ctx.scale(grow, grow);
        const sack = new Path2D();
        sack.moveTo(-20, 0);
        sack.bezierCurveTo(-34, 18, -36, 50, -14, 60);
        sack.quadraticCurveTo(0, 66, 14, 60);
        sack.bezierCurveTo(36, 50, 34, 18, 20, 0);
        sack.closePath();
        ctx.fillStyle = 'rgba(255, 168, 70, 0.28)';
        ctx.fill(sack);
        ctx.save();
        ctx.clip(sack);
        // What is in it, packed in from the bottom.
        s.bag.forEach((art, i) => {
          const col = i % 2 ? 1 : -1;
          sprite(art, col * 9 - (i % 3) * 3, 66 - Math.floor(i / 2) * 14, 34, { rot: 1 + i * 0.9 });
        });
        // The mesh.
        ctx.strokeStyle = 'rgba(232, 116, 44, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let d = -80; d <= 80; d += 13) {
          ctx.moveTo(d, 0);
          ctx.lineTo(d + 70, 70);
          ctx.moveTo(d, 0);
          ctx.lineTo(d - 70, 70);
        }
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = '#e8742c';
        ctx.lineWidth = 3.5;
        ctx.stroke(sack);
        // The rim with its drawstring.
        ctx.strokeStyle = '#1f3350';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-21, 1);
        ctx.lineTo(21, 1);
        ctx.stroke();
        ctx.restore();
      }
      // Turned around the middle of the body, so tilting does not swing you about.
      ctx.save();
      ctx.translate(s.x, s.y + Math.sin(s.time * 2) * 4);
      ctx.rotate(dir * (Math.PI / 2 + s.tilt));
      ctx.scale(KID, KID);
      drawPerson(ctx, 0, 40, spec.look, { facing: 'side', flip: s.flip, phase: s.phase, moving: Math.hypot(s.vx, s.vy) > 30, time: s.time });
      ctx.restore();
      // Coral on its way into the bag, in front of everything.
      for (const p of pieces) {
        if (!p.got || p.landed) continue;
        const f = pieceFlight(p, s);
        if (f) sprite(p.art, f.x, f.y, f.h, { rot: f.rot });
      }
      // Stirred-up sand and sparkles.
      for (const p of s.puffs) {
        const u = (s.time - p.t) / p.life;
        if (p.kind === 'sand') {
          ctx.fillStyle = `rgba(214, 190, 136, ${0.8 * (1 - u)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * (1 + u * 1.5), 0, Math.PI * 2);
          ctx.fill();
        } else star(p.x, p.y, p.r * (1 - u * 0.6), 1 - u);
      }
      // Bubbles.
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (const b of s.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x + Math.sin((b.y + b.t * 50) / 30) * 6, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Sun flecks dancing on everything.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (h > 30) {
        ctx.fillStyle = `rgba(255,255,255,${0.05 + (h / 100) * 0.06})`;
        for (let i = 0; i < 9; i++) {
          const x = ((i * 233 + s.time * 30) % (W + 200)) - 100;
          ctx.beginPath();
          ctx.ellipse(x, H * 0.2 + (i % 3) * H * 0.22, 60, 12, 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (now > hudAt) {
        hudAt = now + 200;
        setAir(s.air / spec.air);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reef, spec, h]);

  // The finger: hold it where you want to swim; a short tap on an animal does something with it.
  const down = useRef<{ x: number; y: number; t: number; moved: boolean } | null>(null);
  const toWorld = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const s = st.current;
    return { x: (e.clientX - r.left) / s.k + s.cam, y: (e.clientY - r.top) / s.k };
  };
  const onDown = (e: React.PointerEvent) => {
    if (st.current.rising >= 0) return;
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // A pointer the browser no longer knows (it was lifted already): nothing to hold on to.
    }
    down.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    st.current.want = null;
    st.current.aim = toWorld(e);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!down.current) return;
    if (Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 10) down.current.moved = true;
    st.current.aim = toWorld(e);
    st.current.moved = true;
    if (howShown) setHowShown(false);
  };
  const onUp = (e: React.PointerEvent) => {
    const d = down.current;
    down.current = null;
    st.current.aim = null;
    if (!d || d.moved || performance.now() - d.t > 350) return;
    tap(toWorld(e));
  };

  /** A piece in reach goes into the bag: it comes up out of the sand in a little cloud; the loop does the rest (pieceFlight). */
  const grab = (piece: Piece) => {
    const s = st.current;
    if (piece.got) return;
    piece.got = true;
    piece.t = s.time;
    for (let i = 0; i < 14; i++) {
      const a = Math.PI + (i / 13) * Math.PI;
      const v = 70 + Math.random() * 120;
      s.puffs.push({ x: piece.x + (Math.random() - 0.5) * 50, y: FLOOR + 22, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.9, t: s.time, life: 1 + Math.random() * 0.5, r: 8 + Math.random() * 9, kind: 'sand' });
    }
    play('pluck');
    play('whoosh', { at: HOP, vol: 0.4 });
    play('bubble', { at: 0.1, vol: 0.5 });
  };
  const grabRef = useRef(grab);
  grabRef.current = grab;

  const tap = (at: { x: number; y: number }) => {
    const s = st.current;
    // A shoot picked up from the tray with a tap: a tap on the sand plants it.
    if (spec.plant && shoot.chosen) {
      shoot.setChosen(null);
      plantAt(at);
      return;
    }
    // A piece of broken coral on the sand (spec.pieces): near enough, it goes into the bag.
    const piece = pieces.find((p) => !p.got && Math.hypot(at.x - p.x, at.y - (FLOOR + 4)) < 90);
    if (piece && spec.pieces) {
      if (!inReach(s, piece)) {
        // Too far to reach: you swim there yourself, and take it when you get there.
        s.want = piece;
        s.aim = { x: piece.x - (piece.x > s.x ? 70 : -70), y: FLOOR - 110 };
        return;
      }
      grab(piece);
      return;
    }
    const hit = s.fish
      .filter((f) => Math.hypot(at.x - seenX(f), at.y - f.y) < Math.max(70, f.h * 0.7))
      .sort((a, b) => Math.hypot(at.x - seenX(a), at.y - a.y) - Math.hypot(at.x - seenX(b), at.y - b.y))[0];
    if (!hit) {
      // A tap in open water: swim there.
      s.aim = at;
      window.setTimeout(() => {
        if (!down.current) st.current.aim = null;
      }, 900);
      return;
    }
    if (Math.hypot(s.x - hit.x, s.y - hit.y) > NEAR + hit.h) {
      setSay(text.closer);
      s.aim = { x: hit.x - (hit.x > s.x ? 160 : -160), y: hit.y };
      window.setTimeout(() => {
        if (!down.current) st.current.aim = null;
      }, 1200);
      return;
    }
    if (hit.kind === 'find' && hit.free > 0.4 && !found) {
      play('sparkle');
      setCard(hit.art);
      s.paused = true;
      return;
    }
    if (hit.kind === 'count' && !hit.counted) {
      hit.counted = true;
      play('write');
      play('pop', { at: 0.05, vol: 0.5 });
      setTally((t) => ({ ...t, [hit.art]: (t[hit.art] ?? 0) + 1 }));
      const all = s.fish.filter((f) => f.kind === 'count');
      if (all.every((f) => f.counted) && !counted.current) {
        counted.current = true;
        play('win', { at: 0.2 });
        setSay(fmt(text.counted, { n: all.length }));
      }
      return;
    }
    if (hit.kind === 'net' && hit.free === 0) {
      if (!spec.scissors) {
        play('hmm');
        setSay(text.noScissors);
        return;
      }
      s.paused = true;
      setCutting(hit);
      return;
    }
    if (hit.kind === 'look' || hit.kind === 'count') play('bubble');
  };

  const closeCard = () => {
    setCard(null);
    setFound(true);
    st.current.paused = false;
    const f = st.current.fish.find((x) => x.kind === 'find');
    if (f) {
      f.kind = 'look';
      f.vx = 70;
    }
    setSay(text.next);
  };

  const cutDone = (ok: boolean) => {
    const f = cutting;
    setCutting(null);
    st.current.paused = false;
    if (!ok || !f) return;
    f.free = 0.01;
    play('good');
    setFreed((n) => n + 1);
    setSay(text.freed);
  };

  const kinds = spec.count ? Object.keys(spec.count) : [];
  const allCounted = !!spec.count && kinds.every((k) => (tally[k] ?? 0) >= (spec.count![k] ?? 0));
  const taskDone = (spec.find && found) || allCounted || (spec.nets && freed >= spec.nets.length);
  const low = air < 0.25;

  return (
    <div className="dive">
      <canvas ref={canvas} className="dive__sea" data-swim-cursor onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />

      <div className="dive__top">
        <div className={low ? 'dive__air is-low' : 'dive__air'} aria-label={text.air}>
          <span>{text.air}</span>
          <i style={{ width: `${Math.round(air * 100)}%` }} />
        </div>
        <button className="icon-btn" onClick={rise} aria-label={text.up}>
          ✕
        </button>
      </div>

      <p className="cp__say dive__say" key={say}>
        {howShown && !st.current.moved ? `${say} ${text.how}` : low ? text.airOut : say}
      </p>

      {spec.count && (
        <div className="dive__slate">
          <h3>{text.slate}</h3>
          {kinds.map((k) => {
            const n = tally[k] ?? 0;
            return (
              <div key={k} className="dive__row">
                <Art id={k} />
                <span className="dive__tally">
                  {Array.from({ length: n }, (_, i) => (
                    <i key={i} className={i % 5 === 4 ? 'is-five' : ''} />
                  ))}
                </span>
                <b>{n}</b>
              </div>
            );
          })}
        </div>
      )}

      {taskDone && !card && !cutting && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={rise}>
          {text.up}
        </button>
      )}

      {card && (
        <div className="dive__card">
          <Art id={card} />
          <h2>{creatures[card]?.name ?? card}</h2>
          <p>{creatures[card]?.fact}</p>
          <button className="btn btn--big btn--green" onClick={closeCard}>
            {text.onward}
          </button>
        </div>
      )}

      {cutting && <CutFree spec={{ art: cutting.art, strands: 6, seed: Math.round(cutting.x), under: true }} text={cut} onDone={cutDone} />}

      {spec.plant && plantedN < spec.plant.n && (
        <div className="dive__tray">
          <button className={shoot.chosen ? 'dive__shoot is-chosen' : 'dive__shoot'} style={{ touchAction: 'none' }} onPointerDown={shoot.grab('shoot')} aria-label={spec.plant.say}>
            <Art id={spec.plant.art} className={shoot.drag?.moved ? 'is-lifted' : ''} />
            <b>{spec.plant.n - plantedN}</b>
          </button>
        </div>
      )}
      {spec.plant && shoot.drag?.moved && <Art id={spec.plant.art} className="dive__ghost" style={{ left: shoot.drag.x, top: shoot.drag.y }} />}
      {spec.pieces && (
        <div className="dive__slate">
          <div className="dive__row dive__bagrow">
            {spec.pieces.arts.map((art, i) =>
              i < gotN ? (
                <span key={`got${i}`} className="dive__slot is-got">
                  <Art id={bagged[i]} />
                </span>
              ) : (
                <span key={`open${i}`} className="dive__slot">
                  <Art id={art} />
                </span>
              ),
            )}
            <b key={gotN} className="dive__count">
              {gotN} / {spec.pieces.arts.length}
            </b>
          </div>
        </div>
      )}
      {spec.pieces && gotN >= spec.pieces.arts.length && !taskDone && !card && !cutting && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={rise}>
          {text.up}
        </button>
      )}
      {spec.plant && plantedN >= spec.plant.n && !taskDone && !card && !cutting && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={rise}>
          {text.up}
        </button>
      )}

      {debug && (
        <div className="dive__debug">
          <button
            className="btn btn--ghost"
            onClick={() => {
              const s = st.current;
              if (spec.find) {
                setFound(true);
              }
              s.fish.forEach((f) => {
                if (f.kind === 'count' && !f.counted) {
                  f.counted = true;
                }
              });
              if (spec.count) setTally({ ...spec.count });
              if (spec.nets) setFreed(spec.nets.length);
              if (spec.pieces) {
                pieces.forEach((p) => {
                  if (!p.landed) st.current.bag.push(p.art);
                  p.got = p.landed = true;
                });
                land();
              }
              if (spec.plant) {
                if (plantedAt.current.size < spec.plant.n && spec.plant.animal) plantBack(spec.plant.animal, plantSpots[0] ?? 800);
                plantSpots.forEach((_, i) => plantedAt.current.has(i) || plantedAt.current.set(i, st.current.time));
                setPlantedN(plantedAt.current.size);
                setSay(spec.plant.done);
              }
            }}
          >
            Debug: done
          </button>
        </div>
      )}
    </div>
  );
}

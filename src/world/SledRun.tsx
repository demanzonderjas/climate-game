import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art, artUrl } from '../components/Art';
import { fmt, getT } from '../i18n';
import type { SledRunText } from '../i18n/nl-sledrun';
import { hold, play } from '../lib/sound';
import { drawPerson, useDollReady } from './doll';
import type { Look } from './draw';
import { dressFor, loadStyle, lookOf } from './looks';
import './sledrun.css';

// The ride along IJseiland's sled trail, from the kennel to the camp: a full-screen game of its own.
//
//   intro   Olaf's story before the first ride, and how to play.
//   run     seen from the side, the snowfield scrolling past. The team runs by itself; you steer it up and down
//           the trail (drag, point, or the arrow keys) and jump (the button, a short tap in the sky, or the space bar). The dogs jump
//           first and the sled after them, like a wave, so a jump has to be in time. Rocks, stumps, meltwater
//           and foxes can be jumped; trees, ice blocks and reindeer you steer round. Fish make the team faster.
//           The warmer the island, the more meltwater lies on the trail.
//   result  at the camp: your time, the stars (fewer bumps, more stars), and something Olaf says.

type Props = {
  /** How healthy the island is, 0..100: less healthy means more meltwater on the trail. */
  health: number;
  /** Your best time so far (seconds), or null. */
  best: number | null;
  /** Olaf's story before the ride (the first time). */
  story: boolean;
  look?: Look;
  /** Leaving the screen: whether you reached the camp at least once this visit, and your best time then. */
  onDone: (r: { finished: boolean; time: number }) => void;
  debug?: boolean;
};

type Kind = 'rock' | 'stump' | 'melt' | 'tree' | 'ice' | 'fox' | 'deer' | 'fish';
/**
 * What each thing on the trail is like, in trail units: its picture and how tall it is drawn, how long it is
 * along the trail (`w`, where it can be hit), how much of the trail's width it takes (`hd`, half, as a part of
 * the width), and whether you can jump over it (`low`).
 */
const KINDS: Record<Kind, { art: string; h: number; w: number; hd: number; low: boolean; flat?: number; flip?: boolean }> = {
  rock: { art: 'steen', h: 46, w: 50, hd: 0.07, low: true },
  stump: { art: 'stump', h: 52, w: 50, hd: 0.07, low: true },
  melt: { art: 'smeltplek', h: 130, w: 96, hd: 0.1, low: true, flat: 0.42 },
  tree: { art: 'sneeuwden', h: 150, w: 50, hd: 0.07, low: false },
  ice: { art: 'ijsblok', h: 74, w: 64, hd: 0.08, low: false },
  fox: { art: 'poolvos-loopt', h: 56, w: 60, hd: 0.06, low: true, flip: true },
  deer: { art: 'rendier', h: 125, w: 80, hd: 0.08, low: false, flip: true },
  fish: { art: 'vis', h: 38, w: 50, hd: 0.08, low: true },
};

type Thing = { kind: Kind; x: number; d: number; vd: number; hit: number; gone: boolean };

/** The trail from the kennel to the camp, in trail units; the camp's finish flags stand at the end. */
const LEN = 15000;
/** Running speed (units per second): normal, with a fish, and after a bump. */
const SPEED = 330;
const FAST = 470;
const SLOW = 120;
/** How quickly the team gets back to speed after a bump (units per second, each second). */
const PICKUP = 150;
/** Seconds a fish keeps the team fast. */
const FISH_T = 2.5;
/**
 * A jump: how far along the trail the dogs are in the air, and how high they go. Over `LOW_Z` nothing low can
 * touch it. The jump is measured in trail, not in time: every part of the team leaves the snow at the spot where
 * the front dogs did, so if the dogs clear something, the sled clears it too, however fast the team goes.
 * Long enough that the longest part (the sled) clears the widest thing (meltwater) with room to spare.
 */
const JUMP_LEN = 340;
const JUMP_Z = 62;
const LOW_Z = 14;
/** The jump goes up quickly and floats at the top: its arc is cut off at this times its height. */
const JUMP_LIFT = 1.6;
/** The part of the jump at each end where it is not over `LOW_Z` yet. */
const JUMP_EDGE = Math.asin(LOW_Z / (JUMP_Z * JUMP_LIFT)) / Math.PI;
/** After a bump the team can't be hit again for a moment. */
const SAFE_T = 1.1;
/** How fast the team crosses the trail (parts of the width per second). */
const STEER = 1.9;
const SLED_H = 92;
/** The part of the sled picture under its runners (empty). */
const SLED_FOOT = 0.23;
const DOG_H = 56;
/** From the middle of the sled to the first pair of dogs, and between the pairs (trail units). */
const TEAM_GAP = 34;
const PAIR_GAP = 62;
const HALF_TEAM = 0.07;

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
const wideOf = (id: string, h: number) => {
  const im = pic(id);
  return im ? (h * im.naturalWidth) / im.naturalHeight : h;
};

function texts(): SledRunText {
  return getT().sledrun;
}

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

/**
 * The things along the trail, in rows. A row never closes the whole trail with something you can't jump:
 * a fence of low things (a line of meltwater, say) has to be jumped, everything else leaves a way round.
 */
function makeTrail(seed: number, health: number): Thing[] {
  const rnd = seeded(seed);
  const things: Thing[] = [];
  const warm = 1 - Math.max(0, Math.min(100, health)) / 100;
  const meltChance = 0.2 + warm * 0.5;
  const add = (kind: Kind, x: number, d: number, vd = 0) => things.push({ kind, x, d: Math.max(0.04, Math.min(0.96, d)), vd, hit: -1, gone: false });
  const low = (): Kind => (rnd() < meltChance ? 'melt' : rnd() < 0.55 ? 'rock' : 'stump');
  const tall = (): Kind => (rnd() < 0.62 ? 'tree' : 'ice');
  let x = 1300;
  while (x < LEN - 900) {
    const q = x / LEN;
    const r = rnd();
    if (r < 0.26) {
      // One thing, somewhere on the trail.
      add(rnd() < 0.5 ? low() : tall(), x, rnd());
    } else if (r < 0.5) {
      // Two, far enough apart to get through between them or round them.
      const a = rnd() * 0.35;
      add(rnd() < 0.5 ? low() : tall(), x, a);
      add(rnd() < 0.5 ? low() : tall(), x + (rnd() - 0.5) * 120, a + 0.5 + rnd() * 0.15);
    } else if (r < 0.62 && q > 0.18) {
      // A fence of low things all across: jump!
      const kind = rnd() < meltChance + 0.15 ? 'melt' : 'rock';
      for (let d = 0.1; d < 1; d += 0.2) add(kind, x + (rnd() - 0.5) * 30, d);
    } else if (r < 0.74) {
      // A row of fish to follow, with a tree on the way to the next one now and then.
      const d = 0.15 + rnd() * 0.7;
      for (let k = 0; k < 3; k++) add('fish', x + k * 90, d);
      if (rnd() < 0.5) add(tall(), x + 380, d + (rnd() < 0.5 ? 0.3 : -0.3));
    } else if (r < 0.86 && q > 0.12) {
      // An animal crossing the trail.
      const fromFar = rnd() < 0.5;
      const deer = rnd() < 0.4;
      add(deer ? 'deer' : 'fox', x + 500, fromFar ? 0.02 : 0.98, (fromFar ? 1 : -1) * (deer ? 0.18 : 0.3));
    } else {
      // A little wood: trees on one side.
      const top = rnd() < 0.5;
      for (let k = 0; k < 3; k++) add('tree', x + k * 110 + rnd() * 40, top ? 0.08 + k * 0.1 : 0.92 - k * 0.1);
      add('fish', x + 160, top ? 0.8 : 0.2);
    }
    x += (440 + rnd() * 300) * (1 - q * 0.3);
  }
  return things.sort((a, b) => a.x - b.x);
}

/** The game's state, kept outside React: it changes every frame. */
type Run = {
  things: Thing[];
  /** Where the sled's middle is along the trail, how fast it goes, and the speed it is getting back to. */
  dist: number;
  v: number;
  /** Across the trail: 0 the far side, 1 the near side; and where it steers to. */
  d: number;
  want: number;
  /** Where along the trail the front dogs' middle was when the last jump started. */
  jumpSpot: number;
  fastUntil: number;
  safeUntil: number;
  time: number;
  /** Seconds since the start signal (negative while counting down). */
  clock: number;
  fish: number;
  bumps: number;
  done: boolean;
  /** When the team crossed the finish (seconds of `time`), or -1. */
  endAt: number;
  phase: number;
  spray: { x: number; y: number; vx: number; vy: number; t: number }[];
};

function newRun(seed: number, health: number): Run {
  return {
    things: makeTrail(seed, health), dist: 0, v: 0, d: 0.5, want: 0.5, jumpSpot: -1e9, fastUntil: 0, safeUntil: 0,
    time: 0, clock: -3, fish: 0, bumps: 0, done: false, endAt: -1, phase: 0, spray: [],
  };
}

/** The parts of the team, from the front: the two pairs of dogs, then the sled; how far ahead of the sled's middle each is. */
function parts(sledW: number): { off: number; len: number }[] {
  return [
    { off: sledW * 0.5 + TEAM_GAP + PAIR_GAP, len: DOG_H * 1.2 },
    { off: sledW * 0.5 + TEAM_GAP, len: DOG_H * 1.2 },
    { off: 0, len: sledW },
  ];
}

/** How high part `off` of the team is in the air: the dogs in front jump first, the rest follows where they jumped. */
function partZ(st: Run, off: number, len: number): number {
  // A part longer than a pair of dogs takes off a little earlier and lands a little later, so it clears the same.
  // (Stretched for the low ends of the arc, where it isn't over `LOW_Z` yet.)
  const pad = (len - DOG_H * 1.2) / 2 / (1 - 2 * JUMP_EDGE);
  const t = (st.dist + off - (st.jumpSpot - pad)) / (JUMP_LEN + pad * 2);
  return t > 0 && t < 1 ? Math.min(1, Math.sin(t * Math.PI) * JUMP_LIFT) * JUMP_Z : 0;
}

export function SledRun({ health, best, story, look: lookProp, onDone, debug }: Props) {
  const tx = texts();
  useDollReady();
  const look = useMemo<Look>(() => lookProp ?? lookOf(dressFor(loadStyle(), true)), [lookProp]);
  const [phase, setPhase] = useState<'intro' | 'run' | 'result'>('intro');
  const [count, setCount] = useState<number | 'go' | null>(null);
  const [hud, setHud] = useState({ q: 0, fish: 0, bumps: 0 });
  const [pops, setPops] = useState<{ id: number; text: string; bad: boolean; art?: string }[]>([]);
  const [last, setLast] = useState<{ time: number; fish: number; bumps: number; record: boolean } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const runs = useRef(0);
  const st = useRef<Run>(newRun(1, health));
  const bestNow = useRef(best);
  const finished = useRef<number | null>(null);
  const keys = useRef({ up: false, down: false });
  const pointer = useRef<number | null>(null);
  const popId = useRef(0);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const pop = (text: string, bad: boolean, art?: string) => {
    const id = ++popId.current;
    setPops((p) => [...p.slice(-2), { id, text, bad, art }]);
    window.setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 1400);
  };

  const jump = () => {
    const s = st.current;
    if (phaseRef.current !== 'run' || s.clock < 0 || s.endAt >= 0) return;
    // Not again while the sled is still in the air from the last one.
    if (s.dist - s.jumpSpot < JUMP_LEN + 100) return;
    s.jumpSpot = s.dist + parts(SLED_H)[0].off;
    play('jump');
    play('bark', { vol: 0.4, rate: 1.2 });
  };

  const start = () => {
    runs.current += 1;
    st.current = newRun(runs.current * 7 + Math.round(Math.random() * 1000), health);
    if (debug) (window as unknown as { sledrun?: Run }).sledrun = st.current;
    setHud({ q: 0, fish: 0, bumps: 0 });
    setPops([]);
    setPhase('run');
    play('tap');
  };

  // The countdown at the start of each ride.
  useEffect(() => {
    if (phase !== 'run') return;
    setCount(3);
    play('beep');
    const timers = [
      window.setTimeout(() => (setCount(2), play('beep')), 800),
      window.setTimeout(() => (setCount(1), play('beep')), 1600),
      window.setTimeout(() => {
        setCount('go');
        play('beep-go');
        play('bark', { vol: 0.6 });
        play('bark', { vol: 0.5, rate: 1.2, at: 0.2 });
      }, 2400),
      window.setTimeout(() => setCount(null), 3300),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [phase, runs.current]);

  // Keys: up and down steer, space (or W, or the right arrow) jumps.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.current.up = true;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.current.down = true;
      else if (e.key === ' ' || e.key === 'ArrowRight') jump();
      else return;
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.current.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.current.down = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // The game loop: runs all the time (the intro shows the team standing ready on the trail).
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
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      const s = st.current;
      if (phaseRef.current === 'run') step(s, dt, W, H);
      else s.time += dt;
      draw(ctx, s, W, H, dpr);
      if (phaseRef.current === 'run' && now - hudAt > 120) {
        hudAt = now;
        setHud({ q: Math.min(1, s.dist / LEN), fish: s.fish, bumps: s.bumps });
      }
    };

    /** Where the trail is on the screen: its far and near edge, and how big a trail unit is. */
    const layout = (W: number, H: number) => {
      const k = Math.min(H / 520, W / 760);
      const far = H * 0.62, near = H * 0.93;
      const sledW = wideOf('hondenslee', SLED_H);
      const sledX = Math.max(sledW * 0.6 * k + 16, W * 0.13);
      return { k, far, near, sledX, sledW };
    };
    const yOf = (L: ReturnType<typeof layout>, d: number) => L.far + d * (L.near - L.far);
    /** Things further away are drawn a little smaller. */
    const sizeAt = (d: number) => 0.78 + 0.34 * d;

    const step = (s: Run, dt: number, W: number, H: number) => {
      s.time += dt;
      s.clock += dt;
      const L = layout(W, H);
      // Steering: towards the finger, or with the keys.
      if (pointer.current !== null) s.want = Math.max(0, Math.min(1, (pointer.current - L.far) / (L.near - L.far)));
      if (keys.current.up) s.want = Math.max(0, s.want - STEER * dt);
      if (keys.current.down) s.want = Math.min(1, s.want + STEER * dt);
      if (s.clock < 0) return;
      const delta = s.want - s.d;
      s.d += Math.sign(delta) * Math.min(Math.abs(delta), STEER * dt);
      // Speed: after the finish the team slows down and stops at the camp.
      if (s.endAt >= 0) {
        s.v = Math.max(0, s.v - 420 * dt);
        if (s.v === 0 && !s.done) {
          s.done = true;
          finish(s);
        }
      } else {
        const top = s.time < s.fastUntil ? FAST : SPEED;
        s.v = s.v < top ? Math.min(top, s.v + (s.clock < 1 ? 400 : PICKUP) * dt) : Math.max(top, s.v - 200 * dt);
      }
      s.dist += s.v * dt;
      s.phase += s.v * dt * 0.035;
      if (s.endAt < 0 && s.dist >= LEN) {
        s.endAt = s.time;
        play('cheer');
        play('bell', { at: 0.1 });
      }
      // The runners hiss over the snow, louder the faster.
      if (s.v > 20) hold('sled', 0.3 + (s.v / FAST) * 0.7, 0.8 + (s.v / FAST) * 0.4);
      if (s.v > 60 && Math.random() < dt * 0.25) play('bark', { vol: 0.25, rate: 0.95 + Math.random() * 0.3 });
      // Snow sprays up behind the runners.
      if (s.v > 60 && Math.random() < dt * 30) s.spray.push({ x: -L.sledW * 0.5, y: 0, vx: -60 - Math.random() * 80, vy: -40 - Math.random() * 60, t: 0 });
      s.spray = s.spray.filter((p) => (p.t += dt) < 0.6).map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 200 * dt }));

      // Animals crossing; then what the team runs into.
      const ps = parts(L.sledW);
      const front = ps[0].off;
      for (const o of s.things) {
        if (o.gone) continue;
        if (o.vd && o.x - s.dist < 1400) o.d += o.vd * dt;
        if (o.d < -0.15 || o.d > 1.15) o.gone = true;
        if (o.hit >= 0 || o.x < s.dist - 400 || o.x > s.dist + front + 200) continue;
        const kind = KINDS[o.kind];
        if (Math.abs(o.d - s.d) > kind.hd + HALF_TEAM) continue;
        for (const p of ps) {
          const a = s.dist + p.off - p.len / 2, b = s.dist + p.off + p.len / 2;
          if (o.x + kind.w / 2 < a || o.x - kind.w / 2 > b) continue;
          if (o.kind === 'fish') {
            o.hit = s.time;
            s.fish += 1;
            s.fastUntil = s.time + FISH_T;
            play('munch');
            play('coin', { vol: 0.5 });
            if (s.fish % 3 === 1) pop(tx.fish, false, 'vis');
            break;
          }
          if (kind.low && partZ(s, p.off, p.len) > LOW_Z) continue;
          if (s.time < s.safeUntil) break;
          o.hit = s.time;
          s.bumps += 1;
          s.safeUntil = s.time + SAFE_T;
          s.v = Math.min(s.v, SLOW);
          s.fastUntil = 0;
          if (o.kind === 'melt') {
            play('splash');
            pop(tx.splash, true);
          } else {
            play('thud');
            play('yap', { at: 0.05 });
            if (o.kind === 'fox' || o.kind === 'deer') o.vd *= 2.5;
            pop(tx.bump[s.bumps % tx.bump.length], true);
          }
          break;
        }
      }
    };

    const finish = (s: Run) => {
      // From the start signal to crossing the finish (the slowing down after it doesn't count).
      const t = Math.max(1, Math.round((s.clock - (s.time - s.endAt)) * 10) / 10);
      const record = bestNow.current === null || t < bestNow.current;
      if (record) bestNow.current = t;
      finished.current = finished.current === null ? t : Math.min(finished.current, t);
      setLast({ time: t, fish: s.fish, bumps: s.bumps, record: record && best !== null });
      setPhase('result');
      play('win');
    };

    const img = (id: string, x: number, y: number, h: number, flip = false, alpha = 1, flat = 1) => {
      const im = pic(id);
      if (!im) return;
      const w = (h * im.naturalWidth) / im.naturalHeight;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(im, -w / 2, -h * flat, w, h * flat);
      ctx.restore();
    };

    const shadow = (x: number, y: number, rx: number) => {
      ctx.fillStyle = 'rgba(70, 110, 150, 0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, rx * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    /** The backdrop: copies side by side, every other one mirrored so they meet without a seam. */
    const backdrop = (W: number, H: number, s: Run, k: number) => {
      const bg = pic('sleetocht');
      if (!bg) {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#9fd8f7');
        g.addColorStop(0.55, '#e6f5fd');
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        return;
      }
      const horizon = 250 / bg.naturalHeight;
      const scale = H / bg.naturalHeight;
      const tw = bg.naturalWidth * scale;
      const band = (sy: number, sh: number, off: number) => {
        const o = ((off % (2 * tw)) + 2 * tw) % (2 * tw);
        for (let i = -1; i * tw - o < W; i++) {
          const x = i * tw - o;
          if (x + tw < 0) continue;
          ctx.save();
          const mirrored = ((i % 2) + 2) % 2 === 1;
          if (mirrored) {
            ctx.translate(x + tw, 0);
            ctx.scale(-1, 1);
          } else ctx.translate(x, 0);
          ctx.drawImage(bg, 0, sy, bg.naturalWidth, sh, 0, sy * scale, tw, sh * scale + 1);
          ctx.restore();
        }
      };
      const hy = Math.round(bg.naturalHeight * horizon);
      band(0, hy, s.dist * k * 0.12);
      band(hy, bg.naturalHeight - hy, s.dist * k);
    };

    const draw = (c: CanvasRenderingContext2D, s: Run, W: number, H: number, dpr: number) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const L = layout(W, H);
      const { k, sledX } = L;
      backdrop(W, H, s, k);
      const xOf = (x: number) => sledX + (x - s.dist) * k;
      const ps = parts(L.sledW);
      const front = ps[0].off;

      // The trail itself: a band of packed snow with the grooves of sleds that went before.
      c.save();
      c.fillStyle = 'rgba(255, 255, 255, 0.35)';
      c.fillRect(0, L.far - 18 * k, W, L.near - L.far + 36 * k);
      c.strokeStyle = 'rgba(120, 160, 195, 0.22)';
      c.lineWidth = 2;
      const groove = (s.dist * k) % 160;
      for (const d of [0.12, 0.38, 0.62, 0.88]) {
        const y = yOf(L, d);
        c.setLineDash([90, 70]);
        c.lineDashOffset = groove;
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
      c.restore();

      // Everything that stands on the trail, far first.
      const draws: { d: number; f: () => void }[] = [];
      for (const o of s.things) {
        if (o.gone) continue;
        const x = xOf(o.x);
        if (x < -300 || x > W + 300) continue;
        const kind = KINDS[o.kind];
        const sz = sizeAt(o.d) * k;
        const y = yOf(L, o.d);
        draws.push({
          d: o.kind === 'melt' ? -1 + o.d : o.d,
          f: () => {
            if (o.kind === 'fish') {
              if (o.hit >= 0) {
                // Caught: it flies up to the counter and fades.
                const q = (s.time - o.hit) / 0.5;
                if (q < 1) img(kind.art, x, y - 40 * sz - q * 120 * sz, kind.h * sz * (1 - q * 0.5), false, 1 - q);
                return;
              }
              shadow(x, y, 16 * sz);
              img(kind.art, x, y - 18 * sz + Math.sin(s.time * 5 + o.x) * 5 * sz, kind.h * sz);
              return;
            }
            let dx = 0, rot = 0, alpha = 1;
            // Something tall in front of the team is see-through, so you never lose the dogs behind it.
            if (!kind.low && o.d > s.d && x > sledX - L.sledW * 0.6 * k && x < sledX + (front + 60) * k) alpha = 0.5;
            if (o.hit >= 0 && o.kind !== 'melt') {
              // Knocked: it tips over and fades away.
              const q = Math.min(1, (s.time - o.hit) / 0.7);
              dx = q * 30 * sz;
              rot = q * 0.5;
              alpha = 1 - q * 0.6;
            }
            if (o.kind !== 'melt') shadow(x + dx, y, kind.h * 0.35 * sz);
            c.save();
            c.translate(x + dx, y);
            c.rotate(rot);
            const bob = o.vd ? Math.abs(Math.sin(s.time * 9 + o.x)) * -4 * sz : 0;
            img(kind.art, 0, bob, kind.h * sz, !!kind.flip, alpha, kind.flat ?? 1);
            c.restore();
            if (o.kind === 'melt' && o.hit >= 0 && s.time - o.hit < 0.6) {
              // A splash of meltwater.
              const q = (s.time - o.hit) / 0.6;
              c.fillStyle = `rgba(90, 170, 235, ${0.8 * (1 - q)})`;
              for (let n = 0; n < 7; n++) {
                const a = Math.PI * (0.15 + (n / 6) * 0.7);
                c.beginPath();
                c.arc(x + Math.cos(a) * q * 70 * sz, y - 20 * sz - Math.sin(a) * q * 60 * sz + q * q * 40 * sz, 5 * sz * (1 - q * 0.5), 0, Math.PI * 2);
                c.fill();
              }
            }
          },
        });
      }

      // The camp at the end of the trail: the finish flags and the station.
      const endX = xOf(LEN);
      if (endX < W + 400) {
        draws.push({ d: -0.6, f: () => img('station', endX + 260 * k, yOf(L, 0) - 6 * k, 210 * k * sizeAt(0)) });
        for (const d of [-0.02, 1.02]) draws.push({ d, f: () => img('racevlag', endX, yOf(L, d), 90 * k * sizeAt(d)) });
      }

      // The team: two pairs of dogs in front, the sled with you on it behind.
      const safe = s.time < s.safeUntil && Math.floor(s.time * 12) % 2 === 0;
      const running = phaseRef.current === 'run' && s.v > 20;
      const sz = sizeAt(s.d) * k;
      const teamY = yOf(L, s.d);
      const pairDog = (off: number, side: number, n: number) => {
        const d = s.d + side * 0.035;
        const y = yOf(L, d);
        const z = partZ(s, off, DOG_H * 1.2);
        const x = sledX + off * k + side * -6 * k;
        const gait = running ? Math.sin(s.phase + n * 1.7) : 0;
        draws.push({
          d: d + 0.0001 * n,
          f: () => {
            shadow(x, y, DOG_H * 0.45 * sz);
            img(running || z > 0 ? 'sledehond-tuig' : 'sledehond-tuig-staan', x, y - z * sz + Math.min(0, gait) * 4 * sz, DOG_H * sizeAt(d) * k, false, safe ? 0.45 : 1);
          },
        });
      };
      ps.slice(0, 2).forEach((p, n) => {
        pairDog(p.off, -1, n * 2);
        pairDog(p.off, 1, n * 2 + 1);
      });
      draws.push({
        d: s.d,
        f: () => {
          const z = partZ(s, 0, L.sledW);
          const bump = running ? Math.sin(s.phase * 2.2) * 1.2 * sz : 0;
          const y = teamY - z * sz + bump;
          shadow(sledX, teamY, L.sledW * 0.45 * sz);
          // The gangline: from the front of the sled, through the harness of the back pair, to the front pair.
          c.strokeStyle = '#5a3d24';
          c.lineWidth = 2.2 * sz;
          c.lineJoin = 'round';
          c.beginPath();
          c.moveTo(sledX + SLED_H * 0.44 * sz, y - SLED_H * 0.17 * sz);
          for (const p of [...ps.slice(0, 2)].reverse()) {
            const pz = partZ(s, p.off, p.len);
            c.lineTo(sledX + p.off * k + DOG_H * 0.05 * sz, teamY - pz * sz - DOG_H * 0.55 * sz);
          }
          c.stroke();
          c.save();
          c.globalAlpha = safe ? 0.45 : 1;
          // Standing on the back ends of the runners.
          c.translate(sledX - L.sledW * 0.43 * sz, y + 1 * sz);
          c.scale(sz * 1.15, sz * 1.15);
          drawPerson(c, 0, 0, look, { facing: 'side', flip: false, phase: 0, moving: false, time: s.time });
          c.restore();
          // The sled picture has empty room under the runners: draw it lower, so the runners are on the snow.
          img('hondenslee', sledX, y + SLED_H * SLED_FOOT * sz, SLED_H * sz, false, safe ? 0.45 : 1);
          // Snow spraying up from the runners.
          c.fillStyle = 'rgba(255, 255, 255, 0.9)';
          for (const p of s.spray) {
            c.beginPath();
            c.arc(sledX + p.x * sz, teamY + p.y * sz, 4 * sz * (1 - p.t / 0.6), 0, Math.PI * 2);
            c.fill();
          }
        },
      });

      draws.sort((a, b) => a.d - b.d).forEach((dr) => dr.f());

      // Speed lines while the fish make the team fast.
      if (s.time < s.fastUntil && phaseRef.current === 'run') {
        c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        c.lineWidth = 3;
        for (let n = 0; n < 6; n++) {
          const y = L.far + ((n * 53 + s.time * 40) % (L.near - L.far));
          const x = W - ((s.time * 1400 + n * 180) % (W + 200));
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 70, y);
          c.stroke();
        }
      }
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The texts and the look stay the same while the screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toY = (e: ReactPointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return e.clientY - r.top;
  };
  /** A press in the sky above the trail: a short tap there jumps; holding or dragging it steers after all. */
  const skyTap = useRef<{ id: number; at: number; y: number } | null>(null);
  const inSky = (e: ReactPointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    // The trail's far edge is at 0.62 of the height (see `layout`); its snow band starts a little above that.
    return toY(e) < r.height * 0.62 - 30;
  };
  const pDown = (e: ReactPointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    if (inSky(e)) {
      skyTap.current = { id: e.pointerId, at: performance.now(), y: toY(e) };
      // A finger in the sky waits to see whether it taps; a mouse keeps steering where it points.
      if (e.pointerType === 'mouse') pointer.current = toY(e);
      return;
    }
    skyTap.current = null;
    pointer.current = toY(e);
  };
  const pMove = (e: ReactPointerEvent) => {
    const tap = skyTap.current;
    if (tap && tap.id === e.pointerId && Math.abs(toY(e) - tap.y) > 14) {
      // A drag, not a tap: steer.
      skyTap.current = null;
      pointer.current = toY(e);
    }
    if (pointer.current !== null || e.pointerType === 'mouse') pointer.current = toY(e);
  };
  const pUp = (e: ReactPointerEvent) => {
    const tap = skyTap.current;
    skyTap.current = null;
    if (tap && tap.id === e.pointerId && e.type === 'pointerup' && performance.now() - tap.at < 350) jump();
    // A mouse keeps steering where it points; a finger lets go and the team keeps its line.
    if (e.pointerType !== 'mouse') pointer.current = null;
  };

  const melty = health < 55;
  const close = () => onDone({ finished: finished.current !== null, time: finished.current ?? 0 });
  const stars = last ? (last.bumps <= 1 ? 3 : last.bumps <= 4 ? 2 : 1) : 0;

  return (
    <div className="sledrun">
      <canvas
        ref={canvas}
        className="sledrun__field"
        onPointerDown={pDown}
        onPointerMove={pMove}
        onPointerUp={pUp}
        onPointerCancel={pUp}
        onPointerLeave={(e) => e.pointerType === 'mouse' && (pointer.current = null)}
      />

      {phase === 'run' && (
        <>
          <div className="sledrun__top">
            <div className="sledrun__bar">
              <div className="sledrun__line" />
              <Art id="hondenslee" className="sledrun__me" style={{ left: `${hud.q * 100}%` }} />
              <Art id="station" className="sledrun__camp" />
            </div>
            <span className="sledrun__count">
              <Art id="vis" />
              {hud.fish}
            </span>
          </div>
          <div className="sledrun__pops">
            {pops.map((p) => (
              <span key={p.id} className={p.bad ? 'sledrun__pop is-bad' : 'sledrun__pop'}>
                {p.art && <Art id={p.art} />}
                {p.text}
              </span>
            ))}
          </div>
          {count !== null && (
            <div className="sledrun__go" key={String(count)}>
              {count === 'go' ? tx.go : count}
            </div>
          )}
          <button
            className="sledrun__jump"
            onPointerDown={(e) => {
              e.stopPropagation();
              jump();
            }}
            aria-label={tx.jump}
          >
            <Art id="sledehond-tuig" />
            <span>{tx.jump}</span>
          </button>
        </>
      )}

      <button className="icon-btn sledrun__close" onClick={close} aria-label={tx.back}>
        ✕
      </button>

      {phase === 'intro' && (
        <div className="sledrun__panel">
          <h2>{tx.title}</h2>
          {story && (
            <div className="sledrun__story">
              <Art id="sledehond-tuig-zit" className="sledrun__dog" />
              <p>{tx.story}</p>
            </div>
          )}
          <div className="sledrun__groups">
            {(
              [
                ['jump', ['rock', 'melt', 'fox']],
                ['steer', ['tree', 'deer']],
                ['grab', ['fish']],
              ] as [keyof typeof tx.groups, Kind[]][]
            ).map(([g, kinds]) => (
              <div key={g} className={`sledrun__group is-${g}`}>
                <h3>{tx.groups[g]}</h3>
                <ul className="sledrun__things">
                  {kinds.map((kd) => (
                    <li key={kd}>
                      <Art id={KINDS[kd].art} />
                      <span>{tx.things[kd]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {melty && <p className="sledrun__melt">{tx.melt}</p>}
          <button className="btn btn--big btn--green btn--pulse" onClick={start}>
            {tx.start}
          </button>
        </div>
      )}

      {phase === 'result' && last && (
        <div className="sledrun__panel">
          <h2>{tx.result.title}</h2>
          <div className="sledrun__stars" aria-label={`${stars}/3`}>
            {[0, 1, 2].map((n) => (
              <span key={n} className={n < stars ? 'is-on' : ''}>
                ★
              </span>
            ))}
          </div>
          <p className="sledrun__time">
            {fmt(tx.result.time, { t: last.time.toFixed(1) })}
            <br />
            <small>{last.record ? tx.result.newBest : bestNow.current !== null && bestNow.current < last.time ? fmt(tx.result.best, { t: bestNow.current.toFixed(1) }) : ''}</small>
          </p>
          <p className="sledrun__tally">
            <span>
              <Art id="vis" /> {fmt(tx.result.fish, { n: last.fish })}
            </span>
            <span>{last.bumps === 0 ? tx.result.noBumps : fmt(tx.result.bumps, { n: last.bumps })}</span>
          </p>
          <p className="sledrun__olaf">{tx.result.olaf[(runs.current - 1) % tx.result.olaf.length]}</p>
          <div className="btn-row">
            <button className="btn btn--big" onClick={start}>
              {tx.result.again}
            </button>
            <button className="btn btn--big btn--green btn--pulse" onClick={close}>
              {tx.result.done}
            </button>
          </div>
        </div>
      )}

      {debug && phase === 'run' && (
        <div className="sledrun__debug">
          <button className="btn btn--ghost" onClick={() => (st.current.dist = LEN - 600)}>
            Debug: finish
          </button>
        </div>
      )}
    </div>
  );
}

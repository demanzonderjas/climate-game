import { useEffect, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play, type SoundName } from '../../lib/sound';
import { STRETCHES, type JellyResult, type JellySpec, type JellyText } from './jelly';
import './reef.css';
import './jelly.css';

// "Jellyfish or bag?": the open game of the Koraalzee, and job 10 (docs/koraalzee-plan.md).
//
// You are a sea turtle in the open sea, seen from the side, swimming to the right; the sea comes towards you.
// Hold your finger where you want to swim (or use the arrow keys). Jellyfish drift past: swim into one with your
// mouth and you eat it. Plastic bags drift past too, and from the side they look almost the same: a bag does
// not pulse the way a jellyfish does, it only flutters along. Bottle caps join in on the second stretch, lost
// nets on the third, and every stretch gets faster as you go. A wrong bite costs a breath; with no breath left
// the turtle goes up to the surface to rest, and you try again.
//
// How much plastic drifts follows the island (`closed`: how many of the plastic's sources on land are shut).

type Props = { spec: JellySpec; text: JellyText; onSwum: (r: JellyResult) => { points: number }; onClose: () => void; debug?: boolean };

/** The game in its own units: the sea is HIGH tall; the surface and the deepest you can swim. */
const HIGH = 1000;
const TOP = 150;
const BOTTOM = 880;
/** How big the turtle is drawn, and how fast it swims (units per second). */
const TURTLE = 150;
const SWIM = 470;
const BREATHS = 3;

type Kind = 'jelly' | 'bag' | 'cap' | 'net';
/** Something drifting in the sea. `gone`: eaten or spat out (seconds since), 0 while it drifts. */
type Drift = { kind: Kind; art: string; x: number; y: number; h: number; phase: number; spin: number; gone: number; bitten: boolean };

/** Each stretch: how long it lasts (s), how fast the sea comes (units/s), how often something comes (s), how much is plastic, and of that how much caps and nets. */
const STRETCH = [
  { len: 40, pace: 200, gap: 1.0, plastic: 0.42, caps: 0, nets: 0 },
  { len: 50, pace: 250, gap: 0.92, plastic: 0.46, caps: 0.3, nets: 0 },
  { len: 60, pace: 300, gap: 0.84, plastic: 0.5, caps: 0.25, nets: 0.25 },
];
const HEIGHT: Record<Kind, number> = { jelly: 135, bag: 135, cap: 44, net: 220 };
const CAPS = ['kwal-dop', 'kwal-dop-blauw', 'kwal-dop-groen', 'kwal-dop-geel'];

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
const ALL = ['open-zee', 'schildpad-zij', 'schildpad-hap', 'kwal', 'kwal-oranje', 'kwal-zak', 'zak', 'net', ...CAPS];

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

type Phase = 'menu' | 'swim' | 'rest' | 'done';
type Result = { score: number; left: number; before: number | null; points: number };

export function JellySwim({ spec, text, onSwum, onClose, debug }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** How fast for this child: slower for the youngest. */
  const age = [0.78, 0.88, 1, 1.08, 1.15][spec.grade] ?? 1;
  /** Everything that moves, kept out of React: the game loop changes it every frame. */
  const st = useRef({
    phase: 'menu' as Phase,
    stretch: spec.stretch,
    x: 260,
    y: 480,
    vx: 0,
    vy: 0,
    tilt: 0,
    k: 1,
    viewW: 1600,
    aim: null as { x: number; y: number } | null,
    keys: { l: false, r: false, u: false, d: false },
    things: [] as Drift[],
    /** Time into the stretch, and when the next thing comes. */
    time: 0,
    clock: 0,
    nextAt: 0,
    breaths: BREATHS,
    score: 0,
    left: 0,
    /** Until when the turtle coughs (a wrong bite; nothing else hurts then), has its mouth open, is caught in a net. */
    hurt: 0,
    bite: 0,
    caught: 0,
    /** How far the sea has come: the backdrop and the plankton scroll by it. */
    scroll: 0,
    specks: Array.from({ length: 70 }, () => ({ x: Math.random() * 2400, y: TOP + Math.random() * (BOTTOM - TOP), r: 1.5 + Math.random() * 3 })),
    bubbles: [] as { x: number; y: number; r: number; t: number }[],
    nextBubble: 0,
    pluses: [] as { x: number; y: number; t: number; good: boolean }[],
    /** Going up to rest: seconds since it began, or -1. */
    rising: -1,
    tipAt: 0,
    tip: 0,
    /** In the menu, now and then something drifts by. */
    menuAt: 0,
    sayUntil: 0,
  });
  const [phase, setPhase] = useState<Phase>('menu');
  const [stretch, setStretch] = useState(spec.stretch);
  const [hud, setHud] = useState({ breaths: BREATHS, score: 0, q: 0 });
  const [say, setSay] = useState<{ text: string; bad: boolean } | null>(null);
  const [best, setBest] = useState(spec.best);
  const [swum, setSwum] = useState(spec.swum);
  const [result, setResult] = useState<Result | null>(null);
  // onSwum and the stretch's best, as the loop needs them now.
  const live = useRef({ onSwum, best });
  live.current = { onSwum, best };

  useEffect(() => {
    for (const id of ALL) pic(id);
    // For the makers, in the browser console: the game's state.
    if (import.meta.env.DEV) (window as unknown as { __jelly?: unknown }).__jelly = st.current;
  }, []);

  const tell = (t: string, bad = false, for_ = 3.2) => {
    st.current.sayUntil = st.current.clock + for_;
    setSay({ text: t, bad });
  };

  const start = (k: number) => {
    const s = st.current;
    Object.assign(s, {
      phase: 'swim', stretch: k, time: 0, nextAt: 0.8, breaths: BREATHS, score: 0, left: 0, hurt: 0, bite: 0, caught: 0, rising: -1,
      x: Math.min(300, s.viewW * 0.2), y: 480, vx: 0, vy: 0, aim: null, things: [], pluses: [], tipAt: s.clock + 9,
    });
    setStretch(k);
    setResult(null);
    setPhase('swim');
    setHud({ breaths: BREATHS, score: 0, q: 0 });
    tell(`${text.news[k] ?? ''} ${text.steer}`, false, 5);
    play('splash');
    play('whoosh', { at: 0.15, vol: 0.6 });
  };

  /** The stretch swum to its end. */
  const finish = () => {
    const s = st.current;
    if (s.phase !== 'swim') return;
    s.phase = 'done';
    const k = s.stretch;
    const before = live.current.best[k] ?? null;
    const { points } = live.current.onSwum({ stretch: k, full: true, score: s.score });
    if (before === null || s.score > before) setBest((b) => b.map((v, i) => (i === k ? s.score : v)));
    setSwum((w) => w.map((v, i) => i === k || v));
    setResult({ score: s.score, left: s.left, before, points });
    setPhase('done');
    setSay(null);
    play('win');
    play('cheer', { at: 0.4, vol: 0.7 });
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;

  /** Out of breath: up to the surface to rest. */
  const outOfBreath = () => {
    const s = st.current;
    s.phase = 'rest';
    s.rising = 0;
    s.aim = null;
    play('bubble');
    play('splash', { at: 0.9, vol: 0.7 });
  };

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

    /** Something new comes in from the right. */
    const spawn = (s: typeof st.current, k: number) => {
      const cfg = STRETCH[k];
      // The cleaner the island keeps the sea, the less plastic drifts here.
      const plastic = cfg.plastic * (1 - 0.2 * Math.max(0, Math.min(3, spec.closed)));
      let kind: Kind = 'jelly';
      if (Math.random() < plastic) {
        const r = Math.random();
        kind = r < cfg.nets ? 'net' : r < cfg.nets + cfg.caps ? 'cap' : 'bag';
      }
      // The youngest also meet bags that are easy to tell; older children nearly only the ones that look like a jellyfish.
      const easy = spec.grade <= 1 ? 0.4 : 0.12;
      const art = kind === 'jelly' ? (Math.random() < 0.7 ? 'kwal' : 'kwal-oranje') : kind === 'bag' ? (Math.random() < easy ? 'zak' : 'kwal-zak') : kind === 'cap' ? pick(CAPS) : 'net';
      const h = HEIGHT[kind] * (kind === 'net' ? 1 : 0.85 + Math.random() * 0.3);
      const y = kind === 'cap' ? TOP + 30 + Math.random() * 220 : TOP + h * 0.5 + 20 + Math.random() * (BOTTOM - TOP - h - 40);
      s.things.push({ kind, art, x: s.viewW + h, y, h, phase: Math.random() * 6, spin: (Math.random() - 0.5) * 2, gone: 0, bitten: false });
    };

    /** Where the turtle's mouth is. */
    const mouth = (s: typeof st.current) => ({ x: s.x + TURTLE * 0.42 * Math.cos(s.tilt), y: s.y - TURTLE * 0.12 + TURTLE * 0.42 * Math.sin(s.tilt) });
    /** Where a jellyfish or a bag can be bitten: its dome, at the top. */
    const biteAt = (d: Drift) => (d.kind === 'jelly' || d.kind === 'bag' ? { x: d.x, y: d.y - d.h * 0.2 } : { x: d.x, y: d.y });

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
      s.viewW = viewW;
      s.clock += dt;
      const cfg = STRETCH[s.stretch];
      const swimming = s.phase === 'swim';
      const q = swimming ? Math.min(1, s.time / cfg.len) : 0;
      // The sea comes faster as the stretch goes on; in the menu and while resting it drifts slowly.
      const pace = swimming ? cfg.pace * age * (1 + 0.6 * q) : 60;
      s.scroll += pace * dt;

      // ---- the turtle ----
      let ax = 0;
      let ay = 0;
      if (s.rising >= 0) {
        // Up to the surface, to breathe and rest.
        s.rising += dt;
        ay = -1;
      } else if (s.phase === 'swim' || s.phase === 'menu') {
        const kk = s.keys;
        if (kk.l || kk.r || kk.u || kk.d) {
          ax = (kk.r ? 1 : 0) - (kk.l ? 1 : 0);
          ay = (kk.d ? 1 : 0) - (kk.u ? 1 : 0);
          const n = Math.hypot(ax, ay) || 1;
          ax /= n;
          ay /= n;
        } else if (s.aim) {
          const dx = s.aim.x - s.x;
          const dy = s.aim.y - s.y;
          const d = Math.hypot(dx, dy);
          // Slowing down near the finger, so the turtle does not shoot past it.
          if (d > 8) {
            const f = Math.min(1, d / 90);
            ax = (dx / d) * f;
            ay = (dy / d) * f;
          }
        }
      }
      const slow = s.clock < s.caught ? 0.35 : 1;
      const ease = 1 - Math.exp(-dt * 7);
      s.vx += (ax * SWIM * slow - s.vx) * ease;
      s.vy += (ay * SWIM * slow * (s.rising >= 0 ? 0.5 : 1) - s.vy) * ease;
      s.x = Math.max(TURTLE * 0.6, Math.min(viewW * 0.82, s.x + s.vx * dt));
      s.y = Math.max(s.rising >= 0 || s.phase === 'rest' ? TOP - 40 : TOP + 40, Math.min(BOTTOM - 40, s.y + s.vy * dt));
      const goal = Math.max(-0.5, Math.min(0.5, Math.atan2(s.vy, Math.max(120, Math.abs(s.vx) + pace * 0.6))));
      s.tilt += (goal - s.tilt) * (1 - Math.exp(-dt * 6));

      // ---- the stretch ----
      if (swimming) {
        s.time += dt;
        if (s.time > s.nextAt && s.time < cfg.len - 2) {
          spawn(s, s.stretch);
          s.nextAt = s.time + (cfg.gap / (1 + 0.5 * q)) / Math.sqrt(age) * (0.75 + Math.random() * 0.5);
        }
        if (s.time >= cfg.len) {
          finishRef.current();
        } else if (s.clock > s.tipAt && s.clock > s.sayUntil) {
          // Now and then a tip: how to tell a jellyfish from a bag.
          s.tipAt = s.clock + 14;
          setSay({ text: text.tips[s.tip++ % text.tips.length] ?? '', bad: false });
          s.sayUntil = s.clock + 4.5;
        }
      }
      if (s.phase === 'menu' && s.clock > s.menuAt) {
        spawn(s, 0);
        s.menuAt = s.clock + 1.6 + Math.random() * 1.6;
      }
      if (s.rising > 2.2 && s.phase === 'rest') {
        s.rising = -2;
        setPhase('rest');
      }
      if (s.clock > s.sayUntil && s.sayUntil > 0 && s.phase === 'swim') {
        s.sayUntil = 0;
        setSay(null);
      }

      // ---- what drifts ----
      const m = mouth(s);
      for (const d of s.things) {
        d.phase += dt;
        if (d.gone) {
          d.gone += dt;
          if (!d.bitten) continue;
          // Spat out: it tumbles away behind you.
          d.x -= dt * 480;
          d.y += dt * 90;
          continue;
        }
        // Everything comes towards you with the sea; a jellyfish swims a little against it, a bag waves along.
        const own = d.kind === 'jelly' ? -18 : d.kind === 'bag' ? 12 + Math.sin(d.phase * 0.9 + d.spin) * 18 : d.kind === 'net' ? -12 : 0;
        d.x -= (pace + own) * dt;
        if (d.kind === 'jelly') {
          // A jellyfish swims by squeezing its dome: a push up on every squeeze, then it sinks a little.
          const push = Math.max(0, Math.sin(d.phase * 2.6));
          d.y += (-push * 70 + 22) * dt;
        } else if (d.kind === 'bag') {
          // A bag only flutters along with the water.
          d.y += Math.sin(d.phase * 0.9 + d.spin) * 30 * dt + 8 * dt;
        } else if (d.kind === 'cap') {
          d.y += Math.sin(d.phase * 1.5) * 12 * dt;
        } else {
          d.y += Math.sin(d.phase * 0.5) * 10 * dt;
        }
        d.y = Math.max(TOP + 20, Math.min(BOTTOM, d.y));
        if (d.x < -d.h) {
          d.gone = 9;
          if (d.kind !== 'jelly' && swimming) s.left += 1;
          continue;
        }
        if (!swimming) continue;
        if (d.kind === 'net') {
          // A net catches the whole turtle, not only its mouth.
          if (s.clock > s.hurt && Math.hypot(d.x - s.x, d.y - s.y) < d.h * 0.36 + TURTLE * 0.25) {
            d.gone = 0.01;
            d.bitten = true;
            s.caught = s.clock + 1.2;
            hurt(s, 'net', d);
          }
          continue;
        }
        const b = biteAt(d);
        const reach = d.h * (d.kind === 'cap' ? 0.6 : 0.3) + 26;
        if (Math.hypot(b.x - m.x, b.y - m.y) > reach) continue;
        if (d.kind === 'jelly') {
          d.gone = 0.01;
          s.score += 1;
          s.bite = s.clock + 0.3;
          s.pluses.push({ x: b.x, y: b.y - 30, t: s.clock, good: true });
          play('munch');
          play('pop', { at: 0.08, vol: 0.4 });
          if (s.score % 5 === 0) {
            play('chime', { at: 0.15 });
            tell(text.yum[(s.score / 5 - 1) % text.yum.length] ?? '', false, 2.4);
          }
        } else if (s.clock > s.hurt) {
          d.gone = 0.01;
          d.bitten = true;
          s.bite = s.clock + 0.25;
          hurt(s, d.kind, d);
        }
      }
      s.things = s.things.filter((d) => d.gone < 1.4);

      // ---- bubbles and plankton ----
      if (s.clock > s.nextBubble) {
        s.bubbles.push({ x: m.x + 10, y: m.y - 10, r: 4 + Math.random() * 6, t: s.clock });
        s.nextBubble = s.clock + 0.6 + Math.random() * 0.9;
        if (Math.random() < 0.25) play('bubble', { vol: 0.18 });
      }
      for (const b of s.bubbles) {
        b.y -= dt * (90 + b.r * 6);
        b.x -= dt * pace * 0.5;
      }
      s.bubbles = s.bubbles.filter((b) => b.y > TOP - 20 && s.clock - b.t < 4);
      for (const p of s.specks) {
        p.x -= dt * pace * 0.6;
        if (p.x < 0) p.x += Math.max(2400, viewW + 100);
      }
      s.pluses = s.pluses.filter((p) => s.clock - p.t < 1);

      // ---- drawing ----
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // The backdrop, slower than what drifts (far away), every other copy mirrored so the seams meet.
      const bg = pic('open-zee');
      if (bg) {
        const bw = (H * bg.naturalWidth) / bg.naturalHeight;
        const off = s.scroll * k * 0.3;
        const first = Math.floor(off / bw);
        for (let i = first; (i - first) * bw - (off % bw) < W + bw; i++) {
          const x = i * bw - off;
          ctx.save();
          if (i % 2) {
            ctx.translate(x + bw, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(bg, 0, 0, bw + 1, H);
          } else ctx.drawImage(bg, x, 0, bw + 1, H);
          ctx.restore();
        }
      }
      ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (const p of s.specks) {
        if (p.x > viewW + 10) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const sprite = (id: string, x: number, y: number, hh: number, o: { rot?: number; sx?: number; sy?: number; alpha?: number } = {}) => {
        const im = pic(id);
        if (!im) return;
        const w = (hh * im.naturalWidth) / im.naturalHeight;
        ctx.save();
        ctx.translate(x, y);
        if (o.rot) ctx.rotate(o.rot);
        ctx.scale(o.sx ?? 1, o.sy ?? 1);
        if (o.alpha !== undefined) ctx.globalAlpha = Math.max(0, o.alpha);
        ctx.drawImage(im, -w / 2, -hh / 2, w, hh);
        ctx.restore();
      };
      for (const d of s.things) {
        if (d.gone >= 9) continue;
        let o: { rot?: number; sx?: number; sy?: number; alpha?: number } = {};
        if (d.kind === 'jelly') {
          const sq = Math.max(0, Math.sin(d.phase * 2.6));
          o = { sx: 1 - sq * 0.12, sy: 1 + sq * 0.07, rot: Math.sin(d.phase * 0.7) * 0.05 };
        } else if (d.kind === 'bag') o = { rot: Math.sin(d.phase * 0.9 + d.spin) * 0.22, sx: 1 + Math.sin(d.phase * 1.7) * 0.04 };
        else if (d.kind === 'cap') o = { rot: d.phase * d.spin };
        else o = { rot: Math.sin(d.phase * 0.6) * 0.08 };
        if (d.gone) {
          // Eaten: it goes into the mouth; spat out: it tumbles away and fades.
          const f = Math.min(1, d.gone / 0.9);
          if (d.bitten) o = { ...o, rot: (o.rot ?? 0) + d.gone * 5, alpha: 1 - f };
          else {
            const g = Math.min(1, d.gone / 0.25);
            o = { ...o, sx: (o.sx ?? 1) * (1 - g), sy: (o.sy ?? 1) * (1 - g), alpha: 1 - g };
            if (g >= 1) continue;
          }
        }
        sprite(d.art, d.x, d.y, d.h, o);
      }
      // The turtle: a little up and down with each stroke, its mouth open when it bites, blinking after a wrong bite.
      const hurtNow = s.clock < s.hurt;
      const blink = hurtNow && Math.floor(s.clock * 10) % 2 === 0;
      const stroke = Math.sin(s.clock * 5);
      sprite(s.clock < s.bite ? 'schildpad-hap' : 'schildpad-zij', s.x, s.y + stroke * 4, TURTLE, {
        rot: s.tilt + (hurtNow ? Math.sin(s.clock * 30) * 0.08 : 0) + (s.clock < s.caught ? Math.sin(s.clock * 18) * 0.12 : 0),
        sy: 1 + stroke * 0.02,
        alpha: blink ? 0.45 : 1,
      });
      // In a net: a bit of the net on the turtle while it struggles free.
      if (s.clock < s.caught) sprite('net', s.x, s.y + 10, TURTLE * 0.9, { alpha: (s.caught - s.clock) / 1.2, rot: Math.sin(s.clock * 12) * 0.1 });
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (const b of s.bubbles) {
        ctx.beginPath();
        ctx.arc(b.x + Math.sin(b.y / 25) * 5, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // +1 over a jellyfish eaten, a cross over plastic bitten.
      for (const p of s.pluses) {
        const f = (s.clock - p.t) / 1;
        ctx.globalAlpha = 1 - f;
        ctx.font = '700 46px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#1f3350';
        ctx.fillStyle = p.good ? '#ffe066' : '#ff8a6b';
        const label = p.good ? '+1' : '-1';
        ctx.strokeText(label, p.x, p.y - f * 60);
        ctx.fillText(label, p.x, p.y - f * 60);
        ctx.globalAlpha = 1;
      }

      if (now > hudAt) {
        hudAt = now + 120;
        setHud((h) => (h.breaths === s.breaths && h.score === s.score && Math.abs(h.q - q) < 0.005 ? h : { breaths: s.breaths, score: s.score, q }));
      }
    };

    /** A wrong bite: a breath gone. */
    const hurt = (s: typeof st.current, kind: Kind, d: Drift) => {
      s.breaths -= 1;
      s.hurt = s.clock + 1.3;
      s.pluses.push({ x: d.x, y: d.y - d.h * 0.4, t: s.clock, good: false });
      const sound: Record<Kind, SoundName> = { jelly: 'munch', bag: 'squish', cap: 'crunch', net: 'rustle' };
      play(sound[kind]);
      play('bad', { at: 0.1 });
      play('bubble', { at: 0.3, vol: 0.8 });
      tell(kind === 'net' ? text.net : kind === 'cap' ? text.cap : text.bag, true, 3.4);
      if (s.breaths <= 0) outOfBreath();
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // The loop reads everything it needs through refs.
  }, []);

  // The finger: hold it where you want the turtle to swim.
  const held = useRef(false);
  const toWorld = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    const k = st.current.k;
    return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k };
  };
  const onDown = (e: React.PointerEvent) => {
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // A pointer the browser no longer knows: nothing to hold on to.
    }
    held.current = true;
    st.current.aim = toWorld(e);
  };
  const onMove = (e: React.PointerEvent) => {
    if (held.current) st.current.aim = toWorld(e);
  };
  const onUp = () => {
    held.current = false;
    st.current.aim = null;
  };

  const quit = () => {
    play('tap');
    onClose();
  };

  const k = stretch;
  const plasticLeft = Math.max(0, 3 - Math.max(0, Math.min(3, spec.closed)));

  return (
    <div className="dive jelly">
      <canvas ref={canvas} className="dive__sea" data-swim-cursor onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />

      <div className="dive__top">
        {phase === 'swim' || phase === 'rest' ? (
          <div className="jelly__hud">
            <div className="jelly__breaths" aria-label={text.breaths}>
              {Array.from({ length: BREATHS }, (_, i) => (
                <i key={i} className={i < hud.breaths ? 'is-full' : ''} />
              ))}
            </div>
            <div className="jelly__score" aria-label={text.eaten}>
              <Art id="kwal" />
              <b>{hud.score}</b>
            </div>
            <div className="jelly__way">
              <i style={{ width: `${Math.round(hud.q * 100)}%` }} />
              <Art id="schildpad-zij" style={{ left: `${Math.round(hud.q * 100)}%` }} />
            </div>
          </div>
        ) : (
          <span />
        )}
        <button className="icon-btn" onClick={quit} aria-label={text.back}>
          ✕
        </button>
      </div>

      {say && phase === 'swim' && (
        <p className={say.bad ? 'cp__say dive__say is-bad' : 'cp__say dive__say'} key={say.text}>
          {say.text}
        </p>
      )}

      {phase === 'menu' && (
        <div className="jelly__panel">
          <h2>{text.title}</h2>
          <p>{text.how}</p>
          <div className="jelly__look">
            <figure>
              <Art id="kwal" />
            </figure>
            <figure className="is-bad">
              <Art id="kwal-zak" />
            </figure>
          </div>
          <div className="jelly__plastic">
            <span>{text.plastic[Math.max(0, Math.min(3, spec.closed))]}</span>
            <span className="jelly__bags">
              {Array.from({ length: 3 }, (_, i) => (
                <Art key={i} id="kwal-zak" className={i < plasticLeft ? '' : 'is-gone'} />
              ))}
            </span>
          </div>
          {spec.closed < 3 && <p className="jelly__small">{text.cleaner}</p>}
          <div className="jelly__stretches">
            {Array.from({ length: STRETCHES }, (_, i) => (
              <button key={i} className={`jelly__stretch${i === spec.stretch ? ' is-next' : ''}${swum[i] ? ' is-swum' : ''}`} onClick={() => start(i)}>
                <b>{text.stretches[i]}</b>
                <span>{text.news[i]}</span>
                {best[i] !== null && <em>{fmt(text.best, { n: best[i] ?? 0 })}</em>}
              </button>
            ))}
          </div>
          <p className="jelly__small">{text.fact}</p>
        </div>
      )}

      {phase === 'rest' && (
        <div className="jelly__panel jelly__panel--low">
          <h2>{text.rest}</h2>
          <p>{text.restWhy}</p>
          <p className="jelly__big">{fmt(text.score, { n: st.current.score })}</p>
          <div className="jelly__buttons">
            <button className="btn btn--big btn--green" onClick={() => start(k)}>
              {text.again}
            </button>
            <button className="btn btn--ghost" onClick={() => { play('tap'); setPhase('menu'); st.current.phase = 'menu'; st.current.rising = -1; }}>
              {text.back}
            </button>
          </div>
        </div>
      )}

      {phase === 'done' && result && (
        <div className="jelly__panel">
          <h2>{text.swum}</h2>
          <p className="jelly__big">{fmt(text.score, { n: result.score })}</p>
          <p>{fmt(text.left, { n: result.left })}</p>
          {result.before !== null && result.score > result.before ? <p className="jelly__good">{text.newBest}</p> : result.before !== null ? <p>{fmt(text.best, { n: result.before })}</p> : null}
          {result.points === 2 && <p className="jelly__good">{text.firstPoints}</p>}
          {result.points === 1 && <p className="jelly__good">{text.betterPoint}</p>}
          <div className="jelly__buttons">
            {k + 1 < STRETCHES && (
              <button className="btn btn--big btn--green" onClick={() => start(k + 1)}>
                {fmt(text.next, { name: text.stretches[k + 1] ?? '' })}
              </button>
            )}
            <button className={k + 1 < STRETCHES ? 'btn btn--ghost' : 'btn btn--big btn--green'} onClick={() => start(k)}>
              {text.again}
            </button>
            <button className="btn btn--ghost" onClick={quit}>
              {text.back}
            </button>
          </div>
        </div>
      )}

      {debug && phase === 'swim' && (
        <div className="dive__debug">
          <button
            className="btn btn--ghost"
            onClick={() => {
              const s = st.current;
              s.score += 12;
              s.time = STRETCH[s.stretch].len;
            }}
          >
            Debug: end
          </button>
        </div>
      )}
    </div>
  );
}

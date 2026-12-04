import { useEffect, useMemo, useRef, useState } from 'react';
import { artUrl } from '../components/Art';
import { fmt, useT } from '../i18n';
import { isles as NL } from '../i18n/nl-isles';
import { play } from '../lib/sound';
import type { JamSpec } from './waterland';
import './driftjam.css';

// Fishing a jam of branches out of a Waterland waterway, from the punt (opened by tapping a drifting branch).
// The storm piled a few long branches across the water, one over the other, and the water stands up behind
// them: upstream it spills over onto the meadow. You pull them out with the boat hook and drag them into the
// punt, but only a branch with nothing lying on top of it comes loose (like pick-up sticks): tapping one that
// is pinned shakes it and lights up what lies on it. Every branch that comes out lets the water through a
// little better, and the flood on the meadow shrinks. A tap on a loose branch fishes it out by itself.

type Props = { spec: JamSpec; onDone: (ok: boolean) => void; debug?: boolean };

/** The stage is 100 wide and this tall (16:9, the background picture). */
const H = 56.25;
/** The water in the picture, from top to bottom (stage units). */
const WATER_TOP = 14.6;
const WATER_BOT = 41;
const MID = (WATER_TOP + WATER_BOT) / 2;
/** A branch: how long, and how close two may come before one lies on the other. */
const LEN = 30;
const TOUCH = 2.4;
/** The punt along the bottom of the water, downstream: its middle and its half length and width. */
const PUNT = { x: 82, y: 33.5, half: 12, side: 4.4 };
/** How long the hook takes to lift a branch out, and to swing it into the punt (ms). */
const LIFT_MS = 420;
const SWING_MS = 560;

type Stick = { id: number; art: string; x: number; y: number; rot: number; flip: boolean };
/** Where a branch is: in the jam, on the hook, swinging into the punt, in the punt, or floating back. */
type Where = 'jam' | 'lift' | 'held' | 'swing' | 'boat' | 'back';

/** A small seeded random, so a branch in the world always opens the same jam. */
function rng(seed: number) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function lay(seed: number, n: number): Stick[] {
  const r = rng(seed + 7);
  return Array.from({ length: n }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const deg = side * (34 + r() * 36);
    return { id: i, art: r() < 0.5 ? 'tak-recht' : 'tak-krom', x: 40 + (i / Math.max(1, n - 1)) * 16 + (r() - 0.5) * 6, y: MID + (r() - 0.5) * 5, rot: deg, flip: r() < 0.5 };
  });
}

/** The two ends of a branch's middle line. */
function ends(s: Stick): [number, number, number, number] {
  const a = (s.rot * Math.PI) / 180;
  const dx = Math.cos(a) * LEN * 0.44;
  const dy = Math.sin(a) * LEN * 0.44;
  return [s.x - dx, s.y - dy, s.x + dx, s.y + dy];
}

function segDist(a: [number, number, number, number], b: [number, number, number, number]) {
  const pd = (px: number, py: number, [x1, y1, x2, y2]: [number, number, number, number]) => {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(px - x1 - t * vx, py - y1 - t * vy);
  };
  const cross = (o: number[], p: number[], q: number[]) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const [a1, a2, b1, b2] = [[a[0], a[1]], [a[2], a[3]], [b[0], b[1]], [b[2], b[3]]];
  if (cross(a1, a2, b1) * cross(a1, a2, b2) < 0 && cross(b1, b2, a1) * cross(b1, b2, a2) < 0) return 0;
  return Math.min(pd(a[0], a[1], b), pd(a[2], a[3], b), pd(b[0], b[1], a), pd(b[2], b[3], a));
}

/** Where the n-th branch lies in the punt. */
const slot = (k: number) => ({ x: PUNT.x - 3 + (k % 3) * 3, y: PUNT.y - 1.4 + (k % 2) * 2.4, rot: -6 + (k % 3) * 5 });

export function DriftJam({ spec, onDone, debug }: Props) {
  const t = useT();
  const s = (t.isles.water.water ?? NL.water.water!).jam;
  const sticks = useMemo(() => lay(spec.seed, spec.n), [spec.seed, spec.n]);
  /** Which branches lie on top of which: `over[i]` the ones on top of branch i (they came later). */
  const over = useMemo(() => sticks.map((a, i) => sticks.filter((b, j) => j > i && segDist(ends(a), ends(b)) < TOUCH).map((b) => b.id)), [sticks]);
  const [where, setWhere] = useState<Where[]>(() => sticks.map(() => 'jam'));
  const [boatAt, setBoatAt] = useState<number[]>(() => sticks.map(() => -1));
  const [say, setSay] = useState(s.ask);
  const [bad, setBad] = useState(false);
  const [shake, setShake] = useState(-1);
  const [glow, setGlow] = useState<number[]>([]);
  const [rings, setRings] = useState<{ k: number; x: number; y: number }[]>([]);
  /** The hook: where it is (stage units) and which branch hangs from it. */
  const [hook, setHook] = useState<{ x: number; y: number; on: number; swing?: boolean } | null>(null);
  /** With a mouse: where it is over the water (the hook hangs there, ready), and whether a loose branch is under it. */
  const [aim, setAim] = useState<{ x: number; y: number; loose: boolean } | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ i: number; x0: number; y0: number; moved: boolean; id: number } | null>(null);
  const timers = useRef<number[]>([]);
  const ringKey = useRef(0);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const out = where.filter((w) => w === 'boat' || w === 'swing').length;
  const left = sticks.length - out;
  const p = out / sticks.length;
  const free = (i: number) => over[i].every((j) => where[j] !== 'jam' && where[j] !== 'back');
  const done = left === 0 && where.every((w) => w === 'boat');

  const setOne = (i: number, w: Where) => setWhere((all) => all.map((x, k) => (k === i ? w : x)));
  const ring = (x: number, y: number) => {
    const k = ++ringKey.current;
    setRings((r) => [...r, { k, x, y }]);
    later(1100, () => setRings((r) => r.filter((q) => q.k !== k)));
  };
  const at = (e: { clientX: number; clientY: number }) => {
    const r = stage.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * H };
  };
  const inPunt = (x: number, y: number) => Math.abs(x - PUNT.x) < PUNT.half + 3 && Math.abs(y - PUNT.y) < PUNT.side + 5;

  /** A pinned branch: it shakes, and what lies on top of it lights up. */
  const pinned = (i: number) => {
    play('thud');
    setShake(i);
    setBad(true);
    setSay(s.stuck);
    setGlow(over[i].filter((j) => where[j] === 'jam'));
    later(450, () => setShake(-1));
    later(1400, () => setGlow([]));
  };

  /** The branch comes out of the water on the hook: a splash where it lay, then it drips. */
  const lift = (i: number) => {
    const st = sticks[i];
    play('splash');
    play('drip', { at: 0.25 });
    ring(st.x, st.y);
    setBad(false);
    setOne(i, 'lift');
  };

  /** Into the punt with it: the hook swings it over and lets go. */
  const stow = (i: number) => {
    const k = boatAt.filter((b) => b >= 0).length;
    setBoatAt((all) => all.map((b, j) => (j === i ? k : b)));
    setOne(i, 'swing');
    const b = slot(k);
    setHook({ x: b.x, y: b.y, on: i, swing: true });
    play('whoosh');
    later(SWING_MS, () => {
      play('thump');
      setHook(null);
      setOne(i, 'boat');
      const n = left - 1;
      setSay(n ? fmt(s.out, { n }) : s.clear);
      if (!n) {
        play('gurgle', { at: 0.2 });
        play('win', { at: 0.6 });
      }
    });
  };

  const down = (i: number) => (e: React.PointerEvent) => {
    if (where[i] !== 'jam' || hook || drag.current) return;
    e.preventDefault();
    if (!free(i)) return pinned(i);
    const pos = at(e);
    stage.current!.setPointerCapture(e.pointerId);
    drag.current = { i, x0: pos.x, y0: pos.y, moved: false, id: e.pointerId };
    setHook({ x: pos.x, y: pos.y, on: i });
    lift(i);
    later(LIFT_MS, () => setWhere((all) => all.map((x, k) => (k === i && x === 'lift' ? 'held' : x))));
  };
  const move = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') {
      const pos = at(e);
      const i = sticks.findIndex((_, k) => (e.target as Element).closest?.(`[data-stick="${k}"]`));
      setAim({ ...pos, loose: i >= 0 && where[i] === 'jam' && free(i) });
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const pos = at(e);
    if (Math.hypot(pos.x - d.x0, pos.y - d.y0) > 2) d.moved = true;
    setHook((h) => (h ? { ...h, x: pos.x, y: pos.y } : h));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const pos = at(e);
    const i = d.i;
    // Only tapped: the hook carries it into the punt by itself.
    if (!d.moved) {
      later(LIFT_MS + 200, () => stow(i));
      return;
    }
    if (inPunt(pos.x, pos.y)) return stow(i);
    // Let go over the water: it drops back in and floats back to the jam.
    setHook(null);
    setOne(i, 'back');
    play('splash');
    ring(pos.x, pos.y);
    setBad(true);
    setSay(s.toBoat);
    later(500, () => setWhere((all) => all.map((x, k) => (k === i && x === 'back' ? 'jam' : x))));
  };

  /** Where a branch is drawn now. */
  const place = (i: number) => {
    const st = sticks[i];
    const w = where[i];
    if (w === 'boat' || w === 'swing') {
      const b = slot(boatAt[i]);
      return { x: b.x, y: b.y, rot: b.rot, scale: 0.6 };
    }
    if ((w === 'held' || w === 'lift') && hook?.on === i) {
      // Hanging from the hook, turning slowly to lie flat.
      return { x: hook.x, y: hook.y + 1.5, rot: w === 'held' ? st.rot * 0.25 : st.rot * 0.7, scale: 1.1 };
    }
    return { x: st.x, y: st.y, rot: st.rot, scale: 1 };
  };

  // The water behind the jam spills over the banks: as far as there are branches left in it.
  const spill = (1 - p) * 8;
  const flood = `M0 ${WATER_TOP + 1} L0 ${WATER_TOP - spill} C10 ${WATER_TOP - spill * 1.25} 22 ${WATER_TOP - spill * 0.8} 30 ${WATER_TOP - spill * 0.9} C38 ${WATER_TOP - spill} 44 ${WATER_TOP - spill * 0.3} 50 ${WATER_TOP + 1} Z ` +
    `M0 ${WATER_BOT - 1} L0 ${WATER_BOT + spill * 0.9} C9 ${WATER_BOT + spill * 1.2} 20 ${WATER_BOT + spill * 0.7} 29 ${WATER_BOT + spill} C37 ${WATER_BOT + spill * 1.1} 43 ${WATER_BOT + spill * 0.4} 50 ${WATER_BOT - 1} Z`;

  return (
    <div className="sci dj">
      <header className="cp__head">
        <h2>{s.title}</h2>
        <button className="icon-btn" onClick={() => onDone(false)} aria-label={s.back}>
          ✕
        </button>
      </header>

      <p className={bad ? 'cp__say is-bad' : 'cp__say'} key={say}>
        {say}
      </p>

      <div
        ref={stage}
        className="dj__stage"
        style={{ backgroundImage: `url(${artUrl('vaart-boven')})`, ['--flow' as string]: `${(6 - p * 4.5).toFixed(2)}s` }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={() => setAim(null)}
        data-own-cursor
      >
        {/* The water standing up behind the branches, out over the meadow. */}
        <svg className="dj__flood" viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" style={{ opacity: spill > 0.2 ? 1 : 0 }}>
          <path d={flood} />
        </svg>
        {/* The current: slow behind the jam, faster as it clears; after it hardly any gets through. */}
        <div className="dj__streaks is-up">
          {[0, 1, 2, 3].map((k) => (
            <i key={k} style={{ top: `${((WATER_TOP + 4 + k * 6.5) / H) * 100}%`, animationDelay: `${-k * 1.3}s` }} />
          ))}
        </div>
        <div className="dj__streaks is-down" style={{ opacity: 0.25 + p * 0.75 }}>
          {[0, 1, 2, 3].map((k) => (
            <i key={k} style={{ top: `${((WATER_TOP + 3 + k * 6.5) / H) * 100}%`, animationDelay: `${-k * 0.9}s` }} />
          ))}
        </div>

        <img className="dj__punt" src={artUrl('punter-op')} alt="" draggable={false} style={{ left: `${PUNT.x}%`, top: `${(PUNT.y / H) * 100}%`, width: `${PUNT.half * 2}%` }} />

        {rings.map((r) => (
          <i key={r.k} className="dj__ring" style={{ left: `${r.x}%`, top: `${(r.y / H) * 100}%` }} />
        ))}

        {sticks.map((st, i) => {
          const q = place(i);
          const w = where[i];
          const up = w === 'lift' || w === 'held';
          return (
            <div
              key={st.id}
              data-stick={i}
              className={['dj__stick', `is-${w}`, shake === i && 'is-shake', glow.includes(i) && 'is-glow'].filter(Boolean).join(' ')}
              style={{
                left: `${q.x}%`,
                top: `${(q.y / H) * 100}%`,
                width: `${LEN}%`,
                zIndex: w === 'boat' || w === 'swing' ? 3 + boatAt[i] : up ? 40 : 10 + i,
                transform: `translate(-50%, -50%) rotate(${q.rot}deg) scale(${q.scale})`,
                transitionDuration: w === 'swing' ? `${SWING_MS}ms` : w === 'held' ? '0ms, 0ms, 300ms' : `${LIFT_MS}ms`,
              }}
            >
              <img
                src={artUrl(st.art)}
                alt=""
                draggable={false}
                style={{ transform: st.flip ? 'scaleY(-1)' : undefined }}
                onPointerDown={down(i)}
              />
              {up && (
                <span className="dj__drips">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
          );
        })}

        {/* The boat hook: on a branch it is pulling out, or (with a mouse) hanging ready where the mouse is. */}
        {(hook || aim) && (
          <img
            className={['dj__hook', hook?.swing && 'is-swing', !hook && 'is-aim', !hook && aim?.loose && 'is-loose'].filter(Boolean).join(' ')}
            src={artUrl('pikhaak')}
            alt=""
            draggable={false}
            style={{ left: `${(hook ?? aim)!.x}%`, top: `${((hook ?? aim)!.y / H) * 100}%` }}
          />
        )}
      </div>

      {done && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {s.done}
        </button>
      )}
      {debug && !done && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setWhere(sticks.map(() => 'boat'));
            setBoatAt(sticks.map((_, k) => k));
            setSay(s.clear);
          }}
        >
          Debug: all out
        </button>
      )}
    </div>
  );
}

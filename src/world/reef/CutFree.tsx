import { useMemo, useRef, useState } from 'react';
import { Art } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import type { CutSpec } from './nets';
import type { CutText } from './types';
import './reef.css';

// An animal caught in an old fishing net, up close: on the beach (job 2) and on the reef in the dive view.
//
// The net scissors lie beside it. Pick them up by the handles and drag them: the blades open. Let go and
// they snap shut: every strand between the blades is cut, and its two ends spring away. The puzzle: the
// scissors can only snip a few times before they go blunt, just enough if you snip where two strands
// cross, cutting both at once. Blunt scissors: try again with a fresh net.
//
// The strands are the thing you work on, so they are drawn here (as rope, over the animal's picture).
// The scissors are two copies of one half (netschaar-helft), one mirrored, turning round the screw.

type Props = { spec: CutSpec; text: CutText; onDone: (ok: boolean) => void };

/** A strand of the net in the frame's own units (0-100): from (a) to (b); `cut` at `t` (0-1) once snipped. */
type Strand = { ax: number; ay: number; bx: number; by: number; cut: boolean; t: number };
type Pt = { x: number; y: number };

/** The scissors' size in frame units, and points on the picture of one half (fractions of it). */
const W = 30;
const H = (W * 176) / 320;
const LOOP = { x: 0.17, y: 0.52 };
const PIVOT = { x: 0.506, y: 0.523 };
/** From the finger loop to where the blades cut, along the scissors. */
const REACH = (0.8 - LOOP.x) * W;
/** How the scissors lie: blades up and to the right. */
const LEAN = -35;
/** How far from the cutting point a strand still gets cut. */
const BITE = 3.4;
const REST: Pt = { x: 70, y: 93 };

function seeded(n: number) {
  let a = n * 9301 + 49297;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
}

/** Strands across the animal: half running one way, half the other, so they cross like a net. */
function makeStrands(n: number, seed: number): Strand[] {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const slope = i % 2 === 0 ? 1 : -1;
    const off = (Math.floor(i / 2) / Math.max(1, Math.ceil(n / 2) - 1) - 0.5) * 46 + (rnd() - 0.5) * 8;
    const mid = 50 + off;
    return { ax: 12, ay: mid - slope * 22 + (rnd() - 0.5) * 6, bx: 88, by: mid + slope * 22 + (rnd() - 0.5) * 6, cut: false, t: 0 };
  });
}

/** Where on strand `s` point `p` is nearest (0-1), and how far it is. */
function nearest(s: Strand, p: Pt): { t: number; d: number } {
  const dx = s.bx - s.ax;
  const dy = s.by - s.ay;
  const t = Math.max(0, Math.min(1, ((p.x - s.ax) * dx + (p.y - s.ay) * dy) / (dx * dx + dy * dy)));
  return { t, d: Math.hypot(s.ax + t * dx - p.x, s.ay + t * dy - p.y) };
}

/** Where two strands cross, if they do. */
function crossing(a: Strand, b: Strand): Pt | null {
  const d = (a.bx - a.ax) * (b.by - b.ay) - (a.by - a.ay) * (b.bx - b.ax);
  if (Math.abs(d) < 1e-9) return null;
  const u = ((b.ax - a.ax) * (b.by - b.ay) - (b.ay - a.ay) * (b.bx - b.ax)) / d;
  const v = ((b.ax - a.ax) * (a.by - a.ay) - (b.ay - a.ay) * (a.bx - a.ax)) / d;
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;
  return { x: a.ax + u * (a.bx - a.ax), y: a.ay + u * (a.by - a.ay) };
}

/** The fewest snips that cut every strand: each snip at a crossing (or anywhere on one strand). */
function fewestSnips(strands: Strand[]): number {
  const n = strands.length;
  const all = (1 << n) - 1;
  const bites = new Set<number>(strands.map((_, i) => 1 << i));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      const p = crossing(strands[i], strands[j]);
      if (!p) continue;
      let m = 0;
      strands.forEach((s, k) => {
        if (nearest(s, p).d < BITE) m |= 1 << k;
      });
      bites.add(m);
    }
  const best = new Array<number>(all + 1).fill(Infinity);
  best[0] = 0;
  for (let m = 0; m <= all; m++) {
    if (best[m] === Infinity) continue;
    for (const b of bites) best[m | b] = Math.min(best[m | b], best[m] + 1);
  }
  return best[all];
}

/** Where the blades cut when the finger loop is at `p`, tilted by `tilt` degrees. */
function bladePoint(p: Pt, tilt: number): Pt {
  const a = ((LEAN + tilt) * Math.PI) / 180;
  return { x: p.x + Math.cos(a) * REACH, y: p.y + Math.sin(a) * REACH };
}

export function CutFree({ spec, text, onDone }: Props) {
  const strands0 = useMemo(() => makeStrands(spec.strands, spec.seed), [spec.strands, spec.seed]);
  // Just enough snips if you find the crossings; the youngest get one spare.
  const budget = useMemo(() => fewestSnips(strands0) + (grade() <= 1 ? 1 : 0), [strands0]);
  const [strands, setStrands] = useState(strands0);
  const [used, setUsed] = useState(0);
  const [round, setRound] = useState(0);
  const [pos, setPos] = useState<Pt>(REST);
  const [tilt, setTilt] = useState(0);
  const [held, setHeld] = useState(false);
  const [nudge, setNudge] = useState(0);
  const [bits, setBits] = useState<{ id: number; at: Pt }[]>([]);
  const grab = useRef<{ dx: number; dy: number; x: number } | null>(null);
  const frame = useRef<HTMLDivElement>(null);
  const left = strands.filter((s) => !s.cut).length;
  const free = left === 0;
  const blunt = !free && used >= budget;
  const tip = bladePoint(pos, tilt);
  const aim = held ? strands.map((s) => !s.cut && nearest(s, tip).d < BITE) : [];

  const at = (e: React.PointerEvent): Pt => {
    const r = frame.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const onDown = (e: React.PointerEvent) => {
    if (free || blunt) return;
    e.stopPropagation();
    try {
      (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    } catch {
      // A pointer the browser no longer knows (it was lifted already): nothing to hold on to.
    }
    const p = at(e);
    grab.current = { dx: p.x - pos.x, dy: p.y - pos.y, x: p.x };
    setHeld(true);
    play('flip');
  };
  const onMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g) return;
    const p = at(e);
    // The scissors lean a little the way they are moved, and settle again.
    setTilt((t) => Math.max(-14, Math.min(14, t * 0.75 + (p.x - g.x) * 1.6)));
    g.x = p.x;
    setPos({ x: Math.max(4, Math.min(92, p.x - g.dx)), y: Math.max(14, Math.min(98, p.y - g.dy)) });
  };
  const onUp = () => {
    if (!grab.current) return;
    grab.current = null;
    setHeld(false);
    setTilt(0);
    const c = bladePoint(pos, tilt);
    let snipped = 0;
    const next = strands.map((s) => {
      if (s.cut) return s;
      const n = nearest(s, c);
      if (n.d >= BITE) return s;
      snipped++;
      return { ...s, cut: true, t: n.t };
    });
    // Nothing between the blades: they only clack shut, and that costs nothing.
    if (!snipped) return play('click');
    play('snip');
    if (snipped > 1) play('snip', { at: 0.06 });
    navigator.vibrate?.(snipped > 1 ? [20, 30, 20] : 20);
    setStrands(next);
    setUsed((u) => u + 1);
    setBits((b) => [...b.slice(-3), { id: Date.now(), at: c }]);
    if (next.every((s) => s.cut)) {
      play('splash', { at: 0.25, vol: 0.6 });
      play('win', { at: 0.4 });
    } else if (used + 1 >= budget) {
      play('hmm', { at: 0.3 });
    }
  };
  const again = () => {
    setStrands(strands0);
    setUsed(0);
    setPos(REST);
    setBits([]);
    setRound((r) => r + 1);
    play('rustle');
  };

  const say = free
    ? `${text.free} ${text.why}`
    : blunt
      ? text.blunt
      : used === 0
        ? fmt(text.how, { k: budget })
        : fmt(text.left, { n: left, k: budget - used });
  const open = held ? 22 : 0;

  return (
    <div className={spec.under ? 'sci cut cut--under' : 'sci cut'}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(free)} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className={blunt ? 'cp__say is-bad' : 'cp__say'} key={free ? 'free' : blunt ? 'blunt' : 'cut'}>
        {say}
      </p>
      <div className="cut__snips" aria-hidden>
        {Array.from({ length: budget }, (_, i) => (
          <Art key={i} id="netschaar-helft" className={i < used ? 'cut__snip is-used' : 'cut__snip'} />
        ))}
      </div>
      <div ref={frame} className={free ? 'cut__frame is-free' : 'cut__frame'} data-to={!free && !blunt && !held ? '' : undefined} onPointerDown={() => !free && !blunt && setNudge((n) => n + 1)}>
        <Art id={spec.art} className={used ? 'cut__animal is-tug' : 'cut__animal'} key={`a${used}`} />
        <svg className="cut__net" viewBox="0 0 100 100" preserveAspectRatio="none" key={`n${round}`}>
          {strands.map((s, i) => {
            if (s.cut) {
              // A cut strand: the two ends spring back, swing down and fade.
              const px = s.ax + s.t * (s.bx - s.ax);
              const py = s.ay + s.t * (s.by - s.ay);
              const len = Math.hypot(s.bx - s.ax, s.by - s.ay);
              const gx = ((s.bx - s.ax) / len) * 2.2;
              const gy = ((s.by - s.ay) / len) * 2.2;
              return (
                <g key={i}>
                  <g className="cut__end cut__end--a" style={{ transformOrigin: `${s.ax}px ${s.ay}px` }}>
                    <line x1={s.ax} y1={s.ay} x2={px - gx} y2={py - gy} className="cut__edge" />
                    <line x1={s.ax} y1={s.ay} x2={px - gx} y2={py - gy} className="cut__rope" />
                  </g>
                  <g className="cut__end cut__end--b" style={{ transformOrigin: `${s.bx}px ${s.by}px` }}>
                    <line x1={px + gx} y1={py + gy} x2={s.bx} y2={s.by} className="cut__edge" />
                    <line x1={px + gx} y1={py + gy} x2={s.bx} y2={s.by} className="cut__rope" />
                  </g>
                </g>
              );
            }
            return (
              <g key={i} className={aim[i] ? 'cut__strand is-aim' : 'cut__strand'}>
                <line x1={s.ax} y1={s.ay} x2={s.bx} y2={s.by} className="cut__edge" />
                <line x1={s.ax} y1={s.ay} x2={s.bx} y2={s.by} className="cut__rope" />
              </g>
            );
          })}
          {held && <circle cx={tip.x} cy={tip.y} r={BITE * 0.55} className={aim.some(Boolean) ? 'cut__aim is-on' : 'cut__aim'} />}
        </svg>
        {bits.map((b) => (
          <span key={b.id} className="cut__bits" style={{ left: `${b.at.x}%`, top: `${b.at.y}%` }}>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <i key={k} style={{ '--a': `${k * 60 + 20}deg` } as React.CSSProperties} />
            ))}
          </span>
        ))}
        {!free && (
          <div
            className={['cut__shears', held && 'is-held', blunt && 'is-blunt', !held && used === 0 && pos === REST && 'is-rest'].filter(Boolean).join(' ')}
            key={`s${nudge}`}
            style={{
              left: `${pos.x - LOOP.x * W}%`,
              top: `${pos.y - LOOP.y * H}%`,
              width: `${W}%`,
              height: `${H}%`,
              transformOrigin: `${LOOP.x * 100}% ${LOOP.y * 100}%`,
              transform: `rotate(${LEAN + tilt}deg)`,
              ['--pivot' as string]: `${PIVOT.x * 100}% ${PIVOT.y * 100}%`,
              ['--open' as string]: `${open}deg`,
            }}
            onPointerDown={onDown}
            data-use={!blunt && !held ? 'shears' : undefined}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <Art id="netschaar-helft" className="cut__blade cut__blade--top" />
            <Art id="netschaar-helft" className="cut__blade cut__blade--bottom" />
          </div>
        )}
      </div>
      {free && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {blunt && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={again}>
          {text.again}
        </button>
      )}
    </div>
  );
}

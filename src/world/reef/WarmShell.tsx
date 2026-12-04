import { useEffect, useMemo, useRef, useState } from 'react';
import { Art, artUrl } from '../../components/Art';
import { fmt } from '../../i18n';
import { play } from '../../lib/sound';
import { grade } from '../../state/age';
import { over, useDrag } from '../sciDrag';
import type { WarmText } from './warm';
import './warm.css';

// Build against the clock (job 6, warm): a sea snail builds its shell from chalk. The pile holds just as many
// chalk blocks as the shell has places; drag them off it one by one onto the shell (or tap a block, then the shell)
// before the time runs out. First in clean sea water: easy. Then the same in sour sea water, the water just
// measured in the sour-sea test: there every block fizzes away a few seconds after it was laid, and is gone for
// good, so the pile runs empty before the shell is whole. Then why: sour water dissolves chalk.

type Props = { text: WarmText['shell']; onDone: (ok: boolean) => void; debug?: boolean };

type Phase = 'ready' | 'clean' | 'between' | 'sour' | 'end';
type Slot = { x: number; y: number };

/** The chalk pile: rows from the bottom up (5, 4, 3 blocks), each block's left and top in percent of the pile. */
const PILE: { x: number; y: number }[] = [
  ...[0, 1, 2, 3, 4].map((k) => ({ x: k * 20, y: 64 })),
  ...[0, 1, 2, 3].map((k) => ({ x: 10 + k * 20, y: 37 })),
  ...[0, 1, 2].map((k) => ({ x: 20 + k * 20, y: 10 })),
];

/** The places on the shell (percent of the snail's picture), row by row from its mouth to its tip. */
function shellSlots(): Slot[] {
  const base = { x: 48, y: 46 };
  const tip = { x: 9, y: 22 };
  const ax = tip.x - base.x;
  const ay = tip.y - base.y;
  const len = Math.hypot(ax, ay);
  const px = -ay / len;
  const py = ax / len;
  const rows: [number, number, number][] = [
    [0, 3, 15],
    [0.3, 3, 12],
    [0.57, 3, 8.5],
    [0.8, 2, 5],
    [0.98, 1, 0],
  ];
  const out: Slot[] = [];
  for (const [t, n, spread] of rows) {
    for (let k = 0; k < n; k++) {
      const off = n === 1 ? 0 : (k / (n - 1) - 0.5) * 2 * spread;
      out.push({ x: base.x + ax * t + px * off, y: base.y + ay * t + py * off });
    }
  }
  return out;
}

export function WarmShell({ text, onDone, debug }: Props) {
  const young = grade() <= 1;
  const secs = young ? 50 : 35;
  const life = young ? 8 : 6;
  const slots = useMemo(shellSlots, []);
  const [phase, setPhase] = useState<Phase>('ready');
  /** For every place on the shell: empty (null), or when its block was laid (seconds into the round). */
  const [laid, setLaid] = useState<(number | null)[]>(() => slots.map(() => null));
  const [fizz, setFizz] = useState<number[]>([]);
  const [left, setLeft] = useState(secs);
  const [kept, setKept] = useState(0);
  /** How many blocks are still on the pile (at first as many as the shell has places). It shrinks from the top. */
  const [pile, setPile] = useState(PILE.length);
  const pileRef = useRef(pile);
  pileRef.current = pile;
  const [say, setSay] = useState(text.how);
  const snail = useRef<HTMLDivElement>(null);
  const t0 = useRef(0);
  const laidRef = useRef(laid);
  laidRef.current = laid;
  const running = phase === 'clean' || phase === 'sour';
  const built = laid.filter((v) => v !== null).length;

  const start = (next: 'clean' | 'sour') => {
    setLaid(slots.map(() => null));
    setPile(PILE.length);
    setFizz([]);
    setLeft(secs);
    t0.current = performance.now();
    setPhase(next);
    setSay(next === 'clean' ? text.clean : text.sour);
    play('beep-go');
  };

  // The clock, and in sour water the blocks fizzing away.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const now = (performance.now() - t0.current) / 1000;
      setLeft(Math.max(0, Math.ceil(secs - now)));
      if (phase === 'sour') {
        const l = laidRef.current;
        const gone = l.map((v, i) => (v !== null && now - v > life ? i : -1)).filter((i) => i >= 0);
        if (gone.length) {
          play('pssh', { vol: 0.5 });
          setFizz((f) => [...f, ...gone]);
          window.setTimeout(() => setFizz((f) => f.filter((i) => !gone.includes(i))), 600);
          setSay(text.fizz);
          const next = l.map((v, i) => (gone.includes(i) ? null : v));
          laidRef.current = next;
          setLaid(next);
        }
      }
      // Sour water, and the pile is empty: nothing more to build with. It ends when the last block has fizzed.
      const empty = phase === 'sour' && pileRef.current === 0 && laidRef.current.every((v) => v === null);
      if (now >= secs || empty) {
        window.clearInterval(id);
        if (phase === 'clean') {
          play('good');
          setPhase('between');
          setSay(text.next);
        } else {
          const n = laidRef.current.filter((v) => v !== null).length;
          setKept(n);
          setSay(`${fmt(text.result, { n, of: slots.length })} ${text.why}`);
          play('hmm');
          setPhase('end');
        }
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running, phase, secs, life, slots.length, text]);

  /** A block from the pile laid near this point of the screen: on the nearest empty place of the shell. */
  const lay = (x: number, y: number) => {
    if (!running || pile === 0 || !over(snail.current, x, y, 30)) return play('hmm', { vol: 0.5 });
    const r = snail.current!.getBoundingClientRect();
    const px = ((x - r.left) / r.width) * 100;
    const py = ((y - r.top) / r.height) * 100;
    const open = laid.map((_, i) => ({ i, d: Math.hypot(slots[i].x - px, slots[i].y - py) })).filter((s) => laid[s.i] === null && !fizz.includes(s.i));
    if (!open.length) return;
    const best = open.sort((a, b) => a.d - b.d)[0].i;
    const now = (performance.now() - t0.current) / 1000;
    const next = laid.map((v, i) => (i === best ? now : v));
    laidRef.current = next;
    setLaid(next);
    const rest = pile - 1;
    pileRef.current = rest;
    setPile(rest);
    play('tok');
    if (phase === 'sour' && rest === 0) setSay(text.empty);
    if (phase === 'clean' && next.every((v) => v !== null)) {
      play('win');
      setPhase('between');
      setSay(text.next);
    }
  };
  const { drag, grab, chosen, setChosen } = useDrag<'block'>((_, x, y) => lay(x, y));
  /** The top block of the pile: whichever one you grab, this is the one that leaves it. */
  const top = pile - 1;

  return (
    <div className={phase === 'sour' || phase === 'end' ? 'sci wm wm-shell is-sour' : 'sci wm wm-shell'} style={{ backgroundImage: `url(${artUrl('duik-rif')})` }}>
      <header className="cp__head">
        <h2>{text.title}</h2>
        <button className="icon-btn" onClick={() => onDone(phase === 'end')} aria-label={text.back}>
          ✕
        </button>
      </header>
      <p className="cp__say" key={say}>
        {say}
      </p>
      <div className="wm__stage">
        <div
          ref={snail}
          className="wm-shell__snail"
          onClick={(e) => {
            if (!chosen) return;
            setChosen(null);
            lay(e.clientX, e.clientY);
          }}
          data-to={running && top >= 0 ? '' : undefined}
        >
          <Art id="zeeslak" className="wm-shell__ghost" />
          {slots.map((s, i) => (
            <span key={i} className={fizz.includes(i) ? 'wm-shell__slot is-fizz' : 'wm-shell__slot'} style={{ left: `${s.x}%`, top: `${s.y}%` }}>
              {(laid[i] !== null || fizz.includes(i)) && <Art id="kalkblok" />}
            </span>
          ))}
        </div>
        <div className="wm-close__side">
          <div className="wm-shell__pile">
            {PILE.map((p, k) =>
              k < pile ? (
                <button
                  key={k}
                  className={['wm-shell__block', k === top && chosen && 'is-chosen', k === top && drag?.moved && 'is-lifted'].filter(Boolean).join(' ')}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  onPointerDown={running ? grab('block') : undefined}
                  data-use={running && k === top ? 'block' : undefined}
                  data-use-art="kalkblok"
                  aria-label={text.block}
                >
                  <Art id="kalkblok" />
                </button>
              ) : null,
            )}
          </div>
          <span className="wm__tag">{fmt(text.left, { n: pile })}</span>
          {/* Below the pile: the arrow (ScreenGuide) points at its top block from above. */}
          {running && (
            <>
              <span className={left <= 5 ? 'wm-shell__clock is-low' : 'wm-shell__clock'}>{fmt(text.time, { s: left })}</span>
              <span className="wm__tag">{fmt(text.built, { n: built, of: slots.length })}</span>
            </>
          )}
        </div>
      </div>
      {(phase === 'ready' || phase === 'between') && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => start(phase === 'ready' ? 'clean' : 'sour')}>
          {text.go}
        </button>
      )}
      {phase === 'end' && (
        <button className="btn btn--big btn--green btn--pulse sci__go" onClick={() => onDone(true)}>
          {text.done}
        </button>
      )}
      {drag?.moved && <Art id="kalkblok" className="sci__ghost wm__ghost" style={{ left: drag.x, top: drag.y }} />}
      {debug && phase !== 'end' && (
        <button
          className="btn btn--ghost cp__debug"
          onClick={() => {
            setKept(4);
            setSay(`${fmt(text.result, { n: 4, of: slots.length })} ${text.why}`);
            setPhase('end');
          }}
        >
          Debug: end {kept}
        </button>
      )}
    </div>
  );
}

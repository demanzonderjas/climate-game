import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Art } from '../components/Art';
import { useT } from '../i18n';
import { play } from '../lib/sound';
import { useWindowSize } from '../lib/useWindowSize';
import type { SumSpec } from './engine';

// Every few pick-ups, on any island, a sum comes first (see Engine.sumGate): something to count about
// what you are picking up. The sum is in pictures (rows of five, so they are easy to count), with the same
// sum in numbers under it; you drag the right number onto the question mark (or tap it). After a wrong
// answer the pictures get numbers under them, to count along. Solved: the thing is picked up after all.

type Props = { spec: SumSpec; onDone: (solved: boolean) => void; debug?: boolean };
type Drag = { value: number; x: number; y: number; sx: number; sy: number; moved: boolean; over: boolean };

/** A group of the same picture, in rows of five. `crossed` of them, at the end, are taken away. `from` numbers them. */
export function Group({ art, n, crossed = 0, from, size }: { art: string; n: number; crossed?: number; from?: number; size: number }) {
  return (
    <div className="sum__group" style={{ gridTemplateColumns: `repeat(${Math.min(5, n)}, ${size}px)` }}>
      {Array.from({ length: n }, (_, k) => {
        const gone = k >= n - crossed;
        return (
          <span key={k} className={gone ? 'sum__pic is-gone' : 'sum__pic'} style={{ width: size, height: size }}>
            <Art id={art} />
            {from !== undefined && !gone && <b>{from + k}</b>}
          </span>
        );
      })}
    </div>
  );
}

export function Sum({ spec, onDone, debug }: Props) {
  const t = useT().world.sum;
  const { vw, vh } = useWindowSize();
  const [given, setGiven] = useState<number | null>(null);
  const [wrong, setWrong] = useState(0);
  const [right, setRight] = useState(false);
  const [drag, setDragState] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const setDrag = (d: Drag | null) => {
    dragRef.current = d;
    setDragState(d);
  };
  const minus = spec.op === '-';
  /** Groups of the same: `a` groups of `b` pictures. */
  const times = spec.op === '×';
  const total = minus ? spec.a.n : times ? spec.a.n * spec.b.n : spec.a.n + spec.b.n;
  // The pictures get smaller the more there are to count.
  const size = Math.round(Math.max(26, Math.min(56, (Math.min(vw, 720) - 140) / Math.max(5, minus ? 5 : 10) - 6)) * (total > 20 ? 0.66 : total > 12 ? 0.8 : 1));

  const answer = (n: number) => {
    if (right) return;
    setGiven(n);
    if (n === spec.answer) {
      play('win');
      setRight(true);
    } else {
      play('bad');
      setWrong((w) => w + 1);
      window.setTimeout(() => setGiven(null), 700);
    }
  };

  const grab = (value: number, e: ReactPointerEvent) => {
    if (right) return;
    setDrag({ value, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, over: false });
  };
  useEffect(() => {
    if (!drag) return;
    const overSlot = (x: number, y: number) => {
      const r = slotRef.current?.getBoundingClientRect();
      return !!r && x > r.left - 16 && x < r.right + 16 && y > r.top - 16 && y < r.bottom + 16;
    };
    const move = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8, over: overSlot(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      const d = dragRef.current;
      setDrag(null);
      if (!d || !(d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8)) return;
      dragged.current = true;
      window.setTimeout(() => (dragged.current = false), 50);
      if (overSlot(ev.clientX, ev.clientY)) answer(d.value);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag !== null]);

  const help = wrong > 0;
  const say = right ? t.right : wrong ? t.wrong : minus ? t.minus : times ? t.times : t.plus;

  return (
    <div className="ws ws--sum">
      <div className="ws__room pz sum" style={{ minWidth: Math.min(vw - 20, 380), fontSize: Math.round(Math.max(16, Math.min(22, Math.min(vw, vh) / 42))) }}>
        <header className="ws__head">
          <h2>{t.title}</h2>
          <button className="icon-btn" onClick={() => onDone(right)} aria-label={t.later}>
            ✕
          </button>
        </header>

        {/* The sum in pictures. Minus: the ones taken away are crossed out. */}
        <div className="sum__pics">
          {minus ? (
            <Group art={spec.a.art} n={spec.a.n} crossed={spec.b.n} from={help ? 1 : undefined} size={size} />
          ) : times ? (
            Array.from({ length: spec.a.n }, (_, k) => (
              // Each group in a ring of its own, so you see "four groups of five", not twenty loose things.
              <span key={k} className="sum__bunch">
                <Group art={spec.a.art} n={spec.b.n} from={help ? k * spec.b.n + 1 : undefined} size={size} />
              </span>
            ))
          ) : (
            <>
              <Group art={spec.a.art} n={spec.a.n} from={help ? 1 : undefined} size={size} />
              <span className="sum__op">+</span>
              <Group art={spec.b.art} n={spec.b.n} from={help ? spec.a.n + 1 : undefined} size={size} />
            </>
          )}
        </div>

        <p className={wrong && !right ? 'ws__say ws__say--wrong pz__say' : 'ws__say pz__say'} key={say}>
          {say}
        </p>

        {/* The same sum in numbers, with the answer to drop on the question mark. */}
        <div className="sum__line">
          <span className="sum__num">{spec.a.n}</span>
          <span className="sum__op">{minus ? '−' : times ? '×' : '+'}</span>
          <span className="sum__num">{spec.b.n}</span>
          <span className="sum__op">=</span>
          <div
            ref={slotRef}
            className={['sum__slot', drag?.over && 'is-over', right && 'is-right', given !== null && !right && 'is-wrong'].filter(Boolean).join(' ')}
          >
            {given ?? '?'}
          </div>
        </div>

        {!right ? (
          <div className="sum__choices">
            {spec.choices.map((n) => (
              <button
                key={n}
                className={drag?.value === n && drag.moved ? 'sum__choice is-lifted' : 'sum__choice'}
                onPointerDown={(e) => grab(n, e)}
                onClick={() => !dragged.current && answer(n)}
                style={{ touchAction: 'none' }}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <button className="btn btn--big btn--green btn--pulse" onClick={() => onDone(true)}>
            <Art id={spec.a.art} />
            {t.take}
          </button>
        )}
        {debug && !right && (
          <button className="btn btn--ghost" onClick={() => answer(spec.answer)}>
            Debug: {spec.answer}
          </button>
        )}
      </div>
      {drag && drag.moved && (
        <div className={drag.over ? 'sum__ghost is-over' : 'sum__ghost'} style={{ left: drag.x, top: drag.y }}>
          {drag.value}
        </div>
      )}
    </div>
  );
}

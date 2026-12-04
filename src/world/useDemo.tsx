import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Art } from '../components/Art';
import { GhostHand, mid, type Spot } from './GhostHand';

// The see-through hand (GhostHand) for any screen where you drag or tap things: it shows each new kind of
// move by itself, a moment after it starts, until the child touches the screen; the yellow ? button
// (HintButton) shows it again. A tap is shown as a press on one spot (`from` and `to` the same).

/** One showing: from where to where, and what the hand carries. */
export type Demo = { from: Spot; to: Spot; carry?: ReactNode };

/** The middle of the first element matching `selector` (inside `root`, or the whole page). */
export const spot = (selector: string, root?: Element | null) => mid((root ?? document).querySelector(selector));

/** A press on one spot (a tap), or a drag from `a` to `b`; null when either is not on the screen. */
export const move = (a: Spot | null, b?: Spot | null, carry?: ReactNode): Demo | null =>
  a && b !== null ? { from: a, to: b ?? a, carry } : null;

/** What the hand carries: a picture, or a word on a scrap of paper. */
export const carryPic = (id: string) => (
  <span className="ghost__pic">
    <Art id={id} />
  </span>
);
export const carryWord = (text: string) => <span className="ghost__word">{text}</span>;

/**
 * `key`: the kind of move now (null: nothing to show). Each time it changes, the move `make()` gives is shown
 * by itself after `wait` ms, unless the child touched the screen first. `show()` shows it now (the hint), or
 * `show(demo)` another move.
 * Render `ghost` at the end of the screen.
 */
export function useDemo(key: string | number | null, make: () => Demo | null, wait = 900) {
  const [demo, setDemo] = useState<Demo | null>(null);
  const makeRef = useRef(make);
  makeRef.current = make;
  useEffect(() => {
    setDemo(null);
    if (key === null) return;
    // Not on the screen yet (still popping in, a picture still loading)? Try again a little later.
    let id = 0;
    let tries = 0;
    const tryShow = () => {
      const d = makeRef.current();
      if (d) setDemo(d);
      else if (++tries < 8) id = window.setTimeout(tryShow, 400);
    };
    id = window.setTimeout(tryShow, wait);
    const stop = () => window.clearTimeout(id);
    window.addEventListener('pointerdown', stop);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('pointerdown', stop);
    };
  }, [key, wait]);
  // While shown, any touch (but on the ? button) puts the hand away; a new screen size measures again.
  const shown = demo !== null;
  useEffect(() => {
    if (!shown) return;
    const stop = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.ic__hintbtn')) setDemo(null);
    };
    const again = () => setDemo(makeRef.current());
    window.addEventListener('pointerdown', stop);
    window.addEventListener('resize', again);
    return () => {
      window.removeEventListener('pointerdown', stop);
      window.removeEventListener('resize', again);
    };
  }, [shown]);
  return {
    demo,
    /** Shows the move now: the one given, or what `make()` gives. */
    show: (d?: Demo | null) => setDemo(d === undefined ? makeRef.current() : d),
    hide: () => setDemo(null),
    ghost: demo ? <GhostHand from={demo.from} to={demo.to} carry={demo.carry} /> : null,
  };
}

/** The yellow ? that says what to do and shows how. */
export function HintButton({ onClick, label, className }: { onClick: () => void; label: string; className?: string }) {
  return (
    <button className={['icon-btn ic__hintbtn', className].filter(Boolean).join(' ')} onClick={onClick} aria-label={label}>
      ?
    </button>
  );
}

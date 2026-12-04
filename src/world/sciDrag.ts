import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { play } from '../lib/sound';

// Dragging things about on IJseiland's science screens (Albedo, Glass, IceCave, Match): press on something,
// drag it, let go over where it should go. A press without a drag is a tap: that picks the thing up, and a
// tap on a spot then puts it there (for who finds dragging hard). Under a finger the thing would be hidden, so
// on touch it floats a little above the finger, and it lands where it floats (not where the finger is).

/** `x`, `y`: where the thing floats (and would land); `sx`, `sy`: where the press began. */
export type Drag<T> = { item: T; x: number; y: number; sx: number; sy: number; moved: boolean };
/** How far above a finger the dragged thing floats (a mouse pointer hides nothing). */
const LIFT = 44;

/**
 * `opts.tap: false`: a press without a drag picks nothing up (the element's own click handles it).
 * `drop(item, x, y)` is called where a drag ends: where the thing floats (screen coordinates). `chosen` is what a tap picked up.
 */
export function useDrag<T>(drop: (item: T, x: number, y: number) => void, opts: { tap?: boolean } = {}) {
  const taps = opts.tap !== false;
  const [drag, setDragState] = useState<Drag<T> | null>(null);
  const [chosen, setChosen] = useState<T | null>(null);
  const ref = useRef<Drag<T> | null>(null);
  const dropRef = useRef(drop);
  dropRef.current = drop;
  const setDrag = (d: Drag<T> | null) => {
    ref.current = d;
    setDragState(d);
  };
  // The listeners go on at the press itself, so even a very quick drag is followed from its start.
  const grab = (item: T) => (e: ReactPointerEvent) => {
    e.preventDefault();
    const lift = e.pointerType === 'touch' ? LIFT : 0;
    setDrag({ item, x: e.clientX, y: e.clientY - lift, sx: e.clientX, sy: e.clientY, moved: false });
    const move = (ev: PointerEvent) => {
      const d = ref.current;
      if (d) setDrag({ ...d, x: ev.clientX, y: ev.clientY - lift, moved: d.moved || Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) > 8 });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const d = ref.current;
      setDrag(null);
      if (!d) return;
      if (!d.moved && Math.hypot(ev.clientX - d.sx, ev.clientY - d.sy) <= 8) {
        // With `tap: false` a tap is left to the element's own click.
        if (!taps) return;
        setChosen((c) => (c === d.item ? null : d.item));
        play('tap');
        return;
      }
      setChosen(null);
      dropRef.current(d.item, ev.clientX, ev.clientY - lift);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  return { drag, grab, chosen, setChosen };
}

/** Whether a screen point lies on an element (with some room around it). */
export function over(el: Element | null | undefined, x: number, y: number, pad = 16): boolean {
  const r = el?.getBoundingClientRect();
  return !!r && x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad;
}

/** A number from 0 to 1 that runs up over `secs` seconds once `on` is true. */
export function useRun(on: boolean, secs: number, after?: () => void): number {
  const [q, setQ] = useState(0);
  const afterRef = useRef(after);
  afterRef.current = after;
  useEffect(() => {
    if (!on) return;
    // A timer rather than animation frames: it keeps going in a tab that is not in front.
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const v = Math.min(1, (performance.now() - t0) / (secs * 1000));
      setQ(v);
      if (v >= 1) {
        window.clearInterval(id);
        afterRef.current?.();
      }
    }, 33);
    return () => window.clearInterval(id);
  }, [on, secs]);
  return q;
}

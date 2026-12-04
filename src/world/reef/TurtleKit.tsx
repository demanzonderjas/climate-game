import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { artUrl } from '../../components/Art';
import './turtle.css';

// What the turtle beach's screens share (job 9, ./turtle.ts): the night beach as a stage, laid out in its own
// units (160 × 90, the picture's shape), and dragging things across it with the finger.
//
// Dragging: press on a thing and move (8 pixels and it is a drag): it follows the finger over the stage and is
// dropped where you let go. A tap picks the thing up instead; the next tap on the stage puts it there.

export type Pt = { x: number; y: number };
export const VW = 160;
export const VH = 90;

/** A point on the screen in the stage's own units. */
export function toStage(svg: SVGSVGElement | null, cx: number, cy: number): Pt {
  const m = svg?.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = new DOMPoint(cx, cy).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/** One of the island's pictures inside the stage, its foot (bottom middle) at (x, y), `h` tall. */
export function Pic({ id, x, y, h, w, rot = 0, className, opacity, onPointerDown }: {
  id: string; x: number; y: number; h: number; w?: number; rot?: number; className?: string; opacity?: number;
  onPointerDown?: (e: React.PointerEvent) => void;
}) {
  const wide = w ?? h;
  return (
    <image
      href={artUrl(id)}
      x={x - wide / 2}
      y={y - h}
      width={wide}
      height={h}
      preserveAspectRatio="xMidYMax meet"
      className={className}
      opacity={opacity}
      transform={rot ? `rotate(${rot} ${x} ${y - h / 2})` : undefined}
      onPointerDown={onPointerDown}
    />
  );
}

/** The stage: the night beach filling a 16:9 frame, as big as the screen allows, with what lies on it. */
export function Stage({ svgRef, children, onTap, className }: { svgRef: RefObject<SVGSVGElement | null>; children: ReactNode; onTap?: (p: Pt) => void; className?: string }) {
  return (
    <div className={className ? `tt__frame ${className}` : 'tt__frame'}>
      <svg
        ref={svgRef}
        className="tt__stage"
        viewBox={`0 0 ${VW} ${VH}`}
        onClick={(e) => onTap?.(toStage(svgRef.current, e.clientX, e.clientY))}
      >
        <image href={artUrl('schildpadstrand')} x={0} y={0} width={VW} height={VH} preserveAspectRatio="none" />
        {children}
      </svg>
    </div>
  );
}

/**
 * Dragging things over the stage. `drop(id, at)` is called where a thing is let go (or tapped down, after it was
 * picked up with a tap). `drag` says what is being dragged now and where, to draw it under the finger.
 */
export function useDrag(svgRef: RefObject<SVGSVGElement | null>, drop: (id: string, at: Pt) => void) {
  const [drag, setDrag] = useState<{ id: string; at: Pt } | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const press = useRef<{ id: string; cx: number; cy: number; moved: boolean } | null>(null);
  /** The click that ends a drag (or a tap on a thing) is not a tap on the stage. */
  const swallow = useRef(false);
  const dropRef = useRef(drop);
  dropRef.current = drop;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p) return;
      if (!p.moved && Math.hypot(e.clientX - p.cx, e.clientY - p.cy) < 8) return;
      p.moved = true;
      setDrag({ id: p.id, at: toStage(svgRef.current, e.clientX, e.clientY) });
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      if (!p) return;
      press.current = null;
      swallow.current = true;
      window.setTimeout(() => (swallow.current = false), 0);
      if (p.moved) {
        setDrag(null);
        setPicked(null);
        dropRef.current(p.id, toStage(svgRef.current, e.clientX, e.clientY));
      } else {
        // A tap: picked up, to be put down with the next tap on the stage.
        setPicked((old) => (old === p.id ? null : p.id));
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [svgRef]);

  /** Put on a thing that can be dragged. */
  const start = useCallback((id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    press.current = { id, cx: e.clientX, cy: e.clientY, moved: false };
  }, []);

  /** A tap on the stage: puts down what was picked up with a tap. */
  const tap = useCallback(
    (at: Pt) => {
      if (swallow.current || !picked) return;
      const id = picked;
      setPicked(null);
      dropRef.current(id, at);
    },
    [picked],
  );

  return { drag, picked, start, tap, setPicked };
}

/** Every frame while `on`: `step(dt)` with the seconds since the last. */
export function useFrames(on: boolean, step: (dt: number, t: number) => void) {
  const ref = useRef(step);
  ref.current = step;
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    let last = performance.now();
    const t0 = last;
    // The first frame's time is when that frame began, which can be just before t0: never let time run backwards.
    const frame = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = Math.max(last, now);
      ref.current(dt, Math.max(0, (now - t0) / 1000));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}

/** Three numbers to choose from, the right one among them, small to large. */
export function choicesOf(right: number, near: number[]): number[] {
  const set = new Set([right]);
  for (const d of near) {
    if (set.size >= 3) break;
    const v = right + d;
    if (v > 0) set.add(v);
  }
  return [...set].sort((a, b) => a - b);
}

/** The row of number buttons, as on the harbour scales. */
export function Choices({ list, shake, pick }: { list: number[]; shake: number | null; pick: (n: number) => void }) {
  return (
    <div className="sr__choices">
      {list.map((n) => (
        <button key={n} className={shake === n ? 'sr__choice is-shake' : 'sr__choice'} onClick={() => pick(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}

import { useEffect, useRef, type ReactNode } from 'react';

// A see-through hand that shows how a game is played: it presses on a thing, carries it to where it goes,
// lets go, and starts again, until the child does it themself. For any screen where you drag things:
// give it where to pick up and where to put down (points on the screen), and what it carries.

/** A point on the screen (as `getBoundingClientRect` gives it). */
export type Spot = { x: number; y: number };

/** The middle of an element on the screen, or null when it is not there. */
export function mid(el: Element | null | undefined): Spot | null {
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
}

/** The hand of the game's own cursor (Cursor.tsx), as a path in a 32 × 32 box; its fingertip is at (12, 3). */
export const HAND_PATH =
  'M8.6 6.2 A3.3 3.3 0 0 1 15.2 6.2 L15.2 12.4 A2.45 2.45 0 0 1 20.1 12.6 A2.35 2.35 0 0 1 24.6 13.5 A2.2 2.2 0 0 1 28.6 15.4 L28.6 21 C28.6 26.6 24.9 30 19.6 30 L17.4 30 C13.9 30 11.6 28.6 9.6 26 L4.4 19.7 A2.8 2.8 0 0 1 8.6 16.4 Z';

/** How long one showing takes (seconds). */
const LOOP = 2.8;

/** Shows a drag from `from` to `to`, over and over. `carry`: the thing it carries (drawn centred on the fingertip). */
export function GhostHand({ from, to, carry }: { from: Spot; to: Spot; carry?: ReactNode }) {
  const hand = useRef<SVGSVGElement>(null);
  const thing = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const at = (p: Spot) => `${p.x}px ${p.y}px`;
    const easing = 'ease-in-out';
    const opts: KeyframeAnimationOptions = { duration: LOOP * 1000, iterations: Infinity };
    // Comes in, presses, carries it over, lets go, fades.
    const a = hand.current?.animate(
      [
        { offset: 0, translate: at(from), opacity: 0, scale: '1', easing },
        { offset: 0.12, translate: at(from), opacity: 0.92, scale: '1', easing },
        { offset: 0.22, translate: at(from), opacity: 0.92, scale: '0.82', easing },
        { offset: 0.7, translate: at(to), opacity: 0.92, scale: '0.82', easing },
        { offset: 0.8, translate: at(to), opacity: 0.92, scale: '1', easing },
        { offset: 1, translate: at(to), opacity: 0, scale: '1', easing },
      ],
      opts,
    );
    const b = thing.current?.animate(
      [
        { offset: 0, translate: at(from), opacity: 0, easing },
        { offset: 0.21, translate: at(from), opacity: 0, easing },
        { offset: 0.24, translate: at(from), opacity: 0.7, easing },
        { offset: 0.7, translate: at(to), opacity: 0.7, easing },
        { offset: 0.8, translate: at(to), opacity: 0, easing },
        { offset: 1, translate: at(to), opacity: 0, easing },
      ],
      opts,
    );
    return () => {
      a?.cancel();
      b?.cancel();
    };
  }, [from.x, from.y, to.x, to.y]);
  return (
    <div className="ghost" aria-hidden>
      {carry && (
        <div ref={thing} className="ghost__carry">
          {carry}
        </div>
      )}
      <svg ref={hand} className="ghost__hand" viewBox="0 0 32 32">
        <path d={HAND_PATH} />
        <path className="ghost__crease" d="M15.2 12.4 V17.2 M20.1 12.6 V17 M24.6 13.5 V17" />
      </svg>
    </div>
  );
}

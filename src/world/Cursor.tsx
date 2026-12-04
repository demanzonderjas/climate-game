import { useEffect, useRef, useState } from 'react';
import { Art } from '../components/Art';
import type { Hud } from './engine';

/** A picture by name: one of the illustrations. */
export function Pic({ id }: { id: string }) {
  return <Art id={id} />;
}

/** What the mouse is over: the game itself, something to press, a place to type, nothing special, or a screen that draws its own pointer. */
type Over = 'world' | 'press' | 'type' | 'plain' | 'own' | 'swim';

/** The cursor of a swimmer: the flippers. */
const SWIM_ICON = 'wear-flippers';

const PRESS = 'button:not(:disabled), a[href], label, select, [role="button"]';

function overOf(target: EventTarget | null): Over {
  if (!(target instanceof Element)) return 'plain';
  if (target.closest('input, textarea')) return 'type';
  // A screen that shows its own pointer (the boat hook over the branch jam).
  if (target.closest('[data-own-cursor]')) return 'own';
  // Under water (the Koraalzee's dive): a pair of flippers where you will swim to.
  if (target.closest('[data-swim-cursor]')) return 'swim';
  if (target.closest(PRESS)) return 'press';
  return target.classList.contains('world__canvas') ? 'world' : 'plain';
}

/**
 * The game's own mouse cursor (only when there is a mouse; a finger never sees it).
 * It shows what a click does: shoes on the spot to walk to, an arrow to point, a hand on anything you can press,
 * and in the world a hand holding the picture of what you will do with the thing under it.
 */
export function Cursor({ hint, scale }: { hint: Hud['cursor']; scale: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [over, setOver] = useState<Over>('plain');
  const [down, setDown] = useState(false);
  /** Near the right or bottom edge the label goes to the other side, so it stays on screen. */
  const [flip, setFlip] = useState({ x: false, y: false });
  const size = useRef(scale);
  size.current = scale;

  useEffect(() => {
    const root = document.documentElement;
    /** Where the mouse was last seen, or null while it is away. */
    let last: { x: number; y: number } | null = null;
    const hide = () => {
      last = null;
      setShown(false);
      setDown(false);
      root.classList.remove('has-mouse');
    };
    const track = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return hide();
      if (el.current) el.current.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      last = { x: e.clientX, y: e.clientY };
      root.classList.add('has-mouse');
      setShown(true);
      setOver(overOf(e.target));
      // How wide the label is (names make it long), plus the hand it hangs from.
      const tip = el.current?.querySelector<HTMLElement>('.cursor__tip')?.offsetWidth ?? 160;
      const x = e.clientX > window.innerWidth - (tip + 36) * size.current;
      const y = e.clientY > window.innerHeight - 90 * size.current;
      setFlip((now) => (now.x === x && now.y === y ? now : { x, y }));
    };
    const press = (e: PointerEvent) => {
      track(e);
      if (e.pointerType !== 'touch') setDown(true);
    };
    const release = () => setDown(false);
    // What is under a mouse that lies still can change (a screen opens, a button goes away): keep looking.
    const look = window.setInterval(() => last && setOver(overOf(document.elementFromPoint(last.x, last.y))), 200);
    window.addEventListener('pointermove', track);
    window.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    root.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);
    return () => {
      window.clearInterval(look);
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      root.removeEventListener('mouseleave', hide);
      window.removeEventListener('blur', hide);
      root.classList.remove('has-mouse');
    };
  }, []);

  const act = over === 'world' && hint?.mode === 'act' ? hint : null;
  const hand = over === 'press' || act !== null;
  // Over ground a click walks to: no arrow, just a pair of shoes (or what you ride) standing in the circle on the ground.
  const walk = !hand && over === 'world' && hint?.mode === 'walk' ? hint : over === 'swim' ? { art: SWIM_ICON } : null;
  const cls = [
    'cursor',
    shown && over !== 'type' && over !== 'own' && 'cursor--on',
    down && 'cursor--down',
    flip.x && 'cursor--left',
    flip.y && 'cursor--up',
  ].filter(Boolean).join(' ');

  return (
    <div ref={el} className={cls} aria-hidden>
      <div className="cursor__size" style={{ transform: `scale(${scale})` }}>
        {hand ? (
          <svg className="cursor__hand" viewBox="0 0 32 32" width="40" height="40">
            <path
              d="M8.6 6.2 A3.3 3.3 0 0 1 15.2 6.2 L15.2 12.4 A2.45 2.45 0 0 1 20.1 12.6 A2.35 2.35 0 0 1 24.6 13.5 A2.2 2.2 0 0 1 28.6 15.4 L28.6 21 C28.6 26.6 24.9 30 19.6 30 L17.4 30 C13.9 30 11.6 28.6 9.6 26 L4.4 19.7 A2.8 2.8 0 0 1 8.6 16.4 Z"
            />
            <path className="cursor__crease" d="M15.2 12.4 V17.2 M20.1 12.6 V17 M24.6 13.5 V17" />
          </svg>
        ) : walk ? (
          <div className="cursor__walk">
            <Pic id={walk.art} />
          </div>
        ) : (
          <svg className="cursor__arrow" viewBox="0 0 32 32" width="38" height="38">
            <path d="M4.5 3.5 L4.5 24.8 L10.3 19.7 L13.9 27.7 Q14.5 28.9 15.8 28.4 L17.6 27.6 Q18.8 27 18.3 25.8 L14.8 18 L22.6 17.4 Z" />
          </svg>
        )}
        {act && !act.close && (
          <div className="cursor__tip" key={act.art + act.label}>
            <Pic id={act.art} />
            <span>{act.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

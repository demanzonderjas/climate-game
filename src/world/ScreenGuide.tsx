import { useEffect, useRef, useState } from 'react';
import { GhostHand, mid, type Spot } from './GhostHand';
import { carryPic } from './useDemo';

// What to use on a learning screen (the shell .sci), shown by itself: a screen marks the thing the child has to
// pick up or press with `data-use` (and, for a picture to carry, `data-use-art="<art id>"`), and where it goes
// with `data-to`. Then a yellow arrow, like the one on the map, bobs above the thing; and a moment after each
// new question, the see-through hand (GhostHand) shows the move, until the child touches the screen. When the
// child does nothing for a while, the hand shows it again. Marks only what the question asks to use: never the
// right answer among choices. Screens that run their own hand (useDemo) mark nothing for `data-to`.
// Mounted once, in World.tsx.

/** How soon the hand first shows a new move (ms), and again when nobody touched the screen (ms). */
const FIRST = 1400;
const AGAIN = 8000;

type Box = { x: number; y: number; top: number; bottom: number };
type Seen = { box: Box; from: Spot; to: Spot | null; art: string | null; key: string };

/** The thing to use now on the open learning screen: visible, not lifted or gone. */
function look(): Seen | null {
  const el = [...document.querySelectorAll<HTMLElement>('.sci [data-use]')].find((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !e.closest('.is-gone, .is-lifted, .is-away, [hidden]');
  });
  if (!el) return null;
  // The picture inside, when there is one: a button is often bigger than what is drawn in it.
  const pic = el.matches('img, svg') ? el : el.querySelector('img, svg');
  const pr = pic?.getBoundingClientRect();
  const r = pr && pr.width > 0 ? pr : el.getBoundingClientRect();
  const to = [...document.querySelectorAll('.sci [data-to]')].map((t) => mid(t)).find((p) => p !== null) ?? null;
  const say = document.querySelector('.sci .cp__say')?.textContent ?? '';
  const name = el.dataset.use || el.className;
  return {
    // A picture rarely fills its box to the edge: the arrow points a little way in.
    box: { x: r.left + r.width / 2, y: r.top, top: r.top + r.height * 0.1, bottom: r.bottom - r.height * 0.1 },
    from: { x: r.left + r.width / 2, y: r.top + r.height / 2 },
    to,
    art: el.dataset.useArt ?? null,
    key: `${name}|${say}|${to ? 'drag' : 'tap'}`,
  };
}

const same = (a: Seen | null, b: Seen | null) =>
  a === b ||
  (!!a &&
    !!b &&
    a.key === b.key &&
    Math.round(a.box.x) === Math.round(b.box.x) &&
    Math.round(a.box.top) === Math.round(b.box.top) &&
    Math.round(a.to?.x ?? -1) === Math.round(b.to?.x ?? -1) &&
    Math.round(a.to?.y ?? -1) === Math.round(b.to?.y ?? -1));

export function ScreenGuide() {
  const [seen, setSeen] = useState<Seen | null>(null);
  const [down, setDown] = useState(false);
  const [hand, setHand] = useState(false);
  const seenRef = useRef<Seen | null>(null);

  // Looks a few times a second: screens move things, pop in, and change step without telling anybody.
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = look();
      if (!same(s, seenRef.current)) {
        seenRef.current = s;
        setSeen(s);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, []);

  // A finger or mouse down: the arrow and the hand step aside (the child is doing it).
  useEffect(() => {
    const on = () => {
      setDown(true);
      setHand(false);
    };
    const off = () => setDown(false);
    window.addEventListener('pointerdown', on, true);
    window.addEventListener('pointerup', off, true);
    window.addEventListener('pointercancel', off, true);
    return () => {
      window.removeEventListener('pointerdown', on, true);
      window.removeEventListener('pointerup', off, true);
      window.removeEventListener('pointercancel', off, true);
    };
  }, []);

  // The hand: shortly after each new move, and again after a while of nothing.
  const key = seen?.key ?? null;
  useEffect(() => {
    setHand(false);
    if (key === null) return;
    let id = window.setTimeout(() => setHand(true), FIRST);
    const touched = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => setHand(true), AGAIN);
    };
    window.addEventListener('pointerdown', touched, true);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('pointerdown', touched, true);
    };
  }, [key]);

  if (!seen) return null;
  // No room above it (the top of the screen, or the question card just above)? The arrow points up from below.
  const tall = Math.min(90, Math.max(56, Math.min(window.innerWidth, window.innerHeight) * 0.1)) + 20;
  const card = document.querySelector('.sci .cp__say')?.getBoundingClientRect();
  const hitsCard = !!card && seen.box.x > card.left - 30 && seen.box.x < card.right + 30 && seen.box.top - tall < card.bottom + 16;
  const below = seen.box.top < tall + 20 || hitsCard;
  const arrow = (
    <svg
      className={below ? 'sg__arrow is-below' : 'sg__arrow'}
      style={{ left: seen.box.x, top: below ? seen.box.bottom : seen.box.top }}
      viewBox="-20 -18 40 40"
      aria-hidden
    >
      <path d="M0 18 L-15 -2 L-6 -2 L-6 -16 L6 -16 L6 -2 L15 -2 Z" />
    </svg>
  );
  return (
    <>
      {!down && arrow}
      {hand && <GhostHand from={seen.from} to={seen.to ?? seen.from} carry={seen.art ? carryPic(seen.art) : undefined} />}
    </>
  );
}

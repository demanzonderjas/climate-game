/**
 * The secret that switches the testing tools on in a built app: on the parents box, top left, bottom left,
 * bottom right and top left again, within a few seconds (the top right holds the close button). A grown-up
 * who knows it finds it at once; a child poking around does not stumble on it by tapping one thing over and over.
 */

export type Corner = 'tl' | 'tr' | 'br' | 'bl';

/** The order the corners have to be tapped in. */
export const MAGIC: readonly Corner[] = ['tl', 'bl', 'br', 'tl'];
/** All four taps within this many milliseconds. */
export const MAGIC_MS = 5000;

/** Which corner of a box a tap is in (within `reach` px of both edges), or null for anywhere else. */
export function cornerOf(x: number, y: number, box: { left: number; top: number; width: number; height: number }, reach = 56): Corner | null {
  const left = x - box.left <= reach;
  const right = box.left + box.width - x <= reach;
  const top = y - box.top <= reach;
  const bottom = box.top + box.height - y <= reach;
  if (top && left) return 'tl';
  if (top && right) return 'tr';
  if (bottom && right) return 'br';
  if (bottom && left) return 'bl';
  return null;
}

/** A tap so far: the corners in a row that match the start of MAGIC, and when the first was. */
export type MagicState = { got: number; since: number };

/**
 * One tap on the box. Returns the new state and whether the combination is complete. A wrong tap starts
 * over (and counts as a first tap if it is the top left).
 */
export function magicTap(st: MagicState, corner: Corner | null, now: number): { st: MagicState; done: boolean } {
  const fresh = (c: Corner | null) => ({ st: c === MAGIC[0] ? { got: 1, since: now } : { got: 0, since: now }, done: false });
  if (st.got > 0 && now - st.since > MAGIC_MS) return fresh(corner);
  if (corner !== MAGIC[st.got]) return fresh(corner);
  const got = st.got + 1;
  if (got === MAGIC.length) return { st: { got: 0, since: now }, done: true };
  return { st: { got, since: st.got === 0 ? now : st.since }, done: false };
}

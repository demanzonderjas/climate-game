/**
 * The wheelbarrow in your hands is pushed, not carried: it stands on the ground in front of you. Walking sideways
 * you see it from the side, walking up from behind (handles in your hands, the tray ahead of you, behind your back),
 * walking down from the front (wheel first, in front of your legs).
 *
 * Where it goes, in the space things are held in: from the hands, 21 above the feet, at 0.68 of the size
 * (doll.ts; seen from the back the hands sit 15 to the side, so that is taken back here).
 */
export type BarrowView = { art: (art: string) => string; x: number; y: number; h: number; side: boolean };

const K = 1 / 0.68;

export function barrowView(facing: 'up' | 'down' | 'side', moving: boolean, time: number): BarrowView {
  const roll = moving ? Math.sin(time * 14) * 0.8 : 0;
  if (facing === 'side') return { art: (a) => a, x: 27 * K, y: (28 + roll) * K, h: 62 * K, side: true };
  if (facing === 'up') return { art: (a) => `${a}-achter`, x: -15 * K, y: (-46 + roll) * K, h: 48 * K, side: false };
  return { art: (a) => `${a}-voor`, x: 0, y: (34 + roll) * K, h: 46 * K, side: false };
}

/** The pictures to load with 'kruiwagen' (and 'kruiwagen-vol'). */
export const BARROW_VIEWS = ['kruiwagen-achter', 'kruiwagen-voor'];

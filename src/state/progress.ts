import type { GameId } from '../games/types';

export type Progress = {
  stars: Partial<Record<GameId, number>>;
  sound: boolean;
};

const KEY = 'klimaatkanjers.progress.v1';
const EMPTY: Progress = { stars: {}, sound: true };

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const data = JSON.parse(raw) as Partial<Progress>;
    return { stars: data.stars ?? {}, sound: data.sound ?? true };
  } catch {
    return EMPTY;
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Storage can be unavailable (private mode); the app still works without it.
  }
}

export function totalStars(progress: Progress): number {
  return Object.values(progress.stars).reduce((sum, n) => sum + (n ?? 0), 0);
}

/** Star totals at which each rank starts (names: `ranks` in the language files, art: rank-<n>). */
export const RANKS = [0, 4, 9, 15, 21];

export function rankIndex(total: number): number {
  let index = 0;
  RANKS.forEach((at, i) => {
    if (total >= at) index = i;
  });
  return index;
}

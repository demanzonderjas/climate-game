import { useCallback, useEffect, useRef } from 'react';

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Three numbers to pick from, in order, `step` apart: the right one and two near it. Where the right
 * one stands differs each time (it is not always the middle one), and none is below `min`.
 */
export function nearby(answer: number, step = 1, min = 1): number[] {
  let first = answer - step * Math.floor(Math.random() * 3);
  while (first < min) first += step;
  return [first, first + step, first + 2 * step];
}

export function lerp(from: number, to: number, p: number): number {
  return from + (to - from) * Math.min(1, Math.max(0, p));
}

/** setTimeout that is cleaned up automatically when the component unmounts. */
export function useTimers() {
  const ids = useRef<number[]>([]);
  useEffect(() => {
    const list = ids.current;
    return () => list.forEach((id) => clearTimeout(id));
  }, []);
  return useCallback((fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  }, []);
}

export type Stars = 0 | 1 | 2 | 3;

/** Converts a score into stars using thresholds for 1, 2 and 3 stars. */
export function starsFor(score: number, thresholds: [number, number, number]): Stars {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}

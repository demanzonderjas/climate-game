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

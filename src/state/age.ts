import { scoped } from './profiles';

// How old the player is. The game asks it once per player (src/screens/Age.tsx) and makes its sums, its
// word games and its timers fit: a child of six gets small sums in pictures and short words, a child of
// ten gets times tables and long words from the first visit. Everything that depends on age goes through
// the helpers at the bottom of this file, so it is easy to see (and change) what age does.

export const AGE_KEY = 'klimaatkanjers.age';
/** The ages to pick from. Younger children pick the first, older ones the last. */
export const AGES = [6, 7, 8, 9, 10] as const;
/** Used while a player has not said how old they are. */
const UNKNOWN = 7;

let known: { key: string; age: number | null } | null = null;

/** The age a player picked, or null when they were never asked. */
export function ageOf(player?: string): number | null {
  const key = scoped(AGE_KEY, player);
  if (known?.key === key) return known.age;
  let age: number | null = null;
  try {
    const n = Number(localStorage.getItem(key));
    if (Number.isFinite(n) && n >= AGES[0] && n <= AGES[AGES.length - 1]) age = Math.round(n);
  } catch {
    // No storage: the game asks again next time.
  }
  known = { key, age };
  return age;
}

export function saveAge(age: number, player?: string) {
  const key = scoped(AGE_KEY, player);
  known = { key, age };
  try {
    localStorage.setItem(key, String(age));
  } catch {
    // Without storage the answer lasts until the app closes.
  }
}

/** How far along the player is: 0 for six years old, up to 4 for ten. */
export const grade = () => (ageOf() ?? UNKNOWN) - AGES[0];

/** The youngest players: six and seven. */
export const young = () => grade() <= 1;

/**
 * How big a word game is on a visit. Every game grows with the visits to its building (`plays`); age
 * shifts that: at six it grows half as fast and stops early, from eight on it starts further along.
 */
export function skill(plays: number): number {
  switch (grade()) {
    case 0:
      return Math.min(2, Math.floor(plays / 2));
    case 1:
      return plays;
    case 2:
      return plays + 1;
    case 3:
      return plays + 3;
    default:
      return plays + 6;
  }
}

/** How much longer the youngest get for things that run against a clock (1 is the usual time). */
export const patience = () => [1.5, 1.25, 1, 1, 1][grade()] ?? 1;

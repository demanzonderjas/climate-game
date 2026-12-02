import { useEffect } from 'react';
import { scoped } from '../state/profiles';
import type { Strings } from '../i18n';
import { shuffle } from '../lib/util';
import type { Topic } from './rooms';

// What every game inside a building shares (see House.tsx): what it gets from the house, and the
// memory of what the child already saw, so words and questions come back only after all others.

export type H = Strings['world']['houses'];
/** What every game gets: Bo's speech bubble, and the call for when the game is over. */
export type Game = {
  h: H;
  /** What this building is about; without topics, everything goes. */
  topics?: Topic[];
  tell: (text: string, mood?: 'good' | 'wrong') => void;
  finish: (score: number, of: number) => void;
  /** How far along the game is: it gets a bit bigger with every visit, sooner for older children (see `skill` in state/age.ts). */
  plays: number;
};

// ---------- what was seen before ----------

const SEEN_KEY = 'klimaatkanjers.houses.seen';
type Seen = Record<string, string[]>;
function loadSeen(): Seen {
  try {
    return JSON.parse(localStorage.getItem(scoped(SEEN_KEY)) ?? '{}') as Seen;
  } catch {
    return {};
  }
}

/** A fresh start: nothing was seen before. */
export function forgetSeen() {
  try {
    localStorage.removeItem(scoped(SEEN_KEY));
  } catch {
    // Nothing to forget.
  }
}

/**
 * Remembers that these were shown. `reset`: the part of the pool that had all been seen, which starts
 * over (other buildings use other parts of the same pool). Doing it twice changes nothing.
 */
export type Note = { bucket: string; ids: string[]; reset: string[] };
function remember(notes: Note[]) {
  const seen = loadSeen();
  for (const { bucket, ids, reset } of notes) {
    const gone = new Set(reset);
    seen[bucket] = [...new Set([...(seen[bucket] ?? []).filter((id) => !gone.has(id)), ...ids])];
  }
  try {
    localStorage.setItem(scoped(SEEN_KEY), JSON.stringify(seen));
  } catch {
    // Without storage the games are still random, just without the memory.
  }
}

/**
 * Picks `n` things from a pool, the ones not seen before first. Once the whole pool has been
 * seen it starts over, the leftovers first. `bucket` names the pool; `id` tells things apart.
 * It only reads: what it picked goes into `notes`, which `useRemember` saves once the game shows.
 */
export function draw<T>(notes: Note[], bucket: string, pool: readonly T[], n: number, id: (thing: T) => string): T[] {
  const before = new Set(loadSeen()[bucket] ?? []);
  let fresh = shuffle(pool.filter((thing) => !before.has(id(thing))));
  const over = fresh.length < n;
  if (over) fresh = [...fresh, ...shuffle(pool.filter((thing) => before.has(id(thing))))];
  const out = fresh.slice(0, n);
  notes.push({ bucket, ids: out.map(id), reset: over ? pool.map(id) : [] });
  return out;
}

/** Only what is about one of the topics (all of it without topics, or if that would leave too little). */
export function about<T extends { topic: Topic }>(pool: readonly T[], topics: Topic[] | undefined, least: number): readonly T[] {
  const some = topics ? pool.filter((thing) => topics.includes(thing.topic)) : pool;
  return some.length >= least ? some : pool;
}

/** Saves what a game picked. (Not while picking: in development React works out a memo twice.) */
export function useRemember(notes: Note[]) {
  useEffect(() => remember(notes), [notes]);
}

// Players on one device: brothers and sisters each have their own character and their own game.
// Every game save is stored under its player's id (see `scoped`); the language stays shared.

import { forgetHalfway } from './halfway';

const LIST_KEY = 'klimaatkanjers.players';
/** Which player is playing; kept for this visit only, so the next launch asks again. */
const ACTIVE_KEY = 'klimaatkanjers.player';

/** Saves that belong to one player. Before there were players they were stored without an id. */
export const PLAYER_KEYS = ['klimaatkanjers.world.v5', 'klimaatkanjers.look.v1', 'klimaatkanjers.houses.seen', 'klimaatkanjers.age'];

export const MAX_PLAYERS = 6;

type List = { ids: string[]; next: number };

function read(): List {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    if (raw) return JSON.parse(raw) as List;
  } catch {
    // No storage: nobody saved yet.
  }
  return migrate();
}

function write(list: List) {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    // Without storage the players last until the app closes.
  }
}

/** A game saved before there were players becomes the first player, so nothing is lost. */
function migrate(): List {
  const list: List = { ids: [], next: 1 };
  try {
    if (PLAYER_KEYS.some((key) => localStorage.getItem(key) !== null)) {
      const id = 'p1';
      for (const key of PLAYER_KEYS) {
        const value = localStorage.getItem(key);
        if (value === null) continue;
        localStorage.setItem(`${key}#${id}`, value);
        localStorage.removeItem(key);
      }
      list.ids.push(id);
      list.next = 2;
    }
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    // Blocked storage: start without players.
  }
  return list;
}

let active: string | null = (() => {
  try {
    return sessionStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
})();

export function players(): string[] {
  return read().ids;
}

/** The player whose game is open, if one was chosen in this visit (and still exists). */
export function activePlayer(): string | null {
  return active && players().includes(active) ? active : null;
}

export function choosePlayer(id: string | null) {
  if (id !== active) forgetHalfway();
  active = id;
  try {
    if (id) sessionStorage.setItem(ACTIVE_KEY, id);
    else sessionStorage.removeItem(ACTIVE_KEY);
  } catch {
    // Without storage the choice lasts until the page reloads.
  }
}

export function addPlayer(): string {
  const list = read();
  const id = `p${list.next}`;
  write({ ids: [...list.ids, id], next: list.next + 1 });
  return id;
}

/** Removes a player and everything they saved. */
export function removePlayer(id: string) {
  const list = read();
  write({ ...list, ids: list.ids.filter((other) => other !== id) });
  try {
    for (const key of PLAYER_KEYS) localStorage.removeItem(`${key}#${id}`);
  } catch {
    // Nothing to remove.
  }
  if (active === id) choosePlayer(null);
}

/** The storage key of one of a player's saves: the active player's, unless another is named. */
export function scoped(key: string, id: string | null = active): string {
  return id ? `${key}#${id}` : key;
}

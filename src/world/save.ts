import { scoped } from '../state/profiles';
import type { Save } from './engine';
import { ISLES } from './isles';
import * as M from './map';

// The game's save: how it is kept in storage, and how a save from an older version of the game is brought
// up to date.
//
// While the game runs, an island is known by its place in the row (0 is Kanjereiland, then ISLES in order),
// as the engine counts them. In storage every island is known by its id ('kanjer', 'stad', 'water'...),
// so islands can be added or moved in the row without a save ending up on the wrong island.
//
// Saves carry a version, `v`. Each change to what is kept gets the next number and a step in MIGRATIONS
// that turns the version before it into this one. A step that is out stays as it is: add a new one.

const KEY = 'klimaatkanjers.world.v5';

/** The version of the save this game writes. */
export const SAVE_V = 3;

/** The island at each place in the running game: 0 is Kanjereiland, then the order of ISLES. */
export const PLACES: readonly string[] = ['kanjer', ...ISLES.map((d) => d.id)];

/** A save as it is in storage, any version: plain JSON. */
type Raw = Record<string, unknown>;
type Deed = string;
type Homes = Record<string, [number, number]>;
type Placed = { isle?: unknown };

/** `<place>:<rest>` with the place changed by `to` (a deed, an animal's home); null when it has no place any more. */
const rekey = (key: string, to: (place: string) => string | null): string | null => {
  const at = key.indexOf(':');
  if (at < 0) return key;
  const place = to(key.slice(0, at));
  return place === null ? null : `${place}${key.slice(at)}`;
};
const rekeyAll = (s: Raw, to: (place: string) => string | null) => {
  if (Array.isArray(s.deeds)) s.deeds = (s.deeds as Deed[]).map((d) => rekey(d, to)).filter((d): d is string => d !== null);
  if (s.homes && typeof s.homes === 'object') {
    const homes: Homes = {};
    for (const [k, v] of Object.entries(s.homes as Homes)) {
      const key = rekey(k, to);
      if (key !== null) homes[key] = v;
    }
    s.homes = homes;
  }
};

/** The row of islands as version 2 knew it, by place. Fixed: it is history, whatever ISLES becomes. */
const ROW_2 = ['kanjer', 'stad', 'boer', 'ijs', 'water', 'koraal'];

/** Step k turns version k + 1 into version k + 2. */
const MIGRATIONS: ((s: Raw) => void)[] = [
  // 1 → 2: Waterland came in at place 4, before the Koraalzee: everything kept by place from 4 on moves one
  // place along. (Animals' homes were left out of this when it was first written; they move now too.)
  (s) => {
    const moved = (place: number) => (place >= 4 ? place + 1 : place);
    if (typeof s.at === 'number') s.at = moved(s.at);
    if (Array.isArray(s.gifts)) s.gifts = (s.gifts as Placed[]).map((g) => (typeof g.isle === 'number' ? { ...g, isle: moved(g.isle) } : g));
    if (Array.isArray(s.dropped)) s.dropped = (s.dropped as Placed[]).map((d) => (typeof d.isle === 'number' ? { ...d, isle: moved(d.isle) } : d));
    rekeyAll(s, (place) => (/^\d+$/.test(place) ? String(moved(Number(place))) : place));
  },
  // 2 → 3: islands are kept by id instead of by place. (A flower without an island is on Kanjereiland.)
  (s) => {
    const id = (place: unknown) => ROW_2[typeof place === 'number' ? place : 0] ?? null;
    s.at = id(s.at) ?? 'kanjer';
    if (Array.isArray(s.gifts)) s.gifts = (s.gifts as Placed[]).map((g) => ({ ...g, isle: id(g.isle) })).filter((g) => g.isle !== null);
    if (Array.isArray(s.dropped)) s.dropped = (s.dropped as Placed[]).map((d) => ({ ...d, isle: id(d.isle) })).filter((d) => d.isle !== null);
    rekeyAll(s, (place) => (/^\d+$/.test(place) ? id(Number(place)) : place));
    delete s.row;
  },
];

/** Which version a stored save is: `v` since version 3; before that `row` (2), or nothing at all (1). */
function versionOf(s: Raw): number {
  if (typeof s.v === 'number') return s.v;
  return typeof s.row === 'number' && s.row >= 2 ? 2 : 1;
}

/** Brings a stored save of any version up to SAVE_V. */
export function migrate(raw: Raw): Raw {
  const s: Raw = structuredClone(raw);
  for (let v = versionOf(s); v < SAVE_V; v++) MIGRATIONS[v - 1](s);
  s.v = SAVE_V;
  return s;
}

/** The running game's save from a stored one of this version: ids become places; whatever is on an island that is gone, goes. */
export function fromStored(raw: Raw): Save {
  const place = (id: unknown) => (typeof id === 'string' ? PLACES.indexOf(id) : -1);
  const s: Raw = { ...raw };
  s.at = Math.max(0, place(s.at));
  if (Array.isArray(s.gifts)) s.gifts = (s.gifts as Placed[]).map((g) => ({ ...g, isle: place(g.isle) })).filter((g) => g.isle >= 0);
  if (Array.isArray(s.dropped)) s.dropped = (s.dropped as Placed[]).map((d) => ({ ...d, isle: place(d.isle) })).filter((d) => d.isle >= 0);
  rekeyAll(s, (id) => {
    const p = PLACES.indexOf(id);
    return p < 0 ? null : String(p);
  });
  delete s.v;
  // Anything missing, or of the wrong kind (a broken save), is as in a new game.
  const fresh = freshSave();
  const out = { ...fresh } as Record<string, unknown>;
  for (const [k, v] of Object.entries(s)) {
    const want = (fresh as Record<string, unknown>)[k];
    const fits = want === undefined || want === null || (Array.isArray(want) ? Array.isArray(v) : typeof v === typeof want && v !== null);
    if (fits) out[k] = v;
  }
  return out as Save;
}

/** The save as it goes into storage: places become ids. */
export function toStored(s: Save): Raw {
  const id = (place: number | undefined) => PLACES[place ?? 0] ?? 'kanjer';
  const out: Raw = {
    v: SAVE_V,
    ...s,
    at: id(s.at),
    gifts: s.gifts.map((g) => ({ ...g, isle: id(g.isle) })),
    dropped: (s.dropped ?? []).map((d) => ({ ...d, isle: id(d.isle) })),
  };
  rekeyAll(out, (place) => (/^\d+$/.test(place) ? id(Number(place)) : place));
  return out;
}

export function freshSave(): Save {
  return {
    started: false, at: 0, isles: {}, x: M.START.x, y: M.START.y, carry: null, picked: [], sorted: [], strays: [], strayNo: 0,
    spots: M.SPOTS.map(() => 0), mills: M.MILLS.map(() => 0),
    tools: false, lever: 0, factoryOff: false, animals: [], names: {},
    points: 1, toldPoints: false, owned: [], gifts: [], found: [], wild: [], houses: M.HOUSES.map(() => 0), rooms: {},
    dropped: [{ carry: { kind: 'can', empty: true }, x: M.CAN.x, y: M.CAN.y, isle: 0 }],
  };
}

/** Kanjereiland's shovel and watering can are real things: a save from before that gets them back. */
function treeTools(s: Save) {
  const has = (kind: 'shovel' | 'can') => s.carry?.kind === kind || (s.dropped ?? []).some((d) => d.isle === 0 && d.carry.kind === kind);
  s.dropped ??= [];
  if (!has('can')) s.dropped.push({ carry: { kind: 'can', empty: true }, x: M.CAN.x, y: M.CAN.y, isle: 0 });
  if (s.tools && !has('shovel')) {
    const sam = M.NPCS.find((n) => n.id === 'sam')!;
    s.dropped.push({ carry: { kind: 'shovel' }, x: sam.x + 40, y: sam.y + 20, isle: 0 });
  }
}

/** The active player's save, brought up to date; a new game when there is none (or it cannot be read). */
export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(scoped(KEY));
    if (raw) {
      const kept = JSON.parse(raw) as unknown;
      if (kept && typeof kept === 'object' && !Array.isArray(kept)) {
        const s = fromStored(migrate(kept as Raw));
        treeTools(s);
        return s;
      }
    }
  } catch {
    // Broken or blocked storage: just start a new game.
  }
  return freshSave();
}

/** Keeps the active player's save. */
export function writeSave(s: Save) {
  try {
    localStorage.setItem(scoped(KEY), JSON.stringify(toStored(s)));
  } catch {
    // Without storage the game still works; it just starts over next time.
  }
}

import { LOOKS, type Look } from '../draw';
import type { P } from '../geo';
import { BOER } from '../isles/boer';
import { IJS } from '../isles/ijs';
import { STAD } from '../isles/stad';
import { WATER } from '../isles/water';
import type { Npc } from '../isles/types';
import type { MapPart } from './places';

// What job telling adds to the Koraalzee's map (src/world/isles/koraal.ts spreads it in): nothing that stands
// there for good. The meeting at the end of the game happens on the beach west of the pier, and is drawn by the
// layer (./ending.ts) only once it begins. The places and the people of it are here.

export const ENDING_MAP: MapPart = { props: [], npcs: [], paths: [], ponds: [] };

/** The middle of the meeting: on the beach and the grass behind it, just west of the pier. Bo stands here. */
export const MEET: P = [1190, 1930];
/** Where Kai and Lani stand, beside Bo. */
export const HOSTS: Record<'kai' | 'lani', P> = { kai: [1100, 1960], lani: [1280, 1960] };
/** Where the islanders get off the boat, and the way up the pier to the beach. */
export const LANDING: P[] = [[1470, 2150], [1400, 2140], [1400, 1990]];

/** Someone from another island who comes to the meeting: their island's id (for the names), who, and how they look. */
export type Guest = { id: string; look: Look };
/** The islanders of one island, and where they stand in the ring around Bo. `isle`: 'kanjer' or the island's id. */
export type Group = { isle: string; guests: Guest[]; at: P };

const people = (npcs: Npc[], ids: string[]): Guest[] => ids.map((id) => ({ id, look: npcs.find((n) => n.id === id)!.look }));

/**
 * The five other islands, in the order you sailed to them, in a half ring behind Bo (from the west round the
 * north to the east), so they all look out over the beach to the sea. Oma Tine is in her shop, as on every island.
 */
export const GROUPS: Group[] = [
  { isle: 'kanjer', guests: [{ id: 'sam', look: LOOKS.sam }], at: [930, 1905] },
  { isle: 'stad', guests: people(STAD.npcs, ['mo', 'juf']), at: [1000, 1810] },
  { isle: 'boer', guests: people(BOER.npcs, ['bram', 'lotte', 'ruud', 'anna']), at: [1190, 1775] },
  { isle: 'ijs', guests: people(IJS.npcs, ['noor', 'olaf']), at: [1380, 1810] },
  { isle: 'water', guests: people(WATER.npcs, ['jet', 'sami', 'koos']), at: [1460, 1905] },
];

/** How far apart the people of one group stand. */
export const GAP = 46;

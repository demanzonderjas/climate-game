// The streams of the bottle's maze (BottleTrail.tsx), apart from the screen so they can be tested.

export type End = 'palms' | 'rocks' | 'well';
/** A place on the map (in the picture's units, 100 × 75): where the streams meet, or where one starts. */
export type Node = { id: string; x: number; y: number; parent?: string; end?: End | 'drain' | 'bin'; right?: boolean; from?: number };

/** The streams, from the sea up. `right`: on the bottle's way. `from`: only from this grade on. */
const NODES: Node[] = [
  { id: 'sea', x: 50, y: 63 },
  { id: 'mouth', x: 50, y: 56, parent: 'sea', right: true },
  { id: 'a', x: 49, y: 46, parent: 'mouth', right: true },
  { id: 'b', x: 33, y: 39, parent: 'a' },
  { id: 'b1', x: 17, y: 30, parent: 'b', end: 'palms' },
  { id: 'b2', x: 30, y: 24, parent: 'b', from: 2 },
  { id: 'b2a', x: 20, y: 13, parent: 'b2', end: 'rocks' },
  { id: 'b2b', x: 38, y: 13, parent: 'b2', end: 'well' },
  { id: 'c', x: 64, y: 38, parent: 'a', right: true },
  { id: 'c1', x: 84, y: 31, parent: 'c', end: 'rocks' },
  { id: 'd', x: 60, y: 25, parent: 'c', right: true },
  { id: 'd1', x: 50, y: 12, parent: 'd', end: 'palms', from: 2 },
  { id: 'drain', x: 69, y: 15, parent: 'd', end: 'drain', right: true },
  { id: 'bin', x: 82, y: 9, parent: 'drain', end: 'bin', right: true },
];

export const byId = (list: Node[], id: string) => list.find((n) => n.id === id)!;

/** The streams for a child of this grade. A fork that is left out takes everything above it along. */
export function trailNodes(grade: number): Node[] {
  const kept: Node[] = [];
  // Parents stand before their children in the list.
  for (const n of NODES) if ((n.from ?? 0) <= grade && (!n.parent || kept.some((k) => k.id === n.parent))) kept.push(n);
  return kept;
}

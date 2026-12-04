// What comes out of Oma Tine's surprise package: a plain rule, without the engine.

/** What the package may hold, and what the player already has. */
export type SurpriseDraw<P extends string> = {
  /** The special plants of the island the package is bought on. */
  local: readonly P[];
  /** Every special plant the package may hold there (the local ones among them). */
  pool: readonly P[];
  /** Special plants the player has found before. */
  found: readonly string[];
  /** Clothes that may come out instead: not owned yet, sold here, not too dear. */
  clothes: readonly string[];
  /** How likely clothes come out, when there are any. */
  clothesChance: number;
  /** How likely a plant is one of this island's, while there are still ones to find. */
  here: number;
};

export type SurprisePick<P extends string> = { kind: 'plant'; art: P } | { kind: 'clothes'; id: string };

/**
 * Picks what is in the package. A plant the player has not found yet always comes before one they
 * have, and this island's own new plants come first most of the time, so every island's shop brings
 * something new; the plants of earlier islands still turn up too. Once all are found, any of them.
 */
export function pickSurprise<P extends string>(d: SurpriseDraw<P>, rand: () => number = Math.random): SurprisePick<P> {
  const any = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
  if (d.clothes.length > 0 && rand() < d.clothesChance) return { kind: 'clothes', id: any(d.clothes) };
  const isNew = (art: P) => !d.found.includes(art);
  const localNew = d.local.filter(isNew);
  const anyNew = d.pool.filter(isNew);
  if (localNew.length > 0 && (rand() < d.here || anyNew.length === localNew.length)) return { kind: 'plant', art: any(localNew) };
  if (anyNew.length > 0) return { kind: 'plant', art: any(anyNew.filter((art) => !localNew.includes(art))) };
  return { kind: 'plant', art: any(d.pool) };
}

import type { Engine, Hud, Place } from './engine';
import type { Strings } from '../i18n';
import type { Style } from './looks';
import type { IsleDef } from './isles/types';
import { ISLES } from './isles';

// Every island's game and its screens are loaded only when the player gets there (each is its own
// chunk in the build), so the game starts with just what Kanjereiland and the shared screens need.

/** What kind of game an island runs: 0 is Kanjereiland, every later island an IsleEngine of some kind. */
export type IsleKind = 'kanjer' | 'isle' | 'farm' | 'ice' | 'water' | 'reef';

export function kindOf(at: number): IsleKind {
  const def = ISLES[at - 1];
  return !def ? 'kanjer' : def.farm ? 'farm' : def.ice ? 'ice' : def.water ? 'water' : def.reef ? 'reef' : 'isle';
}

/** The screens each island's own screen module answers for (World opens that module only for these). */
export const ISLE_PANELS: Partial<Record<IsleKind, ReadonlySet<string>>> = {
  farm: new Set(['market', 'compost', 'hotel', 'truck', 'slagerij', 'slakken', 'melken', 'kaas']),
  ice: new Set(['stake', 'board', 'core', 'albedo', 'glass', 'cave', 'match', 'thennow', 'thermo', 'power', 'lake', 'logbook', 'radio', 'snowman', 'race', 'sledrun']),
  water: new Set(['pole', 'jam', 'meter', 'diary', 'water']),
  reef: new Set(['reef']),
};

/** What every engine is made with (Kanjereiland's map comes on top for the others). */
type Args = [canvas: HTMLCanvasElement, t: Strings, style: Style, onHud: (hud: Hud) => void, onPlace: (place: Place, animal?: string) => void];

/** Loads an island's game (once; later calls are instant) and starts a new one. */
export async function makeEngine(kind: IsleKind, at: number, ...[canvas, t, style, onHud, place]: Args): Promise<Engine> {
  const def = ISLES[at - 1] as IsleDef;
  switch (kind) {
    case 'kanjer':
      return new (await import('./kanjer')).KanjerEngine(canvas, t, style, onHud, place);
    case 'farm':
      return new (await import('./farm')).FarmEngine(canvas, t, style, onHud, place, def, at);
    case 'ice':
      return new (await import('./ice')).IceEngine(canvas, t, style, onHud, place, def, at);
    case 'water':
      return new (await import('./water')).WaterEngine(canvas, t, style, onHud, place, def, at);
    case 'reef':
      return new (await import('./reef')).ReefEngine(canvas, t, style, onHud, place, def, at);
    case 'isle':
      return new (await import('./isle')).IsleEngine(canvas, t, style, onHud, place, def, at);
  }
}

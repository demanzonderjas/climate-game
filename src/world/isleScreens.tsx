import type { Engine } from './engine';
import type { IsleKind } from './islands';
import { lazyNamed } from './lazyNamed';

/** What World gives an island's screen module: the island's game, which screen is open, and how to close it. */
export type IsleScreenProps = { engine: Engine; panel: string; debug: boolean; close: () => void };

// Each island's screens are their own chunk, loaded the first time one opens (or ahead of time by `preload`).
const SCREENS = {
  farm: lazyNamed(() => import('./FarmScreens'), 'FarmScreens'),
  ice: lazyNamed(() => import('./IceScreens'), 'IceScreens'),
  water: lazyNamed(() => import('./WaterlandScreens'), 'WaterlandScreens'),
  reef: lazyNamed(() => import('./ReefPanel'), 'ReefPanel'),
} satisfies Partial<Record<IsleKind, unknown>>;

/** The island's screen module, if it has one. */
export const isleScreens = (kind: IsleKind) => (kind in SCREENS ? SCREENS[kind as keyof typeof SCREENS] : undefined);

/** Starts loading an island's screens while the player walks about, so the first one opens at once. */
export const preloadScreens = (kind: IsleKind) => isleScreens(kind)?.preload();

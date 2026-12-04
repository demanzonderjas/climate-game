import './css/sr.css';
import type { ReefEngine } from './reef';
import type { IsleScreenProps } from './isleScreens';
import { ReefScreens } from './reef/Screens';

// The Koraalzee's screens (they live in reef/): loaded with the island, see islands.ts.

export function ReefPanel({ engine, debug, close }: IsleScreenProps) {
  return <ReefScreens engine={engine as ReefEngine} debug={debug} onClose={close} />;
}

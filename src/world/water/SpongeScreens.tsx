import { useMemo } from 'react';
import type { ScreenProps, Screens } from './kit';
import { SpongeFlowers } from './SpongeFlowers';
import { SpongePlan } from './SpongePlan';
import { SpongePour } from './SpongePour';
import './sponge.css';

// The learning screens of the sponge town: the pour test, tiles out and plants in (the garden planner), the wadi.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('sponge.<name>')`.

/** The pour test in the school yard (SpongePour.tsx): predict where the puddle stays, then pour and look. */
function Pour({ engine, debug, onClose }: ScreenProps) {
  const spec = useMemo(() => engine.sponge.pourSpec(), [engine]);
  return (
    <SpongePour
      spec={spec}
      debug={debug}
      onDone={(ok) => {
        engine.sponge.pourDone(ok);
        onClose();
      }}
    />
  );
}

/** The garden planner (SpongePlan.tsx): keep a path to the door and the shed, plant the rest. */
function Plan({ engine, debug, onClose }: ScreenProps) {
  const spec = useMemo(() => engine.sponge.planSpec(), [engine]);
  return (
    <SpongePlan
      spec={spec}
      debug={debug}
      onDone={(ok) => {
        engine.sponge.planDone(ok);
        onClose();
      }}
    />
  );
}

/** The flower sudoku (SpongeFlowers.tsx): set out the plants for a place before the crate is full. */
function Flowers({ engine, debug, onClose }: ScreenProps) {
  const spec = useMemo(() => engine.sponge.flowersSpec(), [engine]);
  return (
    <SpongeFlowers
      spec={spec}
      debug={debug}
      onDone={(ok) => {
        engine.sponge.flowersDone(ok);
        onClose();
      }}
    />
  );
}

export const SPONGE_SCREENS: Screens = { 'sponge.pour': Pour, 'sponge.plan': Plan, 'sponge.flowers': Flowers };

import { useMemo } from 'react';
import type { ScreenMap } from './places';
import type { ReefEngine } from './index';
import type { ReefText } from './types';
import { CoastPlant } from './CoastPlant';
import { CoastRoots } from './CoastRoots';
import { CoastMud } from './CoastMud';

// The learning screens of job kust, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.
// (The seagrass is planted in the dive view itself: see `plant` in ReefDive.tsx.)

type P = { engine: ReefEngine; rt: ReefText; close: () => void };

function Plant({ engine, rt, close }: P) {
  // What a screen shows is asked once, when it opens.
  const spec = useMemo(() => engine.coastPlantSpec(), [engine]);
  return (
    <CoastPlant
      spec={spec}
      text={rt.coast.plant}
      onDone={(ok) => {
        engine.coastPlantDone(ok);
        close();
      }}
    />
  );
}

function Roots({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.coastRootsSpec(), [engine]);
  return (
    <CoastRoots
      spec={spec}
      text={rt.coast.roots}
      onDone={(ok) => {
        engine.coastRootsDone(ok);
        close();
      }}
    />
  );
}

function Mud({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.coastMudSpec(), [engine]);
  return (
    <CoastMud
      spec={spec}
      text={rt.coast.mud}
      onDone={(ok) => {
        engine.coastMudDone(ok);
        close();
      }}
    />
  );
}

export const coastScreens: ScreenMap = {
  'coast-plant': (p) => <Plant {...p} />,
  'coast-roots': (p) => <Roots {...p} />,
  'coast-mud': (p) => <Mud {...p} />,
};

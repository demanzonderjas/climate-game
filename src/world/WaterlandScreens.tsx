import type { WaterEngine } from './water';
import type { IsleScreenProps } from './isleScreens';
import { DriftJam } from './DriftJam';
import { HeightPole } from './HeightPole';
import { Meter } from './Meter';
import { WeatherBook } from './WeatherBook';
import { WaterScreens } from './water/Screens';

// Waterland's screens: the first job's here, the later jobs' through WaterScreens (water/Screens.tsx).
// Loaded with the island, see islands.ts.

export function WaterlandScreens({ engine, panel, debug, close }: IsleScreenProps) {
  const e = engine as WaterEngine;
  switch (panel) {
    case 'pole':
      return (
        <HeightPole
          spec={e.poleSpec()}
          debug={debug}
          onDone={(ok) => {
            e.poleDone(ok);
            close();
          }}
        />
      );
    case 'jam':
      return (
        <DriftJam
          spec={e.jamSpec()}
          debug={debug}
          onDone={(ok) => {
            e.jamDone(ok);
            close();
          }}
        />
      );
    case 'meter':
      return (
        <Meter
          spec={e.meterSpec()}
          debug={debug}
          onDone={(ok) => {
            e.meterDone(ok);
            close();
          }}
        />
      );
    case 'diary':
      return (
        <WeatherBook
          spec={e.bookSpec()}
          debug={debug}
          onDone={(pages) => {
            e.bookDone(pages);
            close();
          }}
        />
      );
    case 'water':
      return <WaterScreens engine={e} debug={debug} onClose={close} />;
  }
  return null;
}

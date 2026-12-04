import { useMemo } from 'react';
import type { ReefEngine } from './index';
import type { ScreenMap } from './places';
import type { ReefText } from './types';
import { LINE, type NurseryResult } from './warm';
import { WarmBuoy } from './WarmBuoy';
import { WarmChart } from './WarmChart';
import { WarmClose } from './WarmClose';
import { WarmFit } from './WarmFit';
import { WarmLab } from './WarmLab';
import { WarmNursery } from './WarmNursery';
import { WarmShell } from './WarmShell';
import { WarmSour } from './WarmSour';

// The learning screens of job warm, kweek, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.

type P = { engine: ReefEngine; rt: ReefText; debug?: boolean; close: () => void };

/** Tells the engine how the screen ended, then closes it. */
const ender = (engine: ReefEngine, id: string, close: () => void) => (ok: boolean, order?: number[], r?: NurseryResult) => {
  engine.warmDone(id, ok, order, r);
  close();
};

function Buoy({ engine, rt, debug, close }: P) {
  const spec = useMemo(() => engine.buoySpec(), [engine]);
  return <WarmBuoy spec={spec} text={rt.warm.buoy} debug={debug} onDone={ender(engine, 'warm-buoy', close)} />;
}

function Chart({ engine, rt, debug, close }: P) {
  const spec = useMemo(() => engine.chartSpec(), [engine]);
  return <WarmChart spec={spec} text={rt.warm.chart} debug={debug} onDone={ender(engine, 'warm-chart', close)} />;
}

function Nursery({ engine, rt, debug, close }: P) {
  const spec = useMemo(() => engine.nurserySpec(), [engine]);
  return <WarmNursery spec={spec} text={rt.warm.nursery} debug={debug} onDone={ender(engine, 'warm-nursery', close)} />;
}

function Fit({ engine, rt, debug, close }: P) {
  const spec = useMemo(() => engine.fitSpec(), [engine]);
  return <WarmFit spec={spec} text={rt.warm.fit} debug={debug} onDone={ender(engine, 'warm-fit', close)} />;
}

/** Inside the lab: each experiment opens from the room, and ends back in it (engine.warmLabBack). */
function Lab({ engine, rt, debug, close }: P) {
  return (
    <WarmLab
      text={rt.warm}
      state={() => engine.warmLab()}
      onClose={close}
      experiment={(k, back) =>
        warmScreens[`warm-${k}`]({
          engine,
          rt,
          debug,
          close: () => {
            engine.warmLabBack();
            back();
          },
        })
      }
    />
  );
}

export const warmScreens: ScreenMap = {
  'warm-lab': (p) => <Lab {...p} />,
  'warm-buoy': (p) => <Buoy {...p} />,
  'warm-chart': (p) => <Chart {...p} />,
  'warm-close': ({ engine, rt, debug, close }) => <WarmClose text={rt.warm.close} line={LINE} debug={debug} onDone={ender(engine, 'warm-close', close)} />,
  'warm-sour': ({ engine, rt, debug, close }) => <WarmSour text={rt.warm.sour} debug={debug} onDone={ender(engine, 'warm-sour', close)} />,
  'warm-shell': ({ engine, rt, debug, close }) => <WarmShell text={rt.warm.shell} debug={debug} onDone={ender(engine, 'warm-shell', close)} />,
  'warm-nursery': (p) => <Nursery {...p} />,
  'warm-fit': (p) => <Fit {...p} />,
};

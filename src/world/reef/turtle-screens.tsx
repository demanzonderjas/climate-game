import { useMemo } from 'react';
import { NestCount } from './NestCount';
import type { ScreenMap } from './places';
import { TurtleLamps } from './TurtleLamps';
import { TurtleProbe } from './TurtleProbe';
import { TurtleShade } from './TurtleShade';
import { TurtleTide } from './TurtleTide';

// The learning screens of job schildpad, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.
// What a screen shows is asked from the engine once, when it opens.

type P = Parameters<ScreenMap[string]>[0];

function Tide({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.turtleTideSpec(), [engine]);
  return <TurtleTide spec={spec} text={rt.turtle.tide} onDone={(ok) => done(() => engine.turtleTideDone(ok), close)} />;
}

function Count({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.nestCountSpec(), [engine]);
  return <NestCount spec={spec} text={rt.turtle.count} onDone={(ok) => done(() => engine.nestCountDone(ok), close)} />;
}

function Probe({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.turtleProbeSpec(), [engine]);
  return <TurtleProbe spec={spec} text={rt.turtle.probe} onDone={(ok) => done(() => engine.turtleProbeDone(ok), close)} />;
}

function Shade({ engine, rt, close }: P) {
  const spec = useMemo(() => engine.turtleShadeSpec(), [engine]);
  return <TurtleShade spec={spec} text={rt.turtle.shade} onDone={(ok) => done(() => engine.turtleShadeDone(ok), close)} />;
}

function Lamps({ engine, rt, close }: P) {
  return <TurtleLamps text={rt.turtle.lamps} onDone={(ok) => done(() => engine.turtleLampsDone(ok), close)} />;
}

/** Tells the engine, then closes the screen. */
function done(tell: () => void, close: () => void) {
  tell();
  close();
}

export const turtleScreens: ScreenMap = {
  'turtle-tide': (p) => <Tide {...p} />,
  'turtle-count': (p) => <Count {...p} />,
  'turtle-probe': (p) => <Probe {...p} />,
  'turtle-shade': (p) => <Shade {...p} />,
  'turtle-lamps': (p) => <Lamps {...p} />,
};

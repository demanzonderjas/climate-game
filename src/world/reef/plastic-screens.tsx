import { BottleTrail } from './BottleTrail';
import { FoodChain } from './FoodChain';
import type { ScreenMap } from './places';
import { Sieve } from './Sieve';
import { TimeLine } from './TimeLine';

// The learning screens of jobs bron and kruimels, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.

export const plasticScreens: ScreenMap = {
  'plastic-trail': ({ engine, rt, close }) => (
    <BottleTrail
      grade={engine.plasticSpec().grade}
      text={rt.plastic.trail}
      onDone={(ok) => {
        engine.plasticTrailDone(ok);
        close();
      }}
    />
  ),
  'plastic-sieve': ({ engine, rt, close }) => (
    <Sieve
      grade={engine.plasticSpec().grade}
      text={rt.plastic.sieve}
      onDone={(ok) => {
        engine.plasticDone('sieve', ok);
        close();
      }}
    />
  ),
  'plastic-chain': ({ engine, rt, close }) => (
    <FoodChain
      grade={engine.plasticSpec().grade}
      text={rt.plastic.chain}
      onDone={(ok) => {
        engine.plasticDone('chain', ok);
        close();
      }}
    />
  ),
  'plastic-line': ({ engine, rt, close }) => (
    <TimeLine
      grade={engine.plasticSpec().grade}
      text={rt.plastic.line}
      onDone={(ok) => {
        engine.plasticDone('line', ok);
        close();
      }}
    />
  ),
};

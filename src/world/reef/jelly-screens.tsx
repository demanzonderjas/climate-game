import { useState } from 'react';
import type { ScreenMap } from './places';
import type { ReefEngine } from './index';
import type { ReefText } from './types';
import { JellySwim } from './JellySwim';

// The screens of job kwal, by the screen id the layer opens with `openScreen(id)`. Screens.tsx shows them.
// 'jelly-swim': the open game "Jellyfish or bag?" (JellySwim.tsx), opened from the post on the turtle beach.

function Swim({ engine, rt, debug, close }: { engine: ReefEngine; rt: ReefText; debug?: boolean; close: () => void }) {
  // What the game starts from is asked once, when it opens.
  const [spec] = useState(() => engine.jellySpec());
  return (
    <JellySwim
      spec={spec}
      text={rt.jelly}
      debug={debug}
      onSwum={(r) => engine.jellyDone(r)}
      onClose={() => {
        engine.jellyClose();
        close();
      }}
    />
  );
}

export const jellyScreens: ScreenMap = {
  'jelly-swim': (p) => <Swim {...p} />,
};

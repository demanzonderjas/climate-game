import { useMemo } from 'react';
import { EndBoard } from './EndBoard';
import type { ScreenMap } from './places';

// The learning screens of job telling, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.

export const endingScreens: ScreenMap = {
  'ending-board': function Board({ engine, rt, close }) {
    // What the board shows is asked once when it opens.
    const spec = useMemo(() => engine.endingBoardSpec(), [engine]);
    return (
      <EndBoard
        spec={spec}
        text={rt.ending}
        onDone={(ok) => {
          engine.endingBoardDone(ok);
          close();
        }}
      />
    );
  },
};

import { useMemo } from 'react';
import { ClearFilter } from './ClearFilter';
import type { ScreenMap } from './places';

// The learning screens of job water, by the screen id the layer opens with `openScreen(id)`.
// Screens.tsx shows them. Each gets the engine, the island's reef texts and `close`.

function FilterTest({ engine, rt, close }: Parameters<ScreenMap[string]>[0]) {
  // What the screen shows is asked once when it opens.
  const spec = useMemo(() => engine.clearTestSpec(), [engine]);
  return (
    <ClearFilter
      text={rt.clear.test}
      grade={spec.grade}
      onDone={(ok) => {
        engine.clearTestDone(ok);
        close();
      }}
    />
  );
}

export const clearScreens: ScreenMap = {
  'clear-test': (p) => <FilterTest {...p} />,
};

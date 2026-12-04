import { useEffect, useMemo } from 'react';
import { useT } from '../../i18n';
import { isles as NL } from '../../i18n/nl-isles';
import type { DiveSpec } from './base';
import { CutFree } from './CutFree';
import type { CutSpec, ScaleSpec } from './nets';
import type { ReefEngine } from './index';
import { NetScale } from './NetScale';
import { ReefDive } from './ReefDive';
import { plasticScreens } from './plastic-screens';
import { clearScreens } from './clear-screens';
import { warmScreens } from './warm-screens';
import { coastScreens } from './coast-screens';
import { turtleScreens } from './turtle-screens';
import { jellyScreens } from './jelly-screens';
import { endingScreens } from './ending-screens';
import type { ScreenMap } from './places';

/** The screens of the later jobs, each part's by its own ids. */
const PARTS: ScreenMap = { ...plasticScreens, ...clearScreens, ...warmScreens, ...coastScreens, ...turtleScreens, ...jellyScreens, ...endingScreens };

// The learning screens of the Koraalzee: the engine says which one is open (`screenId`).

type Props = { engine: ReefEngine; debug?: boolean; onClose: () => void };

export function ReefScreens({ engine, debug, onClose }: Props) {
  const t = useT();
  const rt = t.isles.koraal?.reef ?? NL.koraal.reef!;
  const id = engine.screenId();
  // What a screen shows is asked once when it opens: the screen keeps it while you play.
  const spec = useMemo<{ dive?: DiveSpec; cut?: CutSpec; scale?: ScaleSpec }>(
    () => (id === 'dive' ? { dive: engine.diveSpec() } : id === 'cut' ? { cut: engine.cutSpec() } : id === 'scale' ? { scale: engine.scaleSpec() } : {}),
    [engine, id],
  );
  const Part = PARTS[id];
  useEffect(() => {
    if (id !== 'dive' && id !== 'cut' && id !== 'scale' && !PARTS[id]) onClose();
  }, [id, onClose]);
  if (Part) return <Part key={id} engine={engine} rt={rt} debug={debug} close={onClose} />;
  if (spec.dive) {
    return (
      <ReefDive
        spec={spec.dive}
        text={rt.dive}
        cut={rt.cut}
        creatures={rt.creatures}
        debug={debug}
        onDone={(r) => {
          engine.diveDone(r);
          onClose();
        }}
      />
    );
  }
  if (spec.cut) {
    return (
      <CutFree
        spec={spec.cut}
        text={rt.cut}
        onDone={(ok) => {
          engine.cutDone(ok);
          onClose();
        }}
      />
    );
  }
  if (spec.scale) {
    return (
      <NetScale
        spec={spec.scale}
        text={rt.scale}
        onDone={(ok) => {
          engine.scaleDone(ok);
          onClose();
        }}
      />
    );
  }
  return null;
}

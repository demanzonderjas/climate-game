import type { IceEngine } from './ice';
import type { IsleScreenProps } from './isleScreens';
import { Albedo } from './Albedo';
import { Board } from './Board';
import { BuildSnowman } from './BuildSnowman';
import { Glass } from './Glass';
import { IceCave } from './IceCave';
import { IceCore } from './IceCore';
import { LakeIce } from './LakeIce';
import { Logbook } from './Logbook';
import { Match } from './Match';
import { Power } from './Power';
import { Race } from './Race';
import { Radio } from './Radio';
import { SledRun } from './SledRun';
import { StakeRead } from './StakeRead';
import { ThenNow } from './ThenNow';
import { Thermo } from './Thermo';

// IJseiland's screens (the research camp, the race, the sled run): loaded with the island, see islands.ts.

export function IceScreens({ engine, panel, debug, close }: IsleScreenProps) {
  const e = engine as IceEngine;
  /** The usual ending: the camp takes the answer, the screen closes. */
  const done =
    <A,>(take: (a: A) => void) =>
    (a: A) => {
      take(a);
      close();
    };
  switch (panel) {
    case 'stake': {
      const spec = e.stakeSpec();
      return spec ? <StakeRead spec={spec} debug={debug} onDone={done((r) => e.stakeDone(r))} /> : null;
    }
    case 'board':
      return <Board spec={e.boardSpec()} debug={debug} onDone={done((r) => e.boardDone(r))} />;
    case 'core':
      return <IceCore spec={e.coreSpec()} debug={debug} onDone={done((r) => e.coreDone(r))} />;
    case 'albedo':
      return <Albedo spec={e.albedoSpec()} debug={debug} onDone={done((r) => e.albedoDone(r))} />;
    case 'glass':
      return <Glass spec={e.glassSpec()} debug={debug} onDone={done((r) => e.glassDone(r))} />;
    case 'cave':
      return <IceCave spec={e.caveSpec()} debug={debug} onDone={done((r) => e.caveDone(r))} />;
    case 'match':
      return <Match spec={e.matchSpec()} debug={debug} onDone={done((r) => e.matchDone(r))} />;
    case 'thennow':
      return <ThenNow spec={e.photoSpec()} debug={debug} onDone={done((r) => e.photoDone(r))} />;
    case 'thermo':
      return <Thermo onDone={close} />;
    case 'power':
      return <Power spec={e.powerSpec()} onDone={close} />;
    case 'lake':
      return <LakeIce spec={e.lakeSpec()} debug={debug} onDone={done((r) => e.lakeDone(r))} />;
    case 'logbook':
      return <Logbook spec={e.logbookSpec()} debug={debug} onDone={done((r) => e.logbookDone(r))} />;
    case 'radio':
      return <Radio spec={e.radioSpec()} debug={debug} onCall={(calls) => e.radioDone(calls)} onDone={done((r) => e.radioDone(r))} />;
    case 'snowman':
      return <BuildSnowman spec={e.snowmanSpec()} debug={debug} onDone={done((r) => e.snowmanDone(r))} />;
    case 'race':
      return <Race {...e.raceSpec()} debug={debug} onDone={done((r) => e.raceDone(r))} />;
    case 'sledrun':
      return <SledRun {...e.runSpec()} debug={debug} onDone={done((r) => e.runDone(r))} />;
  }
  return null;
}

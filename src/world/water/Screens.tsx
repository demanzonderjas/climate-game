import { useEffect } from 'react';
import type { ScreenProps, Screens } from './kit';
import { SPONGE_SCREENS } from './SpongeScreens';
import { RAIN_SCREENS } from './RainScreens';
import { DIKE_SCREENS } from './DikeScreens';
import { RIVER_SCREENS } from './RiverScreens';
import { DUNE_SCREENS } from './DuneScreens';
import { HEAT_SCREENS } from './HeatScreens';
import { DROUGHT_SCREENS } from './DroughtScreens';
import { DRILL_SCREENS } from './DrillScreens';
import { JUMP_SCREENS } from './JumpScreens';

// The learning screens of Waterland's later jobs: the engine says which one is open (`screenId`).

const ALL: Screens = { ...SPONGE_SCREENS, ...RAIN_SCREENS, ...DIKE_SCREENS, ...RIVER_SCREENS, ...DUNE_SCREENS, ...HEAT_SCREENS, ...DROUGHT_SCREENS, ...DRILL_SCREENS, ...JUMP_SCREENS };

export function WaterScreens(props: ScreenProps) {
  const Screen = ALL[props.engine.screenId()];
  const { onClose } = props;
  useEffect(() => {
    if (!Screen) onClose();
  }, [Screen, onClose]);
  return Screen ? <Screen {...props} /> : null;
}

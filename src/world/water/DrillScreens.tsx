import type { Screens } from './kit';
import { DrillPlan } from './DrillPlan';
import './drill.css';

// The learning screens of the big storm drill: the storm plan on the map, then the storm itself.
// Each one is a component that gets { engine, debug, onClose } (see ./kit.ts) and is opened by the engine with
// `openScreen('drill.<name>')`.

export const DRILL_SCREENS: Screens = { 'drill.plan': DrillPlan };

import type { DrillStep } from './drillRules';
import type { JobPartText } from './kit';

/** The texts of the big storm drill: the storm plan on the map, then the storm itself (src/i18n/water/nl-drill.ts and en-drill.ts). */
export type DrillText = JobPartText & {
  /** Jet at the dike watch house: Sami's forecast (before the plan), when the plan works, while the storm is on, and her all-clear. */
  forecast: string[];
  planned: string[];
  waiting: string[];
  over: string[];
  /** What Jet names at the end, of everything that was built before: one short sentence each. */
  helped: { channel: string; dike: string; gardens: string; barrels: string; dunes: string; weirs: string };
  /** Bo, when the bell has rung and the storm begins. */
  begun: string[];
  /** Bo at each place you look at in the storm, by measure: doors, pump, sheep, gate, weirs. */
  looks: Record<string, string[]>;
  /** The storm plan on the height map (DrillPlan.tsx). */
  plan: {
    title: string;
    back: string;
    intro: string;
    /** Sami's forecast, pinned to the map. */
    forecast: { title: string; storm: string; river: string; sea: string };
    /** The key of the map: from low to high, and water. */
    key: { low: string; high: string; water: string };
    /** Names on the map. */
    names: { sea: string; dunes: string; dike: string; river: string; mound: string; polder: string };
    /** What the measures are called, and what each switch says when it is off and on. */
    things: { gate: string; weirs: string; pump: string; sheep: string; bell: string; bags: string };
    states: { gate: [string, string]; weirs: [string, string]; pump: [string, string]; bell: [string, string] };
    /** What is said when a switch goes on or off, when the sheep or a sandbag is put somewhere. `{n}`: sandbags left on the heap. */
    set: {
      gateOn: string; gateOff: string; weirsOn: string; weirsOff: string; pumpOn: string; pumpOff: string; bellOn: string; bellOff: string;
      sheepOn: string; sheepOff: string; sheepMiss: string;
      bag: string; bagTwo: string; bagFull: string; bagMiss: string; bagBack: string; bagNone: string;
    };
    test: string;
    testing: string;
    /** What goes wrong, by fault, and (after a second miss) how to put it right. */
    faults: { gate: string; weirs: string; pump: string; sheep: string; bagsHigh: string; bagsLeft: string; bell: string };
    hints: { gate: string; weirs: string; pump: string; sheep: string; bagsHigh: string; bagsLeft: string; bell: string };
    works: string;
    done: string;
    /**
     * The first plan, step by step: a short checklist beside the map, and a bubble with an arrow on the map.
     * `notYet`: something else was tapped (`{do}`: the step to do now, from the list); `bagHigh`: a sandbag to a door that lies
     * high; `bagHint`: after two of those the low doors blink; `ready`: everything is set, test it.
     */
    guide: {
      intro: string;
      title: string;
      /** The checklist beside the map: each step in a few words. */
      list: Record<DrillStep, string>;
      /** The bubble with the arrow above the thing to use now (very short), and above the mound for the sheep. */
      point: Record<DrillStep, string>;
      here: string;
      notYet: string;
      bagHigh: string;
      bagHint: string;
      ready: string;
    };
  };
};

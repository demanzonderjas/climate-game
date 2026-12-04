import { DRILL_BAGS, DRILL_BAGS_DOOR } from './drillMap';
import { DRILL_BANDS, DRILL_ZONE } from './drillHeight';

// The storm plan of job 10 as plain rules, without a screen: what the child has set, what would go wrong with
// it in the storm, and how high the water would come where. The plan screen (DrillPlan.tsx) shows it.

/**
 * The plan: the tide gate is shut, the weirs are open, the pump is on, the sheep are on the mound, the bell
 * has rung, and how many sandbags lie at each door (in the order of the doors).
 */
export type DrillPlan = { gate: boolean; weirs: boolean; pump: boolean; sheep: boolean; bell: boolean; bags: number[] };
/** Something that is not right yet. `bagsHigh`: sandbags lie at a door that the water does not reach; `bagsLeft`: a low door has too few. */
export type DrillFault = 'gate' | 'weirs' | 'pump' | 'sheep' | 'bagsHigh' | 'bagsLeft' | 'bell';
/** The steps of the first plan, in the order they are done (the plan screen guides the child through them one by one). */
export const DRILL_STEPS = ['gate', 'weirs', 'pump', 'sheep', 'bags', 'bell'] as const;
export type DrillStep = (typeof DRILL_STEPS)[number];
/** Whether a step of the plan has been done: for the sandbags, every low door has enough. */
export const drillStepDone = (plan: DrillPlan, step: DrillStep, low: number[]): boolean =>
  step === 'bags' ? low.every((i) => plan.bags[i] >= DRILL_BAGS_DOOR) : plan[step];
/** The first step of the plan that is not done yet, or null when all are. */
export const drillNextStep = (plan: DrillPlan, low: number[]): DrillStep | null => DRILL_STEPS.find((k) => !drillStepDone(plan, k, low)) ?? null;

/** The switches of the plan: each is one tap. */
export type DrillSwitch = 'gate' | 'weirs' | 'pump' | 'bell';

/** Before the plan: an ordinary day. The gate is open, the weirs hold the water for a dry spell, the pump is off. */
export const drillFresh = (doors: number): DrillPlan => ({ gate: false, weirs: false, pump: false, sheep: false, bell: false, bags: Array.from({ length: doors }, () => 0) });
/** A plan that works. */
export const drillRight = (doors: number, low: number[]): DrillPlan => ({ gate: true, weirs: true, pump: true, sheep: true, bell: true, bags: Array.from({ length: doors }, (_, i) => (low.includes(i) ? DRILL_BAGS_DOOR : 0)) });

export const drillBagsLeft = (plan: DrillPlan) => DRILL_BAGS - plan.bags.reduce((a, b) => a + b, 0);

/** The low doors with too few sandbags. */
const drillBare = (plan: DrillPlan, low: number[]) => low.filter((i) => plan.bags[i] < DRILL_BAGS_DOOR);
/** The low doors that would get wet: those with too few sandbags, and all of them while the pump is off (then the water stands too high for two sandbags). */
export const drillWetDoors = (plan: DrillPlan, low: number[]) => (plan.pump ? drillBare(plan, low) : [...low]);

/** Everything that is not right yet, in the order it is told: one thing at a time. `low`: which doors lie lowest. */
export function drillFaults(plan: DrillPlan, low: number[]): DrillFault[] {
  const faults: DrillFault[] = [];
  if (!plan.gate) faults.push('gate');
  if (!plan.weirs) faults.push('weirs');
  if (!plan.pump) faults.push('pump');
  if (!plan.sheep) faults.push('sheep');
  if (drillBare(plan, low).length) faults.push(plan.bags.some((n, i) => n > 0 && !low.includes(i)) ? 'bagsHigh' : 'bagsLeft');
  if (!plan.bell) faults.push('bell');
  return faults;
}

/**
 * How high the water comes in the storm with this plan (metres, like the height map), for each part of the
 * island (`DRILL_ZONE`): land that lies lower than `film` gets wet, land that lies lower than `deep` is under
 * water for real.
 *
 *   - Behind the dike the rain gathers in the lowest land. With the pump on it stays a thin layer in the very
 *     lowest band (ankle-deep: the sandbags are for that); with the pump off that band fills up and the next
 *     one gets wet too.
 *   - The polder's fields drain through the weirs to the pump: with the weirs shut the rain stays on them.
 *   - The floodplain fills whenever the river is high: that is what it is for. With the tide gate open the high
 *     sea pushes up the river too, and it comes up the dike, over the mound's foot and onto the south bank.
 */
export function drillFlood(plan: DrillPlan): { film: number[]; deep: number[] } {
  const dry = -99;
  const film: number[] = [];
  const deep: number[] = [];
  const set = (zone: number, wet: number, under: number) => {
    film[zone] = wet;
    deep[zone] = under;
  };
  const town: [number, number] = plan.pump ? [DRILL_BANDS[0], dry] : [DRILL_BANDS[0] + 0.75, DRILL_BANDS[0]];
  set(DRILL_ZONE.none, dry, dry);
  set(DRILL_ZONE.high, dry, dry);
  set(DRILL_ZONE.town, ...town);
  if (plan.weirs) set(DRILL_ZONE.field, ...town);
  else set(DRILL_ZONE.field, 1, 1);
  set(DRILL_ZONE.plain, plan.gate ? 1.2 : 3.1, plan.gate ? 1.2 : 3.1);
  set(DRILL_ZONE.bank, plan.gate ? dry : 2.5, plan.gate ? dry : 2.5);
  return { film, deep };
}

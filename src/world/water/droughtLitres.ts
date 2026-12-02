// The water tank sums of Waterland's dry summer (DroughtTank.tsx), without the drawing: a tank of drinking
// water for one day at home, and what the water goes to. Every need of the day (washing, the toilet, brushing
// teeth, the garden, ...) can be met in a thrifty way and in a wasteful way; you choose one way for each, so
// that the day fits in the tank.
//
// It grows with the child, like the market sums of Boereneiland (FarmEngine.makeDeal): the youngest count in
// buckets (a bucket is ten litres) and only add up small numbers; from eight on it is litres in tens; nine and
// ten get the real numbers and work out "so many minutes, so many litres a minute" themselves. The second day
// is a day in the dry spell: a smaller tank and more to do.

export type BudgetNeedId = 'wash' | 'toilet' | 'teeth' | 'garden' | 'drink' | 'dishes' | 'laundry';
export type BudgetUseId = 'shower' | 'longShower' | 'bath' | 'flush' | 'cup' | 'tapOn' | 'barrel' | 'hose' | 'drink' | 'dishes' | 'laundry' | 'laundryLater';
/** The ways whose cost can be asked as a sum: so many times, so much each time. */
export type BudgetAskId = 'shower' | 'flush' | 'tapOn' | 'hose';
/** One way to meet a need. `cost` is what it takes out of the tank; `times` × `each` is how that comes about (5 minutes, 8 litres a minute). */
export type BudgetUse = { id: BudgetUseId; art: string; cost: number; times?: number; each?: number };
/** Something the day needs: choose one of its ways. */
export type BudgetNeed = { id: BudgetNeedId; uses: BudgetUse[] };
/**
 * A day. `unit`: what is counted. `tank`: how much the tank holds. `ask`: the ways whose cost you work out
 * first (by their id). `left`: whether you work out what is left at the end.
 */
export type BudgetDay = { unit: 'bucket' | 'litre'; tank: number; needs: BudgetNeed[]; ask: BudgetAskId[]; left: boolean };

const use = (id: BudgetUseId, art: string, cost: number, times?: number, each?: number): BudgetUse => ({ id, art, cost, times, each });

/** How hard a day is (1-3), from the player's age (`grade`: 0 for six, 4 for ten) and which day it is. */
export function budgetLevel(grade: number, day: number): number {
  const start = grade <= 1 ? 1 : grade === 2 ? 2 : 3;
  // The youngest stay with buckets; a seven-year-old goes on to litres on the second day.
  return Math.min(3, start + (grade === 1 && day > 0 ? 1 : 0));
}

export function budgetDay(grade: number, day: number): BudgetDay {
  const level = budgetLevel(grade, day);
  const dry = day > 0;
  if (level === 1) {
    // Buckets of ten litres: a shower is about a bucket a minute, a bath twelve buckets.
    const needs: BudgetNeed[] = [
      { id: 'wash', uses: [use('shower', 'liter-douche', dry ? 3 : 4, dry ? 3 : 4, 1), use('bath', 'liter-bad', 12)] },
      { id: 'toilet', uses: [use('flush', 'liter-wc', 2)] },
      { id: 'teeth', uses: [use('cup', 'liter-poetsen-beker', 0), use('tapOn', 'liter-poetsen-kraan', 1)] },
      { id: 'garden', uses: [use('barrel', 'regenton', 0), use('hose', 'liter-tuinslang', 3)] },
      { id: 'drink', uses: [use('drink', 'liter-drinken', 1)] },
    ];
    return { unit: 'bucket', tank: dry ? 8 : 10, needs, ask: ['shower'], left: true };
  }
  if (level === 2) {
    // Litres, in tens and fives.
    const needs: BudgetNeed[] = [
      { id: 'wash', uses: [use('shower', 'liter-douche', dry ? 40 : 50, dry ? 4 : 5, 10), use('bath', 'liter-bad', 120)] },
      { id: 'toilet', uses: [use('flush', 'liter-wc', 20, 4, 5)] },
      { id: 'teeth', uses: [use('cup', 'liter-poetsen-beker', 0), use('tapOn', 'liter-poetsen-kraan', 10, 2, 5)] },
      { id: 'garden', uses: [use('barrel', 'regenton', 0), use('hose', 'liter-tuinslang', 30)] },
      { id: 'drink', uses: [use('drink', 'liter-drinken', 5)] },
      ...(dry ? [{ id: 'dishes' as const, uses: [use('dishes', 'liter-afwas', 10)] }] : []),
    ];
    return { unit: 'litre', tank: dry ? 90 : 100, needs, ask: dry ? ['shower', 'flush'] : ['shower'], left: true };
  }
  // The real numbers: a shower 8 litres a minute, a flush 6, a running tap 6 a minute, a hose 15 a minute.
  const needs: BudgetNeed[] = [
    { id: 'wash', uses: [use('shower', 'liter-douche', dry ? 32 : 40, dry ? 4 : 5, 8), use('longShower', 'liter-douche', 80, 10, 8), use('bath', 'liter-bad', 120)] },
    { id: 'toilet', uses: [use('flush', 'liter-wc', 24, 4, 6)] },
    { id: 'teeth', uses: [use('cup', 'liter-poetsen-beker', 1), use('tapOn', 'liter-poetsen-kraan', 12, 2, 6)] },
    { id: 'garden', uses: [use('barrel', 'regenton', 0), use('hose', 'liter-tuinslang', 30, 2, 15)] },
    { id: 'drink', uses: [use('drink', 'liter-drinken', 5)] },
    { id: 'dishes', uses: [use('dishes', 'liter-afwas', 10)] },
    ...(dry ? [{ id: 'laundry' as const, uses: [use('laundryLater', 'liter-was', 0), use('laundry', 'liter-was', 50)] }] : []),
  ];
  return { unit: 'litre', tank: dry ? 100 : 120, needs, ask: dry ? ['shower', 'flush', 'hose'] : ['shower', 'tapOn'], left: true };
}

/** The use with this id, wherever it is in the day. */
export function budgetUse(day: BudgetDay, id: string): BudgetUse | undefined {
  for (const need of day.needs) for (const u of need.uses) if (u.id === id) return u;
  return undefined;
}

/** What the chosen ways take out of the tank together. `chosen`: for each need the place of the way that was picked (or -1). */
export function budgetTotal(day: BudgetDay, chosen: number[]): number {
  return day.needs.reduce((sum, need, i) => sum + (need.uses[chosen[i]]?.cost ?? 0), 0);
}

/** The thriftiest way for each need: for showing the way. */
export function budgetThrifty(day: BudgetDay): number[] {
  return day.needs.map((need) => need.uses.reduce((best, u, i) => (u.cost < need.uses[best].cost ? i : best), 0));
}

/** Three numbers to choose from, one of them the answer, in order. `step`: how far apart they lie; `seed` picks where the answer stands. */
export function budgetChoices(answer: number, step: number, seed: number): number[] {
  let first = answer - step * (seed % 3);
  while (first < 0) first += step;
  return [first, first + step, first + 2 * step];
}

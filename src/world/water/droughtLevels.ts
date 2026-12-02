// The weir puzzle of Waterland's dry summer (DroughtPuzzle.tsx), without the drawing: three stretches of ditch
// in a row, a weir at the end of each, a field beside each. The water runs from the first stretch to the last
// and from there into the canal.
//
// Heights are counted in steps from the bottom of the ditch (0) to the top of the scale (TOP). The water in a
// stretch stands as high as the top of its weir: what is more runs over it. Unless the water after the weir
// stands higher still: then it backs up, and the stretch is as full as the next one. So a high weir at the end
// also fills the stretches before it.
//
// A field is right when the roots of its plants reach the water (the ground is wet as high as the ditch
// stands) and its own ground stays above the water.

/** The top of the scale, how high a weir can be set at most and at least, and how high the canal at the end stands. */
export const WEIR_TOP = 10;
export const WEIR_MAX = 9;
export const WEIR_MIN = 1;
export const WEIR_OUT = 1;

/**
 * One round: how high the ground of each field lies, how high the weirs stand at first, and how deep the roots
 * go. `plants`: the picture on each field.
 */
export type WeirRound = { fields: number[]; start: number[]; roots: number; plants: string[] };
export type FieldState = 'dry' | 'ok' | 'flood';

const PLANTS = ['g-corn', 'veld-sla', 'g-wheat'];

/**
 * The rounds, each harder than the one before. The youngest get roots that reach one step deeper, so more
 * heights are right.
 *  1. The land goes down step by step and every weir is down: all the water runs away. Up with them.
 *  2. Too much and too little at once: the last weir stands so high that its water backs up into the stretch before it.
 *  3. The field in the middle lies highest. Its water has to come from its own weir, and that weir also fills the first stretch.
 */
export function weirRound(round: number, young: boolean): WeirRound {
  const roots = young ? 3 : 2;
  if (round <= 0) return { fields: [9, 7, 5], start: [1, 1, 1], roots, plants: PLANTS };
  if (round === 1) return { fields: [9, 6, 4], start: [3, 2, 6], roots, plants: [PLANTS[2], PLANTS[0], PLANTS[1]] };
  return { fields: [7, 8, 4], start: [8, 1, 1], roots, plants: [PLANTS[1], PLANTS[2], PLANTS[0]] };
}

/** How high the water stands in each stretch, for these weirs. */
export function weirLevels(crests: number[]): number[] {
  const levels = crests.map(() => 0);
  let after = WEIR_OUT;
  for (let i = crests.length - 1; i >= 0; i--) {
    levels[i] = Math.max(crests[i], after);
    after = levels[i];
  }
  return levels;
}

/** How a field is doing with the water this high beside it. */
export function fieldState(level: number, ground: number, roots: number): FieldState {
  if (level >= ground) return 'flood';
  return level < ground - roots ? 'dry' : 'ok';
}

export function weirStates(round: WeirRound, crests: number[]): FieldState[] {
  return weirLevels(crests).map((level, i) => fieldState(level, round.fields[i], round.roots));
}

/**
 * Heights at which every field is right, as near to where the weirs stand now as can be: for showing the way.
 * (Every round has an answer; without one the weirs stay where they are.)
 */
export function weirAnswer(round: WeirRound, crests: number[]): number[] {
  let best: number[] | null = null;
  let least = Infinity;
  const n = crests.length;
  const tryAll = (at: number, now: number[]) => {
    if (at === n) {
      if (!weirStates(round, now).every((s) => s === 'ok')) return;
      const far = now.reduce((sum, c, i) => sum + Math.abs(c - crests[i]), 0);
      if (far < least) [best, least] = [[...now], far];
      return;
    }
    for (let c = WEIR_MIN; c <= WEIR_MAX; c++) tryAll(at + 1, [...now, c]);
  };
  tryAll(0, []);
  return best ?? crests;
}

/**
 * What to do first when it is not right yet: which weir to move, and which way. The last wrong field comes
 * first: its water decides how high the stretches before it can stand.
 */
export function weirAdvice(round: WeirRound, crests: number[]): { weir: number; up: boolean; field: number; state: FieldState } | null {
  const states = weirStates(round, crests);
  const answer = weirAnswer(round, crests);
  for (let i = crests.length - 1; i >= 0; i--) {
    if (states[i] === 'ok') continue;
    // The weir to move is the one of this field, or one further on that backs its water up.
    for (let k = crests.length - 1; k >= 0; k--) if (answer[k] !== crests[k] && k >= i) return { weir: k, up: answer[k] > crests[k], field: i, state: states[i] };
    for (let k = crests.length - 1; k >= 0; k--) if (answer[k] !== crests[k]) return { weir: k, up: answer[k] > crests[k], field: i, state: states[i] };
  }
  return null;
}

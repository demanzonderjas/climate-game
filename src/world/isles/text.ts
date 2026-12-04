import type { Strings } from '../../i18n';

// The texts of an island's own game. In the types they are optional (only some islands have a farm),
// but every language has them for its island: `npm run check:texts` fails when one is missing.

/** A text every language has; a clear error, not a silent gap, if one ever does not. */
export function need<T>(text: T | undefined, where: string): T {
  if (text === undefined) throw new Error(`No texts for ${where} in this language: run npm run check:texts`);
  return text;
}

export const farmText = (t: Strings) => need(t.isles.boer.farm, 'isles.boer.farm');
export const iceText = (t: Strings) => need(t.isles.ijs.ice, 'isles.ijs.ice');
export const waterText = (t: Strings) => need(t.isles.water.water, 'isles.water.water');

import type { nl } from './nl';

export type Strings = typeof nl;

// Every language the game speaks. To add one: copy nl.ts, nl-isles.ts, nl-houses.ts and nl-chatter.ts,
// translate the values, register it here and give it a name in LANGUAGE_NAMES.
// Then run scripts/check-texts.ts to catch word-game words that will not fit.
// Each language is its own chunk: only the player's is loaded (switching reloads the page).
export const LOCALES = {
  nl: () => import('./nl').then((m) => m.nl),
  en: () => import('./en').then((m) => m.en),
  fr: () => import('./fr').then((m) => m.fr),
  it: () => import('./it').then((m) => m.it),
  es: () => import('./es').then((m) => m.es),
  de: () => import('./de').then((m) => m.de),
} satisfies Record<string, () => Promise<Strings>>;
export type Locale = keyof typeof LOCALES;

/** The name of each language, written in that language (for the language picker). */
export const LANGUAGE_NAMES: Record<Locale, string> = { nl: 'Nederlands', en: 'English', fr: 'Français', it: 'Italiano', es: 'Español', de: 'Deutsch' };

/** Used when none of the device's languages is one the game speaks. */
const FALLBACK: Locale = 'en';
const KEY = 'klimaatkanjers.lang';

const isLocale = (code: string | null | undefined): code is Locale => !!code && code in LOCALES;

let current: Locale = FALLBACK;
let texts: Strings | null = null;

/** The language chosen before, or else the first device language the game speaks ('nl-BE' counts as 'nl'). */
function pick(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // No storage: go by the device.
  }
  const wanted = typeof navigator === 'undefined' ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const tag of wanted) {
    const base = tag?.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return FALLBACK;
}

function apply(locale: Locale) {
  current = locale;
  if (typeof document !== 'undefined') document.documentElement.lang = locale;
}

/** Call once, and wait for it, before the game is drawn: it loads the texts of the player's language. */
export async function initLocale() {
  apply(pick());
  texts = await LOCALES[current]();
}

export function getLocale(): Locale {
  return current;
}

/**
 * Switches language and remembers the choice. The world keeps its texts from when it was built,
 * so the page is loaded again: save the game first (see `onBeforeSwitch`).
 */
export function changeLocale(locale: Locale, onBeforeSwitch?: () => void) {
  if (locale === current) return;
  try {
    localStorage.setItem(KEY, locale);
  } catch {
    // Without storage the switch still works until the app is closed.
  }
  onBeforeSwitch?.();
  apply(locale);
  window.location.reload();
}

/** All texts for the active language (outside a component; inside one, `useT`). */
export function getT(): Strings {
  if (!texts) throw new Error('initLocale() has not finished');
  return texts;
}

/** Returns all texts for the active language. */
export function useT(): Strings {
  return getT();
}

/** Fills `{name}` placeholders in a text. */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}

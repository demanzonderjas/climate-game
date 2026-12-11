// Checks every language against Dutch (the source): same structure, same {placeholders}, same pictures,
// and words the word games can use. Run it after adding or changing a translation:
//   npm run check:texts
import type { Locale, Strings } from '../src/i18n';
import { en } from '../src/i18n/en';
import { fr } from '../src/i18n/fr';
import { it } from '../src/i18n/it';
import { es } from '../src/i18n/es';
import { de } from '../src/i18n/de';
import { nl } from '../src/i18n/nl';
import { existsSync } from 'node:fs';
import { picsIn } from '../src/lib/pics';

// Every language the game speaks (a language added in src/i18n must be added here too, or this does not compile).
const LOCALES: Record<Locale, Strings> = { nl, en, fr, it, es, de };

const source = LOCALES.nl;
let problems = 0;
const bad = (locale: string, where: string, msg: string) => {
  problems++;
  console.log(`[${locale}] ${where}: ${msg}`);
};

/** Keys whose values are ids in the code, not text: they must not be translated. */
const IDS = new Set(['art', 'topic', 'game']);
const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
/** The pictures in a line (`[[art-id]]`, see src/lib/pics.ts), sorted. */
const pics = (s: string) => picsIn(s).sort().join(',');
/** A picture in a line must be one of the app's illustrations. */
function checkPics(locale: string, s: string, path: string) {
  for (const id of picsIn(s)) if (!existsSync(new URL(`../public/art/${id}.webp`, import.meta.url))) bad(locale, path, `picture [[${id}]] is not in public/art`);
}

/** Walks Dutch and a translation side by side. */
function compare(locale: string, a: unknown, b: unknown, path: string) {
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) return bad(locale, path, 'should be a list');
    if (a.length !== b.length) bad(locale, path, `${b.length} items, Dutch has ${a.length}`);
    a.forEach((x, i) => i < b.length && compare(locale, x, b[i], `${path}[${i}]`));
    return;
  }
  if (a && typeof a === 'object') {
    if (!b || typeof b !== 'object') return bad(locale, path, 'should be an object');
    for (const k of Object.keys(a)) {
      if (!(k in b)) bad(locale, `${path}.${k}`, 'missing');
      else compare(locale, (a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
    }
    for (const k of Object.keys(b)) if (!(k in a)) bad(locale, `${path}.${k}`, 'not in Dutch');
    return;
  }
  if (typeof a !== typeof b) return bad(locale, path, `is a ${typeof b}, Dutch has a ${typeof a}`);
  const key = path.split('.').pop()!.replace(/\[\d+\]$/, '');
  if (typeof a === 'string') {
    if (IDS.has(key) && a !== b) bad(locale, path, `id "${b}" should stay "${a}"`);
    else if (holes(a) !== holes(b as string)) bad(locale, path, `placeholders {${holes(b as string)}}, Dutch has {${holes(a)}}`);
    else if (pics(a) !== pics(b as string)) bad(locale, path, `pictures [${pics(b as string)}], Dutch has [${pics(a)}]`);
    else if (!(b as string).trim()) bad(locale, path, 'empty');
  } else if (a !== b) bad(locale, path, `${String(b)} should stay ${String(a)}`);
}

/** The word search, crossword and letter games build their grids from these words. */
function checkWords(locale: Locale) {
  const seen = new Map<string, string>();
  for (const theme of LOCALES[locale].world.houses.themes) {
    for (const w of theme.words) {
      // Plain capitals A to Z, 2 to 9 long: the biggest grid has 9 columns, and the ice-cube game's keyboard
      // has only A to Z (so no É, Ä, Ñ or ß: pick another word). The crossword and letter games skip words
      // under 3 letters; the word search uses them.
      if (!/^[A-Z]{2,9}$/.test(w.word)) bad(locale, `word ${w.word} (${theme.name})`, 'must be 2–9 capital letters A–Z, nothing else (no accents)');
      if (seen.has(w.word)) bad(locale, `word ${w.word}`, `in both "${seen.get(w.word)}" and "${theme.name}"`);
      seen.set(w.word, theme.name);
    }
    // The first word search has a 7-wide grid and wants 5 words; longer words are left out.
    const short = theme.words.filter((w) => w.word.length <= 7).length;
    if (short < 5) bad(locale, `theme ${theme.name}`, `only ${short} words of 7 letters or fewer (5 needed for the first word search)`);
  }
}

/** Walks every string of a language and checks its pictures. */
function walkPics(locale: string, v: unknown, path: string) {
  if (typeof v === 'string') return checkPics(locale, v, path);
  if (Array.isArray(v)) return v.forEach((x, i) => walkPics(locale, x, `${path}[${i}]`));
  if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walkPics(locale, x, `${path}.${k}`);
}

for (const locale of Object.keys(LOCALES) as Locale[]) {
  walkPics(locale, LOCALES[locale], locale);
  if (locale !== 'nl') compare(locale, source, LOCALES[locale], locale);
  checkWords(locale);
}

console.log(problems ? `\n${problems} problem(s).` : 'All languages OK.');
process.exit(problems ? 1 : 0);

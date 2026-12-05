// Pictures in a line of text: `[[art-id]]` stands for that illustration (public/art/<art-id>.webp),
// drawn small and inline, so a child sees what to fetch or use instead of having to read its name:
// 'Haal [[helm-tray]] helmgras bij de kar.' Bo's talk, the tip above the goal, messages and steps show them.

export type Piece = string | { art: string };

const TOKEN = /\[\[([\w-]+)\]\]/g;

/** The text cut into words and pictures, in order. Empty words are left out. */
export function splitPics(text: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index! > at) out.push(text.slice(at, m.index));
    out.push({ art: m[1] });
    at = m.index! + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

/** The text without its pictures (for reading time, labels for screen readers, and measuring). */
export function plainText(text: string): string {
  return text.replace(TOKEN, '').replace(/ {2,}/g, ' ').trim();
}

/** The art ids of every picture in the text. */
export function picsIn(text: string): string[] {
  return [...text.matchAll(TOKEN)].map((m) => m[1]);
}

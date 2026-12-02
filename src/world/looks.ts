import type { Look } from './draw';
import { scoped } from '../state/profiles';

// The player's own character: what you can choose from the start, and what you can buy with climate points.

const KEY = 'klimaatkanjers.look.v1';

/** `name` is what the child calls their character; it stays on this device. */
export type Style = {
  name: string; skin: string; cut: string; hair: string; hat: string; top: string; shirt: string; bottom: string; pants: string;
  /** What the kid wears on a cold island (see WINTER), apart from their own clothes elsewhere. */
  winter?: Partial<Record<WinterPart, string>>;
};
export type Part = Exclude<keyof Style, 'name' | 'winter'>;
type WinterPart = 'hat' | 'top' | 'bottom';
export type Option = { id: string; colour: string; hat?: Look['hat']; cut?: Look['cut']; top?: Look['top']; bottom?: Look['bottom'] };

/** Everything in the wardrobe, per row. */
export const WARDROBE: Record<Part, Option[]> = {
  skin: [
    { id: 'skin-1', colour: '#ffd9bd' },
    { id: 'skin-2', colour: '#f3bd8c' },
    { id: 'skin-3', colour: '#d99a66' },
    { id: 'skin-4', colour: '#a86a3d' },
    { id: 'skin-5', colour: '#6f4326' },
  ],
  cut: [
    { id: 'cut-short', colour: '#ffffff', cut: 'short' },
    { id: 'cut-long', colour: '#ffffff', cut: 'long' },
    { id: 'cut-curls', colour: '#ffffff', cut: 'curls' },
    { id: 'cut-tails', colour: '#ffffff', cut: 'tails' },
    { id: 'cut-curly', colour: '#ffffff', cut: 'curly' },
    { id: 'cut-bun', colour: '#ffffff', cut: 'bun' },
    { id: 'cut-spiky', colour: '#ffffff', cut: 'spiky' },
    { id: 'cut-buzz', colour: '#ffffff', cut: 'buzz' },
    { id: 'cut-mop', colour: '#ffffff', cut: 'mop' },
  ],
  hair: [
    { id: 'hair-brown', colour: '#6b3f22' },
    { id: 'hair-black', colour: '#2b1d14' },
    { id: 'hair-blond', colour: '#f2c14e' },
    { id: 'hair-ginger', colour: '#f28a1e' },
    { id: 'hair-red', colour: '#b0483a' },
    // Fun colours, to buy in the shop.
    { id: 'hair-pink', colour: '#ff8fc0' },
    { id: 'hair-blue', colour: '#4aa3e8' },
    { id: 'hair-purple', colour: '#9b6fd6' },
    { id: 'hair-green', colour: '#5cc46a' },
    { id: 'hair-silver', colour: '#d7dde6' },
    { id: 'hair-coral', colour: '#ff7a6b' },
  ],
  hat: [
    { id: 'hat-none', colour: '#ffffff' },
    { id: 'cap-green', colour: '#3fbf63', hat: 'cap' },
    { id: 'cap-red', colour: '#ff6b5e', hat: 'cap' },
    { id: 'cap-blue', colour: '#4aa3e8', hat: 'cap' },
    { id: 'hat-straw', colour: '#f3d27a', hat: 'straw' },
    { id: 'cap-pink', colour: '#ff8fc0', hat: 'cap' },
    { id: 'hat-crown', colour: '#ffcf33', hat: 'crown' },
    { id: 'hat-helmet', colour: '#ff8a3d', hat: 'helmet' },
    { id: 'hat-wreath', colour: '#ffd23f', hat: 'wreath' },
    { id: 'hat-beanie', colour: '#e8503f', hat: 'beanie' },
    { id: 'hat-goggles', colour: '#22c1b0', hat: 'goggles' },
  ],
  // What you wear: a T-shirt or something over it, and trousers or something else. Their colour
  // comes from the shirt and trousers rows.
  top: [
    { id: 'top-tee', colour: '#ffffff' },
    { id: 'top-stripes', colour: '#ffffff', top: 'stripes' },
    { id: 'top-hoodie', colour: '#ffffff', top: 'hoodie' },
    { id: 'top-raincoat', colour: '#ffffff', top: 'raincoat' },
    { id: 'top-coat', colour: '#ffffff', top: 'coat' },
  ],
  bottom: [
    { id: 'bottom-trousers', colour: '#ffffff' },
    { id: 'bottom-shorts', colour: '#ffffff', bottom: 'shorts' },
    { id: 'bottom-skirt', colour: '#ffffff', bottom: 'skirt' },
    { id: 'bottom-overalls', colour: '#ffffff', bottom: 'overalls' },
    { id: 'bottom-wellies', colour: '#ffffff', bottom: 'wellies' },
    { id: 'bottom-flippers', colour: '#ffffff', bottom: 'flippers' },
  ],
  shirt: [
    { id: 'shirt-yellow', colour: '#ffd23f' },
    { id: 'shirt-red', colour: '#ff6b5e' },
    { id: 'shirt-blue', colour: '#4aa3e8' },
    { id: 'shirt-green', colour: '#5cc46a' },
    { id: 'shirt-purple', colour: '#9b6fd6' },
    { id: 'shirt-pink', colour: '#ff8fc0' },
    { id: 'shirt-orange', colour: '#ff9a3d' },
    { id: 'shirt-white', colour: '#f4f6fa' },
    { id: 'shirt-ice', colour: '#bfe6f7' },
    { id: 'shirt-teal', colour: '#22c1b0' },
  ],
  pants: [
    { id: 'pants-blue', colour: '#2f6fd0' },
    { id: 'pants-brown', colour: '#8a5a34' },
    { id: 'pants-grey', colour: '#6c7a92' },
    { id: 'pants-red', colour: '#d9483b' },
    { id: 'pants-green', colour: '#4f9a52' },
    { id: 'pants-black', colour: '#3a3f4b' },
    { id: 'pants-purple', colour: '#7a55b8' },
    { id: 'pants-yellow', colour: '#f2c14e' },
  ],
};

export const DEFAULT_STYLE: Style = {
  name: '', skin: 'skin-1', cut: 'cut-short', hair: 'hair-brown', hat: 'cap-green', top: 'top-tee', shirt: 'shirt-yellow', bottom: 'bottom-trousers', pants: 'pants-blue',
};

/** Ready-made characters to start from; every piece can still be changed afterwards. */
export const PRESETS: Omit<Style, 'name'>[] = [
  DEFAULT_STYLE,
  { skin: 'skin-2', cut: 'cut-long', hair: 'hair-blond', hat: 'hat-none', top: 'top-tee', shirt: 'shirt-red', bottom: 'bottom-skirt', pants: 'pants-blue' },
  { skin: 'skin-4', cut: 'cut-tails', hair: 'hair-black', hat: 'hat-none', top: 'top-tee', shirt: 'shirt-yellow', bottom: 'bottom-shorts', pants: 'pants-grey' },
  { skin: 'skin-5', cut: 'cut-curly', hair: 'hair-black', hat: 'hat-none', top: 'top-tee', shirt: 'shirt-blue', bottom: 'bottom-trousers', pants: 'pants-brown' },
];

/** Clothes that cost climate points in Oma Tine's shop; everything else is free. */
export const PRICES: Record<string, number> = {
  'cap-blue': 4, 'cap-pink': 4, 'hat-straw': 6, 'hat-crown': 10,
  'shirt-green': 3, 'shirt-purple': 3, 'shirt-pink': 3, 'shirt-orange': 3,
  'pants-red': 3, 'pants-black': 3, 'pants-purple': 4,
  'hair-pink': 6, 'hair-blue': 6,
  // Stadseiland: a bike helmet. Boereneiland: a flower wreath. IJseiland: a woolly hat. Koraalzee: a diving mask.
  // The further the island, the more premium its clothes: the points pile up as the journey goes on.
  'hat-helmet': 10, 'shirt-white': 7,
  'hat-wreath': 13, 'pants-green': 9,
  'hat-beanie': 16, 'shirt-ice': 11,
  'hat-goggles': 20, 'shirt-teal': 14,
  // A hair colour from each island too: purple city lights, green fields, silver frost, coral.
  'hair-purple': 9, 'pants-yellow': 8, 'hair-green': 12, 'hair-silver': 15, 'hair-coral': 18,
  // Clothes of another kind: a few from the start, then one for each island's weather.
  'top-stripes': 5, 'top-hoodie': 6, 'bottom-overalls': 6,
  'top-raincoat': 12, 'bottom-wellies': 15, 'top-coat': 18, 'bottom-flippers': 22,
};

/**
 * Clothes the shop only sells once the boat may sail to an island: the island's place in the
 * row (0 is Kanjereiland, 1 the first island after it). Everything not listed is for sale from the start.
 */
export const CLOTHES_ISLE: Record<string, number> = {
  'hat-helmet': 1, 'shirt-white': 1,
  'hat-wreath': 2, 'pants-green': 2,
  'hat-beanie': 3, 'shirt-ice': 3,
  'hat-goggles': 5, 'shirt-teal': 5,
  'hair-purple': 1, 'pants-yellow': 1, 'hair-green': 2, 'hair-silver': 3, 'hair-coral': 5,
  // Stadseiland: a raincoat. Boereneiland: wellies. IJseiland: a warm coat. Koraalzee (the fifth island,
  // after Waterland): flippers.
  'top-raincoat': 1, 'bottom-wellies': 2, 'top-coat': 3, 'bottom-flippers': 5,
};

/**
 * On a cold island (IJseiland) the wardrobe only has winter clothes for these parts; the colours,
 * hair and skin stay as they are. Oma lends everyone a woolly hat and a warm coat there (`LENT`):
 * free to wear on the cold island, but to wear them anywhere else you buy them.
 */
export const WINTER: Record<WinterPart, string[]> = {
  hat: ['hat-beanie'],
  top: ['top-coat', 'top-hoodie'],
  bottom: ['bottom-trousers', 'bottom-overalls', 'bottom-wellies'],
};
export const LENT = ['hat-beanie', 'top-coat'];
export const isWinterPart = (part: Part): part is WinterPart => part in WINTER;

/** Can the player wear this here: it is free, it was bought, or (in the cold) Oma lends it. */
export function canWearHere(id: string, owned: string[], cold: boolean): boolean {
  const part = partOf(id);
  if (cold && isWinterPart(part)) return WINTER[part].includes(id) && (canWear(id, owned) || LENT.includes(id));
  return canWear(id, owned);
}

/**
 * The clothes the kid has on: on a cold island their winter choice, or what they already wear if it
 * is warm enough, or else the first winter piece (Oma's woolly hat and coat).
 */
export function dressFor(style: Style, cold: boolean): Style {
  if (!cold) return style;
  const worn = { ...style };
  for (const part of Object.keys(WINTER) as WinterPart[]) {
    const ok = WINTER[part];
    const pick = style.winter?.[part];
    worn[part] = pick && ok.includes(pick) ? pick : ok.includes(style[part]) ? style[part] : ok[0];
  }
  return worn;
}

/** Puts a piece on: on a cold island a winter piece goes into the winter outfit, not the everyday one. */
export function putOn(style: Style, id: string, cold: boolean): Style {
  const part = partOf(id);
  if (cold && isWinterPart(part)) return { ...style, winter: { ...style.winter, [part]: id } };
  return { ...style, [part]: id };
}

/** Can the player wear this: it is free, or it was bought. */
export function canWear(id: string, owned: string[]): boolean {
  return !(id in PRICES) || owned.includes(id);
}

export function partOf(id: string): Part {
  return (Object.keys(WARDROBE) as Part[]).find((part) => WARDROBE[part].some((o) => o.id === id))!;
}

const pick = (part: Part, id: string) => WARDROBE[part].find((o) => o.id === id) ?? WARDROBE[part][0];

/** The colours and hat the drawing code needs. */
export function lookOf(style: Omit<Style, 'name'>): Look {
  const hat = pick('hat', style.hat);
  return {
    skin: pick('skin', style.skin).colour,
    hair: pick('hair', style.hair).colour,
    cut: pick('cut', style.cut).cut,
    shirt: pick('shirt', style.shirt).colour,
    pants: pick('pants', style.pants).colour,
    top: pick('top', style.top).top,
    bottom: pick('bottom', style.bottom).bottom,
    shoes: '#ff6b5e',
    pack: '#ff8a3d',
    cap: hat.hat ? hat.colour : undefined,
    hat: hat.hat,
  };
}

export function loadStyle(player?: string): Style {
  try {
    const raw = localStorage.getItem(scoped(KEY, player));
    if (raw) return { ...DEFAULT_STYLE, ...(JSON.parse(raw) as Partial<Style>) };
  } catch {
    // No storage: use the standard character.
  }
  return { ...DEFAULT_STYLE };
}

export function saveStyle(style: Style) {
  try {
    localStorage.setItem(scoped(KEY), JSON.stringify(style));
  } catch {
    // Without storage the choice just lasts until the app closes.
  }
}

import { thing } from '../kit.mjs';

// The pictures of Waterland's catch the rain: the gutter run, rain barrels, the sedum roof, watering from what you saved.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The rain barrel (`regenton`) and the watering can (`watering-can`) are older pictures: the game uses those.

const SHED =
  'A small open bike shed for a school: four slim dark-green metal posts carry one big, wide, flat roof that slopes down a little towards the front, like a lid. ' +
  'The shed is open at the front and at the sides, with a low wooden back wall. Under the roof stand three children\'s bikes side by side in a rack (one red, one yellow, one blue). ' +
  'Seen from the front and clearly from above, like a building in an isometric town, so that the whole top of the big roof is well visible and takes up almost half of the drawing. Wider than it is tall.';

export default [
  // The bike shed north-west of the school, before and after the sedum mats are rolled out on its roof.
  thing('fietsenstalling', `${SHED} The roof is bare: one plain, smooth, dark-grey sheet of roofing felt with nothing on it, hot and dull.`, { size: 400 }),
  thing(
    'fietsenstalling-groen',
    'The same bike shed as in the reference image: identical shape, angle, posts, back wall, bikes, outline and art style. ' +
      'Only change: the whole top of the big roof is now covered with a thick living carpet of sedum: low, small, plump succulent plants in fresh greens with a few patches of reddish sedum and many tiny yellow and white star flowers, from edge to edge of the roof. The rim of the roof stays dark grey.',
    { size: 400, ref: 'fietsenstalling' },
  ),
  // A sedum mat, rolled up: carried from the stack to the shed.
  thing(
    'sedummat',
    'A rolled-up mat of sedum roof plants, like a short thick roll of turf lying on its side: the outside of the roll is a dense carpet of low, small, plump green succulent plants with a few reddish ones and tiny yellow star flowers; at the end of the roll you see the spiral of the brown coconut-fibre mat with a thin layer of dark soil. Seen from the side, slightly from above. Short and chunky.',
    { size: 240 },
  ),
  // The gutter run (src/world/water/RainScreens.tsx): the wall of a house, seen exactly from the front. The game
  // lays its own things over it: the gutter pieces, the water, the barrel, a window and the garden.
  {
    id: 'gootmuur',
    kind: 'scene',
    aspect: '1:1',
    prompt:
      "Background illustration for a children's game, square format: the plain side wall of a Dutch brick house, seen exactly from the front. " +
      'Strictly flat and two-dimensional, like a paper cut-out picture in a children\'s picture book: no perspective at all, nothing is seen from above or from the side. ' +
      'Along the whole top of the picture, exactly the top one eighth of its height, runs the lower edge of the roof: a straight horizontal band of dark blue-grey roof tiles in neat overlapping rows, and directly under the tiles, along the whole width, one straight horizontal zinc rain gutter, a light grey half-round trough seen from the side. ' +
      'Below the gutter the whole picture is one big, empty, even wall of warm orange-red bricks in a tidy pattern with thin light mortar lines. The bricks are small, calm and soft in contrast, the same everywhere. The wall is completely empty: nothing hangs on it and nothing stands in front of it. ' +
      'Along the whole bottom of the picture, exactly the bottom one tenth of its height, lies the street, seen exactly from the side: a straight horizontal strip of light grey paving stones with a thin darker kerb line on top. ' +
      'The roof band, the wall and the street each run in perfectly straight horizontal bands from the left edge to the right edge of the picture. ' +
      'Modern flat cartoon style, clean dark-navy outlines for the roof edge, the gutter and the street, bright cheerful colours, soft cel shading. ' +
      'No windows, no doors, no drain pipes, no downpipes, no barrel, no plants, no people, no animals, no sky, no clouds, no shadows of things, no text, no letters, no numbers, no arrows.',
  },
  thing(
    'gootraam',
    'A house window seen exactly from the front, completely flat: a wide rectangular window with a thick white wooden frame, divided by white bars into four equal panes of light blue glass with a soft white reflection stripe, and a white window sill under it. Twice as wide as it is tall. No curtains, no plants, no wall around it.',
    { size: 360, trim: true },
  ),
];

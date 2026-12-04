import { thing } from '../kit.mjs';

// The pictures of the Koraalzee's jelly part: the open game "Jellyfish or bag?" (src/world/reef/JellySwim.tsx).
// Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// Few pictures that fit together: one jellyfish, drawn again in orange; the bag drawn after the jellyfish so it
// looks almost the same (that is the game); one bottle cap in three colours; the turtle 'schildpad-zij' biting.

/** What drifts in the game is seen from the side, upright, the way it hangs in the water. */
const DRIFT = 'Seen exactly from the side, hanging upright in the water: the round dome at the top, the long soft strands hanging straight down below it. No water, no bubbles, no fish.';

export default [
  // A moon jellyfish: the turtle's food.
  thing('kwal', `A moon jellyfish: a round see-through dome like a bell, milky pale sky-blue, with four small cream-coloured rings inside the dome, a soft frilly rim, and many thin wavy pale-blue strands hanging below it. ${DRIFT}`, { size: 360 }),
  thing('kwal-oranje', `The same jellyfish as in the reference image, the same shape and art style, but now a golden-orange sea nettle: a warm orange dome with darker orange stripes, and long wavy orange and cream strands hanging below it. ${DRIFT}`, { ref: 'kwal', size: 360 }),
  // A plastic bag drifting under water: from the side it looks almost like the jellyfish.
  thing(
    'kwal-zak',
    `A thin plastic shopping bag drifting under water, puffed up into a round dome at the top like the jellyfish in the reference image, milky white and see-through with a faint pale-blue sheen, ` +
      `its two handles and a few torn plastic strips hanging down below it like soft strands. Crinkled plastic with a few straight creases, a small torn corner. ${DRIFT}`,
    { ref: 'kwal', size: 360 },
  ),
  // A plastic bottle cap, small and round: red, and the same in blue, green and yellow.
  thing('kwal-dop', 'One single red plastic bottle cap seen from the side and a little from above: a short round cap with fine ridges around its side, its open underside a little visible. Nothing else.', { size: 200 }),
  { id: 'kwal-dop-blauw', from: 'kwal-dop', hue: 215 },
  { id: 'kwal-dop-groen', from: 'kwal-dop', hue: 125 },
  { id: 'kwal-dop-geel', from: 'kwal-dop', hue: 48 },
  // The turtle of the game, biting: the same turtle as the one that swims in the dive.
  {
    id: 'schildpad-hap',
    ref: 'schildpad-zij',
    size: 400,
    prompt:
      'The same cute green sea turtle as in the reference image: identical shell, colours, flippers, outline and art style, seen exactly from the side swimming to the right, ' +
      'but now its mouth is wide open to take a bite, eyes squeezed happily. No water, no bubbles.',
  },
  // The open sea, far from the reef: the backdrop of the game, laid side by side with itself.
  {
    id: 'open-zee',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: under water in the open tropical sea, far from any reef, seen exactly from the side like a stage backdrop. " +
      'At the very top, the wavy bright silver surface of the sea seen from below, with sun rays slanting down. The water is bright turquoise at the top and gets deeper blue towards the bottom; ' +
      'at the bottom only a soft, far away, dark blue depth with a few faint pale sandy hills. The whole middle is open water with nothing in it. ' +
      'The left and right edges of the picture look the same, so the picture can be laid side by side with itself. ' +
      'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail. No fish, no animals, no jellyfish, no plastic, no people, no boats, no text.',
  },
  // The post on the turtle beach where the game starts.
  thing(
    'kwalpaal',
    'A wooden post standing in beach sand with a round wooden sign on top, on the sign a painted green sea turtle swimming next to a pale-blue jellyfish, ' +
      'a little coil of rope and one white starfish hanging on the post. Seen from the front. No letters, no words.',
    { size: 360 },
  ),
];

import { thing } from '../kit.mjs';

// The pictures of the Koraalzee's ending part (src/world/reef/places.ts). Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...

export default [
  // The count board (src/world/reef/EndBoard.tsx): inside Lani's reef lab, the board on its wall, and the blocks the
  // bars are built of. The first count's blocks are the same block, faded.
  {
    id: 'riflab-binnen',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Illustration for a children's game, wide landscape format: inside a small bright reef research hut on a tropical island, seen straight on. " +
      'Light turquoise-painted wooden plank walls. On the far left a big glass aquarium with colourful coral and two small striped fish in it. On the far right a round porthole window looking out on a turquoise sea, and below it a small wooden shelf with sea shells, a diving mask and two glass jars. A woven bamboo lamp hangs at the top in the middle. ' +
      'The whole middle of the wall is empty plain planks. Across the whole bottom fifth runs the top of a light wooden work table, seen slightly from above, completely empty. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright turquoise, sand and coral colours, soft cel shading. No people, no text, no letters, no numbers.',
  },
  thing(
    'telbord',
    'A big empty wide rectangular whiteboard with a thick rounded frame of light wood, hanging flat, seen straight from the front. ' +
      'The white surface is completely empty and clean: no lines, no grid, no writing, no magnets. A wide landscape shape, about twice as wide as it is high.',
    { size: 900, trim: true },
  ),
  thing(
    'telblok',
    'One single small wooden toy building block: a cube painted bright turquoise with slightly rounded edges, seen straight from the front so it looks almost like a square, with a thin lighter strip of its top face showing.',
    { size: 160, trim: true },
  ),
  { id: 'telblok-eerst', from: 'telblok', pale: 0.8 },
  // The party on the beach at the end of the game (src/world/reef/ending.ts).
  thing(
    'vlaggetjes',
    'A festive string of small colourful triangle party flags (red, yellow, turquoise, green and orange) hanging in a gentle curve between two thin bamboo poles, each pole stuck upright into a small flat patch of sand. Seen from the front.',
    { size: 520, trim: true },
  ),
  // The cake in the middle of the meeting: Bo stands on its flat top, you carry slices of it to every island.
  thing(
    'feesttaart',
    'One very big round festive party cake with three tiers, standing on a low round wooden cake stand, seen from the front and a little from above. ' +
      'White and pale pink frosting with drips of turquoise icing over the edges, colourful sprinkles, small red strawberries and little sugar sea stars around each tier. ' +
      'The top of the highest tier is a wide, completely flat and empty circle of white frosting: nothing stands on top, no candles, no figure, no decorations on the top surface.',
    { size: 700, trim: true },
  ),
  thing(
    'taartpunt',
    'One single triangular slice of party cake on a small round white paper plate, seen from the side and a little from above: three soft yellow sponge layers with pink cream between them, white frosting on top with a turquoise drip, colourful sprinkles and one small red strawberry on top.',
    { size: 260, trim: true },
  ),
  thing(
    'discobal',
    'One shiny round mirror disco ball made of many small square silver mirror tiles, some tiles catching light in pink, turquoise and yellow glints, with a small silver cap and ring on top. Seen from the front.',
    { size: 320, trim: true },
  ),
];

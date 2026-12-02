import { thing } from '../kit.mjs';

// The pictures of Waterland's look after the dike: five weak spots, the sheep, building the dike in cross-section.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The sheep is the farm's (`schaap`). Four of the five weak spots (crack, wet patch, bare patch, hole) and the
// sheep pen are drawn on the canvas by the layer (src/world/water/dike.ts), as they lie flat on the dike in its
// own green; the dike you build in the screen is drawn there too, as its shape changes.

export default [
  // In the world: the heap you take clay from, the lump you carry, a mole hill on the dike, and Jet's list.
  thing('kleihoop', 'A heap of wet clay: one big rounded mound of smooth, heavy, shiny grey-brown clay with a few thick rounded lumps lying at its foot. A garden spade with a wooden handle is stuck upright into the top of the mound. Seen from the front. Simple and chunky.', { size: 300 }),
  thing('kleikluit', 'One big lump of wet clay: a single chunky, lumpy, irregular clod of smooth shiny grey-brown clay, like a rough ball of modelling clay torn from a bigger heap, with one small glossy highlight. Its surface is plain and smooth: no dents, no lines, no holes, no marks on it. Just the one lump, nothing else.', { size: 200 }),
  thing('molshoop', 'A mole hill: a small cone-shaped heap of dark brown, loose, crumbly earth, with a few crumbs of earth rolled down around its foot and a few short blades of green grass sticking up beside it. Seen from the front, slightly from above. Only the heap of earth: no mole, no animal, no hole.', { size: 200 }),
  thing('dijklijst', 'A wooden clipboard with one sheet of white paper clipped to it. On the paper are five rows under each other: each row is a small empty square checkbox with a short plain grey line beside it. The checkbox of the top row has a big green check mark in it. A short yellow pencil hangs from the clipboard on a string. Seen from the front. No letters, no numbers, no writing.', { size: 220 }),
  // The build screen (src/world/water/DikeScreens.tsx): what the dike is made of, as heaps you drag into it.
  thing('dijkzand', 'A heap of sand: one big rounded cone of light golden-yellow dry sand, with a few tiny darker dots as grains and a little sand trickled out around its foot. Seen from the front. Just the heap of sand, nothing stuck in it.', { size: 260 }),
  thing('dijkgras', 'A stack of grass sods (rolls of turf): three thick rolls of lawn lying in a little pyramid, two below and one on top. Each roll is bright green grass on the outside, and at its round end you see the spiral of the rolled-up layer of brown earth and green grass. Seen from the front, slightly from the side.', { size: 260 }),
  // The build screen's background: the same cut through the land as the height pole's pictures, but with an empty
  // building site where the dike has to come, twice: with the river high (a block of water that ends where the
  // dike will stand) and with the river low. The dike and the wave are drawn over them in the screen.
  {
    id: 'dijkbouw-hoog',
    kind: 'scene',
    aspect: '4:3',
    ref: 'dijk-droog',
    prompt:
      'A new picture in exactly the same art style, outline, colours and flat side view as the reference image: a cut-through side view (a cross-section) of flat low Dutch land beside a river. In this picture there is NO dike, NO hill, NO terrace and NO raised block of sand or earth anywhere. ' +
      'Strictly flat and two-dimensional, like a paper cut-out picture in a children\'s picture book: everything is seen exactly from the side, there is no perspective at all, nothing is seen from above and no top surfaces are visible. ' +
      'The ground is drawn exactly as in the reference image: along the whole bottom of the picture, about one fifth of its height, lies a band of dark brown earth with a few pebbles, the cut-through ground. Its top edge, the ground line, is one straight, perfectly horizontal dark line at exactly the same height all the way from the river on the left to the right edge of the picture. On top of the ground line lies only a very thin strip of short green grass, as thin as the strip of paving stones in the reference image. ' +
      'Above this thin strip of grass, from the river to the cottage, there is nothing at all, only empty light blue sky down to the grass: this wide empty stretch in the middle, three fifths of the picture wide, is a building site where something will be built later. Nothing stands on it: no hill, no dike, no platform, no heap, no block, no tools, no plants, no fence, no stones. ' +
      'Left quarter of the picture: the river at high water, seen from the side as a block of clear blue water standing on a sandy river bed that lies a little lower than the land. Its surface is a gently wavy, level line with small white foam caps, about one sixth of the picture height above the ground line. Its right side is one straight vertical edge, as if an invisible wall holds the water back there. One small orange fish swims in the water and a little green seaweed grows on the river bed. ' +
      'On the far right: one single small, low, one-storey Dutch cottage seen exactly from the front (a flat front view, no side wall visible), standing on the ground line. White plastered wall, one green front door, one window with green shutters, and a steep red tiled roof with a small chimney. It may be cut off a little by the right edge of the picture. ' +
      'The sky is light blue with two soft white clouds high in the picture. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright cheerful colours, soft cel shading. No people, no animals except the one fish, no boat, no text, no letters, no numbers, no arrows, no labels, no measuring pole.',
  },
  {
    id: 'dijkbouw',
    kind: 'scene',
    aspect: '4:3',
    ref: 'dijkbouw-hoog',
    prompt:
      'The same cut-through picture as the reference image: the same flat side view, the same cottage in exactly the same place and the same size, the same ground line with its thin strip of grass at the same height, the same band of brown earth along the bottom, the same sandy river bed on the left, the same sky and clouds, exactly the same art style and outline. Change exactly one thing and keep everything else the same: the river is low now. ' +
      'The block of blue water on the left is gone. Only the low sandy river bed on the left is still filled with a shallow layer of clear blue water, and the flat surface of that water lies exactly as high as the ground line with its strip of grass: not higher. Everywhere above the height of the ground line there is now only empty light blue sky, on the left side of the picture too, just like above the building site in the middle. The small orange fish swims in the shallow water and the seaweed is short. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, soft cel shading. No people, no boat, no text, no letters, no numbers, no arrows, no labels, no measuring pole, no dike, no hill.',
  },
];

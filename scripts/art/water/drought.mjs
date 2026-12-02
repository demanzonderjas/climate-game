import { plant, thing } from '../kit.mjs';

// The pictures of Waterland's dry summer: the weirs, the wet marsh, the water tank sums.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The weirs, the water in the ditches, the marsh drying out and getting wet again, and the tank of the sums
// screen with its water are drawn by the game (their shape changes). The hand wheel of a weir is the existing
// `handwiel`, the reeds you plant the existing `riet`, the rain barrel the existing `regenton`.

/** Drawn after an existing picture of something else, only to get the same style: a dark outline as its outermost edge. */
const LIKE = 'The reference image shows a different object: take over only its art style, outline thickness and colouring. The thick dark-navy outline is the outermost edge: there is no white or light border, rim or halo around it.';
/** The pictures of the water tank sums: one plain thing each, easy to tell apart when they are small. */
const USE = 'Simple and chunky, like a toy, easy to recognise when it is drawn very small. Only this: no room, no wall, no floor, no people.';

export default [
  // In the world: the bed of young reeds at the edge of the marsh, and the village's drinking water tank.
  plant(
    'rietbed',
    'A bed of young reed plants growing close together out of one low, wide, flat patch of dark wet earth: about nine short fresh light-green reed shoots with narrow pointed leaves, in two loose rows, a few of them with a small soft brown plume. ' +
      'The patch of earth is clearly wider than it is tall and lies flat on the ground, with a little glint of water between the shoots. Much wider than it is tall.',
    { ref: 'riet', size: 300 },
  ),
  thing(
    'watertank',
    'A drinking water tank for a small village: a big round upright light-blue metal tank with a slightly domed lid, standing on a low sturdy frame of four short wooden legs. ' +
      'On its front, from top to bottom, a narrow upright glass tube that shows how full it is, half filled with bright blue water. At the bottom of the front a shiny brass tap. One grey pipe goes from the lid down the side. ' +
      'Seen exactly from the front. Taller than it is wide. Simple and chunky, like a toy. No ground, no grass. ' + LIKE,
    { size: 320, ref: 'regenton' },
  ),
  // On the water tank sums screen: a bucket of ten litres (the youngest count in buckets), and what the water of a day goes to.
  thing('liter-emmer', `A light-blue plastic bucket with a thin grey metal handle, standing upright, filled to the brim with clear bright blue water, a small ripple on top. Seen from the front and a little from above. ${USE}`, { size: 200 }),
  thing('liter-douche', `A shiny chrome shower head on a short bent chrome pipe, at the top of the picture, with many straight thin bright blue jets of water spraying down out of it. ${USE}`, { size: 220 }),
  thing('liter-bad', `A white bath tub on four small feet, seen from the side, filled to the rim with bright blue water with a few white foam bubbles on top, and a chrome tap at one end. ${USE}`, { size: 220 }),
  thing('liter-wc', `A clean white toilet with its lid up and a white cistern with a round silver flush button behind it, seen from the side and a little from the front. ${USE}`, { size: 220 }),
  thing(
    'liter-poetsen-kraan',
    `A chrome bathroom tap that is wide open, a thick bright blue stream of water pouring straight down out of it and splashing away, and in front of the stream a light-green toothbrush with a blob of white toothpaste on its bristles, held at a slant. The water just runs away unused. ${USE}`,
    { size: 220, ref: 'tap' },
  ),
  thing(
    'liter-poetsen-beker',
    `A light-green toothbrush with a blob of white toothpaste on its bristles, standing at a slant in a small yellow plastic cup that is half full of clear blue water. There is no tap and no running water. ${USE}`,
    { size: 220 },
  ),
  thing('liter-tuinslang', `A coiled bright green garden hose with a yellow spray nozzle at its end, the nozzle pointing up to the right and spraying a wide fan of bright blue water drops. ${USE}`, { size: 220 }),
  thing('liter-drinken', `A tall clear drinking glass full of fresh blue water, and beside it a small red cooking pan with a lid and two handles. ${USE}`, { size: 220 }),
  thing('liter-was', `A white washing machine seen exactly from the front, with a big round glass door in which blue water and a few coloured clothes are tumbling, and two round knobs at the top. ${USE}`, { size: 220 }),
  thing('liter-afwas', `A light-blue plastic washing-up bowl full of water with white foam, with two clean white plates and a yellow cup standing in it, and a green dish brush leaning on the rim. ${USE}`, { size: 220 }),
];

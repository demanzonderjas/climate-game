import { creature, thing } from '../kit.mjs';
import plastic from './plastic.mjs';
import clear from './clear.mjs';
import warm from './warm.mjs';
import coast from './coast.mjs';
import turtle from './turtle.mjs';
import jelly from './jelly.mjs';
import ending from './ending.mjs';

// The pictures of the Koraalzee as it is rebuilt (docs/koraalzee-plan.md): steps 1 and 2, the island and the dive.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...

/** Animals in the dive view swim past seen from the side: one look for all of them. */
const SWIM = 'Seen exactly from the side, a flat side view, swimming to the right: its head points to the right edge of the picture. Cute and friendly, big eyes.';
/** Coral heads stand on the sand of the dive view, seen from the side. */
const CORAL = 'Seen from the side, standing upright on a small flat patch of pale sand at the very bottom of the picture. No fish, no water, no bubbles.';

/** The dive view's backdrop: what both versions share, so the second can be laid exactly over the first. */
const DEEP =
  'Seen exactly from the side, like a stage backdrop. The bottom fifth of the picture is a gently rolling sandy sea floor that runs from the left edge to the right edge. ' +
  'Far away in the background, small and faded by the water: low hills of coral reef along the sea floor. ' +
  'The middle of the picture, where the diver swims, is open water with nothing in it. At the top, the wavy silver surface of the sea seen from below. ' +
  'The left and right edges of the picture look the same, so the picture can be laid side by side with itself. ' +
  'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail. No fish, no animals, no people, no divers, no boats, no plastic, no text.';

export default [
  // ---- on the island ----
  // The outrigger canoe you paddle over the lagoon (src/world/reef.ts). Drawn going right; mirrored going left.
  thing(
    'kano',
    'A small wooden outrigger canoe floating empty, seen exactly from the side (a flat side view), its pointed bow on the right. ' +
      'A long narrow warm-brown wooden hull with a white stripe along it, and beside it, behind it, one slim pale float connected to the hull by two curved wooden poles. ' +
      'Nobody in it, no paddle, no water.',
    { size: 520, trim: true },
  ),
  thing('peddel', 'One single wooden canoe paddle standing upright: a long straight round shaft with a small T-grip at the top and a wide leaf-shaped blade at the bottom, warm light-brown wood, the tip of the blade painted orange.', { size: 360, trim: true }),
  // A buoy to dive from: you swim (or paddle) to it and go down.
  thing(
    'duikboei',
    'A round orange-and-white striped float buoy bobbing in the water, only its upper half above the water line, with a short pole on top carrying a small square red flag with one white diagonal stripe (the diver-down flag). ' +
      'A small ring of white ripples around it. Seen from the front, a little from above.',
    { size: 320 },
  ),
  thing(
    'boothuis',
    "Kai's boathouse on a tropical beach: a small open wooden shed on short stilts, with a thatched palm-leaf roof, a wide open front, " +
      'two wooden paddles and a coil of rope hanging on the back wall, a life ring on the side. Seen from the front, slightly from above.',
    { size: 520 },
  ),
  thing(
    'riflab',
    "Lani's reef lab: a small bright white tropical research hut with a turquoise door, a round porthole window, a small solar panel on the flat roof " +
      'and a big glass fish tank with colourful coral visible through a wide side window. Seen from the front, slightly from above.',
    { size: 520 },
  ),
  thing(
    'duikrek',
    'A wooden rack standing on the sand with diving gear hanging on it: two diving masks with yellow snorkels and two pairs of big orange swimming flippers, hanging from pegs. Seen from the front.',
    { size: 360 },
  ),
  thing(
    'havenschaal',
    'A big old harbour scale: a sturdy wooden frame like a gallows, from its crossbar hangs a big round brass spring scale with a plain white dial and one black pointer, and under it a big iron hook. ' +
      'The dial is completely empty: no numbers, no marks. Seen from the front.',
    { size: 420 },
  ),
  // The scales by the lagoon face the water: the dial and the hook hang out over it.
  { id: 'havenschaal-l', from: 'havenschaal', mirror: true },
  thing('duiklei', "A diver's writing slate: a rectangular white plastic board with rounded corners, a yellow pencil tied to it with a thin string, a few water drops on it. Empty: nothing written on it.", { size: 360 }),
  // One half of the net scissors (CutFree.tsx draws two, one mirrored, that open and close round the screw).
  thing(
    'netschaar-helft',
    'Exactly one half of a pair of chunky safety scissors, lying perfectly horizontal, seen flat from the side: on the left one big round orange plastic finger loop, ' +
      'in the middle one small round silver screw, and to the right of the screw one short straight grey steel blade with a rounded tip pointing exactly to the right. ' +
      'Only this one half: no second blade, no second loop.',
    { size: 320, trim: true },
  ),
  thing('netschaar', 'A pair of chunky safety scissors for cutting fishing net, with big round orange plastic handles and short rounded blades. Seen from the side, closed.', { size: 280 }),

  // ---- the dive view (src/world/reef/ReefDive.tsx) ----
  { id: 'duik-rif', kind: 'scene', aspect: '16:9', prompt: `Background illustration for a children's game, wide landscape format: under water in a clear, bright turquoise tropical lagoon. ${DEEP} Sun rays slant down through the clear water.` },
  {
    id: 'duik-rif-ziek',
    kind: 'scene',
    aspect: '16:9',
    ref: 'duik-rif',
    prompt:
      'The same picture as the reference image: the same sea floor, the same reef hills in exactly the same places and sizes, the same art style. ' +
      'But now the water is sick. Change only these things: the water is a dull murky grey-green instead of turquoise, hazy so the far reef hills are hard to see, ' +
      'the far reef hills are bleached pale white and grey, and the sun rays are faint. No plastic, no animals, no text.',
  },
  // Coral heads that stand on the sand in the dive view: healthy, and bleached (derived, the colour drained out).
  thing('rif-tak', `A branching staghorn coral head in warm orange and coral red. ${CORAL}`, { size: 420 }),
  thing('rif-brein', `A round brain coral, a big dome with winding grooves, in mustard yellow and green. ${CORAL}`, { size: 420 }),
  thing('rif-waaier', `A sea fan coral: a wide flat lacy fan on a short stem, deep red and orange. ${CORAL}`, { size: 420 }),
  thing('rif-tafel', `A table coral: a wide flat plate of coral on a thick short stem, turquoise blue with yellow tips. ${CORAL}`, { size: 420 }),
  { id: 'rif-tak-wit', from: 'rif-tak', pale: 0.92 },
  { id: 'rif-brein-wit', from: 'rif-brein', pale: 0.92 },
  { id: 'rif-waaier-wit', from: 'rif-waaier', pale: 0.92 },
  { id: 'rif-tafel-wit', from: 'rif-tafel', pale: 0.92 },
  // The reef animals of the first count and the creature cards (vis, clownvis, schildpad, zeepaardje, krab and zeester exist).
  creature('papegaaivis', `A cute parrotfish: a chunky fish in bright turquoise and green with pink-free yellow patches and a beak-like mouth. ${SWIM}`, { size: 360 }),
  creature('rog', `A cute spotted eagle ray: a dark blue flat diamond-shaped body with white spots, wide wings and a long thin tail. ${SWIM}`, { size: 400 }),
  creature('octopus', `A cute small orange octopus with eight curly arms trailing behind it. ${SWIM}`, { size: 360 }),
  creature('heremietkreeft', 'A cute hermit crab peeking out of a spiral sea snail shell, the shell sand-coloured with brown stripes, little red legs and claws. Seen from the side, walking to the right.', { size: 320 }),
  creature('rifhaai', `A cute young blacktip reef shark: a slim grey shark with a white belly and black tips on its fins, friendly and small, mouth closed. ${SWIM}`, { size: 400 }),
  creature('schildpad-zij', `A cute green sea turtle: a brown-green patterned shell, four flippers spread wide. ${SWIM}`, { size: 400 }),
  creature('vis-zij', `A cute small yellow reef fish with blue stripes. ${SWIM}`, { size: 280 }),
  // The later jobs, one list per part.
  ...plastic,
  ...clear,
  ...warm,
  ...coast,
  ...turtle,
  ...jelly,
  ...ending,
];

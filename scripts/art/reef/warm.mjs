// eslint-disable-next-line no-unused-vars
import { creature, plant, thing } from '../kit.mjs';

// The pictures of the Koraalzee's warm part (src/world/reef/warm.ts): the warm sea, white coral, the sour-sea
// test, the snail's shell and the coral nursery. Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// Reused: koraal, koraal-wit, koraalstekje, thermometer(-leeg), duikboei, the dive coral rif-* and rif-*-wit (the
// nursery pieces and the gaps of the reef jigsaw are those, small).

/** The screens' backdrops: a stage with the middle left empty for what the screen draws. */
const STAGE = 'Modern flat cartoon style for a children’s game, bold rounded shapes, soft cel shading, low detail. No people, no animals, no text, no letters, no numbers.';

export default [
  // ---- the coral on the map: pale (derived) and overgrown with algae (dirty water on white coral) ----
  { id: 'koraal-bleek', from: 'koraal', pale: 0.55 },
  thing(
    'koraal-alg',
    'The same coral piece as in the reference image (the same shape, rock and outline), but bleached pale white and grey and overgrown with a thick fuzzy coat of slimy olive-green and brown algae hanging from its branches.',
    { ref: 'koraal-wit' },
  ),

  // ---- the backdrops of the screens ----
  {
    id: 'riflab-warm',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration, wide landscape format: inside a small bright tropical reef research lab. The bottom quarter is a long light wooden lab bench that runs from the left edge to the right edge, its top empty. " +
      'Behind it a pale turquoise wall with a big round porthole window on the left showing the sunny blue lagoon, and on the right a low shelf with a few sea shells, a coiled rope and a potted plant. ' +
      `The middle of the picture above the bench is plain empty wall, with nothing on it. ${STAGE}`,
  },
  {
    id: 'boei-zee',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      'Background illustration, wide landscape format: a split view of a calm tropical lagoon cut through at the waterline, seen exactly from the side. ' +
      'The top third is a bright sunny sky with two small white clouds above a flat straight water surface that runs across the whole picture. ' +
      'Below the waterline, the bottom two thirds are clear turquoise water, lighter near the surface, with soft sun rays, and at the very bottom a strip of pale sand with small faded coral far away. ' +
      `The middle of the picture is open water with nothing in it. No boats, no buoys. ${STAGE}`,
  },

  // ---- inside Lani's lab (WarmLab.tsx): one room with each experiment at its own place, tapped where it stands ----
  {
    id: 'riflab-proeven',
    kind: 'scene',
    aspect: '16:9',
    ref: 'riflab-binnen',
    prompt:
      "Illustration for a children's game, wide landscape format: the same small reef research hut as in the reference image, the same light turquoise plank walls, the same bamboo lamp, the same style, but now set up with four separate experiment stations, each clearly apart from the others with open wall between them. " +
      'Station 1, on the far left: the same big glass aquarium with colourful coral and two small striped fish, and a big magnifying glass on a stand in front of it. ' +
      'Station 2, high on the back wall in the middle: a big wooden-framed chart board with a simple bar chart drawn on it, a few blue bars and a few taller red bars, and one dashed orange line across it. No numbers, no letters on it. ' +
      'Station 3, on the right side of the light wooden work table at the bottom: two tall clear glass jars side by side, one with blue water and one with yellow water, and a small dropper bottle beside them. ' +
      'Station 4, on the wooden shelf on the right wall below the round porthole: a small glass jar with a cute sea snail with a spiral shell inside it, and a piece of white chalk rock beside it. ' +
      'The left half of the work table is empty. Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright turquoise, sand and coral colours, soft cel shading. No people, no text, no letters, no numbers.',
  },

  // ---- the coral up close (CoralClose): a polyp with its tiny plants, and the same one white ----
  thing(
    'poliep',
    'A big close-up of one single cute coral polyp, like a small soft flower on a short fat tube: a ring of eight plump rounded tentacles around a small mouth on top. ' +
      'Its soft see-through body is warm golden brown, and it is speckled all over with many tiny round golden-brown and green dots: the tiny plants that live inside it. ' +
      'It stands on a small piece of pale rock. Seen from the side.',
    { size: 520 },
  ),
  { id: 'poliep-wit', from: 'poliep', pale: 0.96 },
  thing('warmteknop', 'A big round chunky control knob seen straight from the front: a thick red rim with ridges around it, a white face, and one bold dark pointer line from the middle to the top edge. Nothing else.', { size: 320 }),

  // ---- the sour-sea test (SourSea) ----
  thing('proefpot-blauw', 'A tall clear glass jar with straight sides and a thick rim, filled almost to the top with clear bright blue water. Seen exactly from the front. Nothing in it.', { size: 360 }),
  thing(
    'proefpot-geel',
    'The same glass jar as in the reference image (identical shape, size, outline and position), but the water in it is clear bright lemon yellow instead of blue. Nothing in it.',
    { ref: 'proefpot-blauw', size: 360 },
  ),
  thing('kleurdruppel', 'A small brown glass dropper bottle with a black rubber squeeze teat on top, and a single blue drop hanging from the tip. Seen from the front.', { size: 260 }),
  thing('luchtpomp', 'An upright hand air pump like a bicycle pump: a red tube standing on a small foot, with a black T-handle on top, and a thin clear hose coming out of the bottom. Seen from the front.', { size: 320 }),
  thing('co2-fles', 'A small grey metal gas bottle standing upright, with a round black valve wheel on top and a thin clear hose coming out of the valve. Seen from the front. No text on it.', { size: 300 }),

  // ---- the snail's shell (ShellBuild) ----
  creature(
    'zeeslak',
    'A cute small sea snail seen exactly from the side, crawling to the right: a soft pale orange body with two little feelers and friendly big eyes, carrying a big pointed spiral shell, cream-white with light brown bands.',
    { size: 420 },
  ),
  thing('kalkblok', 'One small cream-white block of chalk with rounded corners and a slightly rough surface, like a sugar cube. Seen a little from above.', { size: 200 }),

  // ---- the coral nursery (job kweek) ----
  thing(
    'kweektafel',
    'An underwater coral nursery table, seen exactly from the side: a low rectangular frame of light grey metal tubes standing on four short legs, with three tight horizontal ropes across its top. Empty: nothing hanging on it. No water, no fish.',
    { size: 460, trim: true },
  ),
  thing('koraalborstel', 'A small scrubbing brush with a long yellow wooden handle and a short block of stiff white bristles at one end. Seen from the side.', { size: 260 }),
  thing('algenpluk', 'A small fuzzy tuft of slimy olive-green and brown algae, like a little messy wig of soft threads. Seen from the side.', { size: 220 }),
];

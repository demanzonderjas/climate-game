import { thing } from '../kit.mjs';

// The pictures of the Koraalzee's clear part (src/world/reef/places.ts): job 5 `water`, the filter test in
// Lani's lab and the reed filter in the village. Spread into ./index.mjs. Reused: afvoerpijp (the drain
// pipe), riet and rietbed (the reeds you plant), graafschep (the spade).
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...

/** The funnels of the filter test: one empty funnel, and the same one filled three ways. */
const FUNNEL =
  'A big clear glass lab funnel standing upright, seen exactly from the front: a wide cone at the top that narrows to a short thin straight spout at the bottom. ' +
  'The glass is very light blue and see-through with a white shine on the left. Taller than it is wide. Nothing else: no stand, no table, no water.';
const SAME_FUNNEL = 'The same glass funnel as in the reference image: the same shape, size, angle, outline and art style, seen exactly from the front. Nothing else: no stand, no table, no water.';
/** The filter pit on the map: one pit, then the same pit filled. */
const SAME_PIT =
  'The same rectangular pit as in the reference image: exactly the same shape, size, angle, earthen rim, outline and art style. No grass, no people, no tools, no water.';
/** The buckets you carry to the pit, after the light-blue bucket of Waterland's water tank. */
const SAME_BUCKET = 'The same light-blue plastic bucket with the thin grey metal handle as in the reference image (identical shape, colour, handle, angle and art style), standing upright.';

export default [
  // ---- Lani's lab: the filter test (src/world/reef/ClearFilter.tsx) ----
  {
    id: 'filterproef',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: inside a small bright tropical research lab by the sea. " +
      'Across the whole bottom third of the picture runs a long sturdy light wooden workbench seen exactly from the front; its top is completely empty and clear. ' +
      'Behind it a pale turquoise wooden wall with a round porthole window showing a turquoise lagoon and a palm tree, a high shelf with a few small glass jars, shells and a potted plant, ' +
      'and on the right a small aquarium with colourful coral. The middle of the picture, just above the workbench, is calm empty wall. ' +
      'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail, warm sunny light. No people, no text, no funnels, nothing standing on the workbench.',
  },
  thing('trechter', FUNNEL, { size: 300, trim: true }),
  thing('trechter-grind', `${SAME_FUNNEL} Now the cone of the funnel is filled to the top with chunky grey and brown gravel pebbles, seen through the glass and heaped a little above the rim.`, { ref: 'trechter', size: 300, trim: true }),
  thing('trechter-zand', `${SAME_FUNNEL} Now the cone of the funnel is filled to the top with fine light yellow sand, seen through the glass, the sand smooth and a little heaped above the rim.`, { ref: 'trechter', size: 300, trim: true }),
  thing(
    'trechter-riet',
    `${SAME_FUNNEL} Now the cone of the funnel is filled to the top with dark wet earth, and a small young living reed plant grows upright out of that earth: a few slender fresh green stalks with narrow leaves, ` +
      'its white roots visible through the glass spreading in the earth. The plant is rooted in the earth inside the funnel.',
    { ref: 'trechter', size: 300, trim: true },
  ),
  thing(
    'filterpot',
    'An empty clear glass jar with straight sides and no lid, seen exactly from the front: a thick round rim at the top, a flat bottom, very light blue see-through glass with a white shine on the left side. ' +
      'Completely empty: no water, no label. Taller than it is wide.',
    { size: 280, trim: true },
  ),
  thing(
    'kan-troebel',
    'A big clear glass jug with a round handle on the right and a pouring spout on the left, full of murky dirty water: cloudy brown-green, with little bits of mud, leaves and specks floating in it. Seen from the side.',
    { size: 300, trim: true },
  ),
  // ---- the reed filter in the village (src/world/reef/clear.ts) ----
  thing('emmer-grind', `${SAME_BUCKET} It is filled to the brim with chunky grey and brown gravel pebbles, heaped a little above the rim. Seen from the front and a little from above.`, { ref: 'liter-emmer', size: 220 }),
  thing('emmer-zand', `${SAME_BUCKET} It is filled to the brim with fine light yellow sand, heaped a little above the rim. Seen from the front and a little from above.`, { ref: 'liter-emmer', size: 220 }),
  thing(
    'filterput',
    'A freshly dug empty rectangular pit in the ground with rounded corners, seen from the front and clearly from above so we look down into it: dark brown earth walls and a dark earth bottom, ' +
      'a low rim of loose brown earth all around its edge. Much wider than it is tall. Only the pit and its rim of earth: no grass, no people, no tools, no water.',
    { size: 360, trim: true },
  ),
  thing('filterput-grind', `${SAME_PIT} Now the pit is filled halfway up with chunky grey gravel pebbles, so the gravel lies flat in the bottom and the brown earth walls show above it.`, { ref: 'filterput', size: 360, trim: true }),
  thing('filterput-zand', `${SAME_PIT} Now the pit is filled right up to its rim with smooth flat light yellow sand, raked level.`, { ref: 'filterput', size: 360, trim: true }),
  thing(
    'pijpstuk',
    'One straight round grey plastic drain pipe, lying perfectly horizontal, seen exactly from the side: a long even tube, at each end a slightly wider grey collar. Much wider than it is tall. Nothing else: no water, no ground.',
    { size: 360, trim: true },
  ),
  // Algae growing on the coral while the water is dirty (drawn over the coral heads in the lagoon).
  thing(
    'algen',
    'A soft clump of slimy bright green algae: many thin wavy green threads and a few small round green blobs, hanging and drooping like a wig, a little see-through at the tips. Seen from the side. No rock, no coral, no water.',
    { size: 220, trim: true },
  ),
];

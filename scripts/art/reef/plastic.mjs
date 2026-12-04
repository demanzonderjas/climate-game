import { creature, thing } from '../kit.mjs';

// The pictures of the Koraalzee's plastic part (src/world/reef/places.ts). Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// Reused: bottle, zak, rietje, slipper (the drifting plastic), bin-pmd (the beach bins), banana, newspaper,
// drijftak, can, net (the time line), vis-zij, pelikaan (the food chain), waterput, palm, steen (the trail).

/** The things of the village and the creek are seen from the front, a little from above, as the island's other props. */
const FRONT = 'Seen from the front, slightly from above.';

export default [
  // ---- the village by the creek's head ----
  // One house, with a red roof so the pipeline can paint the other two roofs another colour.
  thing(
    'dorphuis',
    'A small cheerful tropical village house: pale cream wooden plank walls, a bright red corrugated tin roof, a small wooden porch with two steps, ' +
      `one blue door and two square windows with open blue shutters, a little flowering bush growing in the ground beside the steps. ${FRONT}`,
    { size: 420 },
  ),
  { id: 'dorphuis-b', from: 'dorphuis', hue: 200 },
  { id: 'dorphuis-c', from: 'dorphuis', hue: 135 },
  // Where the village's drain runs out into the creek: rain from the streets, and what lies in them.
  thing(
    'regenput',
    'The end of a round concrete drain pipe sticking out of a low grey stone wall on a riverbank: an open dark round pipe mouth, ' +
      'a thin trickle of clear water running out of it, and a crumpled plastic bottle and a plastic straw caught at the mouth. ' +
      `No grate on it. ${FRONT}`,
    { size: 360 },
  ),
  {
    id: 'regenput-rooster',
    ref: 'regenput',
    prompt:
      'The same picture as the reference image: the same stone wall and the same concrete pipe end, same size, same place, same art style and outline. ' +
      'Change only this: a round dark-grey iron grate with thick crossed bars is now fitted over the pipe mouth, bolted to the wall, and the plastic bottle and straw are gone. ' +
      'A thin trickle of clear water still runs out through the bars. No text.',
    size: 360,
  },
  thing('rooster', 'A round dark-grey iron grate for a drain pipe: a thick ring with crossed bars in a grid, four bolt holes on the rim. Seen from the front, standing upright.', { size: 280 }),
  // The village's bin, overflowing; and the same bin once it has a lid.
  thing(
    'vuilbak-vol',
    'A green metal public street bin on a short post, with no lid, overflowing: plastic bottles, a plastic bag, a crisp packet and straws piled up out of the top, ' +
      `one plastic bag and a bottle falling over the side in the wind. ${FRONT}`,
    { size: 360 },
  ),
  {
    id: 'vuilbak-dicht',
    ref: 'vuilbak-vol',
    prompt:
      'The same picture as the reference image: the same green metal street bin on the same post, same size, same place, same art style and outline. ' +
      'Change only this: it now has a closed rounded green lid on a hinge with a small flap to put rubbish in, and nothing sticks out or falls out any more: all the plastic is gone. No text.',
    size: 360,
  },
  thing('deksel', 'A rounded green metal lid for a street bin, with a small swinging flap in the middle and a hinge at the back. Seen from the front, slightly from above.', { size: 260 }),
  // One float of the floating boom across the creek's mouth (the boom is a row of them on a rope).
  thing(
    'drijver',
    'One bright orange cylindrical floating barrier float, lying on its side, with a short yellow rope coming out of both ends and a short dark plastic curtain hanging under it. ' +
      'Seen from the side, slightly from above.',
    { size: 260, trim: true },
  ),

  // ---- the trail of the bottle (BottleTrail.tsx): land seen from above, the streams are drawn over it ----
  {
    id: 'kreek-boven',
    kind: 'scene',
    aspect: '4:3',
    prompt:
      "Background illustration for a children's game: a green tropical island landscape seen from straight above, like a map. " +
      'Soft rolling green grass with lighter and darker patches, a few round bushes and small palm trees scattered near the edges, ' +
      'a thin strip of pale sandy beach along the bottom edge and a little turquoise sea below it. ' +
      'The middle of the picture is open grass. No rivers, no streams, no roads, no paths, no houses, no people, no animals, no text. ' +
      'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail.',
  },

  // ---- Lani's reef lab, inside (Sieve, FoodChain, TimeLine) ----
  {
    id: 'kruimel-lab',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: inside a small bright tropical reef research lab, seen from the front. " +
      'In the front a big light wooden work table runs across the whole bottom third of the picture, its top completely empty. ' +
      'Behind it a turquoise wall with a round porthole window showing blue sea, wooden shelves with glass jars of shells and sand, and a big glass fish tank with colourful coral. ' +
      'Bright and friendly. No people, no text. Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail.',
  },
  thing('zeef', 'A round beach sieve: a wide wooden rim with a fine metal wire mesh across the bottom and a short wooden handle, empty. Seen from slightly above.', { size: 320 }),
  {
    id: 'zeef-zand',
    ref: 'zeef',
    prompt:
      'The same picture as the reference image: the same round sieve, same size, same art style and outline. ' +
      'Change only this: the sieve is now full with a heap of pale wet beach sand, with a few tiny shells and tiny coloured bits in it. No text.',
    size: 320,
  },
  // What is left in the sieve, seen big under the magnifier: four kinds, the plastic in three colours.
  thing('kruimel-zand', 'One single grain of beach sand seen hugely magnified: a smooth rounded pebble of pale see-through golden quartz with a soft shine.', { size: 220 }),
  thing('kruimel-schelp', 'One tiny broken-off piece of a scallop seashell seen hugely magnified: a flat fan-shaped fragment, white and pale orange, with strong ribs fanning out from its point and one jagged broken edge. Clearly a piece of shell, not an egg.', { size: 220 }),
  creature('kruimel-diertje', 'One tiny sea creature from the sand seen hugely magnified: a small see-through pale amber sand hopper (an amphipod) with a curved body, many little legs and two antennae. Cute, with two tiny black eyes.', { size: 220 }),
  thing('kruimel-plastic', 'One tiny broken piece of hard plastic seen hugely magnified: a bright red flat jagged fragment with sharp corners and one smooth worn side.', { size: 220 }),
  { id: 'kruimel-plastic-blauw', from: 'kruimel-plastic', hue: 210 },
  { id: 'kruimel-plastic-groen', from: 'kruimel-plastic', hue: 120 },
  creature('plankton', 'A cute tiny sea plankton creature seen hugely magnified: a see-through pale green copepod with a round body, two long feathery antennae and a little forked tail. Big friendly eyes.', { size: 260 }),
  // The food chain's big fish: clearly bigger and hungrier than vis-zij, and with an eye (the old 'vis' had none).
  creature(
    'grote-vis',
    'A cute big grouper fish: a large chunky body in warm brown and orange with paler round spots, a wide mouth, ' +
      'one big round friendly eye with a black pupil and a white shine clearly visible near the front of the head, spiny back fin. ' +
      'Seen exactly from the side, a flat side view, swimming to the right: its head points to the right edge of the picture.',
    { size: 420 },
  ),
];

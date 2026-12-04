import { creature, PLANTED, thing } from '../kit.mjs';

// The pictures of the Koraalzee's coast part (src/world/reef/places.ts): job 8 `kust`. Spread into ./index.mjs.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// Reused: g-mangrove (the grown mangrove, from the shop: rooted, its stilt roots showing), graafschep (the spade),
// leaf (a fresh green leaf in the mud sample), duikboei (the buoy over the meadow), zeepaardje, rifhaai, vis-zij.

/** Mangroves grow in grey-brown tidal mud, seagrass in pale sea sand. */
const IN_MUD = PLANTED.replace('patch of brown earth', 'patch of wet grey-brown mud');
const IN_SAND = PLANTED.replace('patch of brown earth', 'patch of pale sea sand');
/** Animals in the roots are seen from the side, like the dive view's. */
const SWIM = 'Seen exactly from the side, a flat side view, swimming to the right: its head points to the right edge of the picture. Cute and friendly, big eyes.';

export default [
  // ---- the creek bank (the map and the planting screen) ----
  // A young mangrove you plant: it grows into g-mangrove on the map.
  thing(
    'mangrove-kiem',
    `A very young mangrove seedling: one thin upright green-brown stem with four glossy oval green leaves at the top, and at its foot three or four tiny curved brown stilt roots arching into the ground. ${IN_MUD}`,
    { ref: 'g-mangrove', size: 240 },
  ),
  // What you carry: a tray of seedlings from the crate by the creek.
  thing(
    'mangrove-bak',
    'A shallow wooden planting tray, a flat open wooden box with a rope handle at each end, filled to the rim with wet grey-brown mud. ' +
      'Six very young mangrove seedlings grow in it in two neat rows: each a thin upright stem with a few glossy oval green leaves, rooted in the mud. Seen from the front, slightly from above.',
    { size: 240 },
  ),
  // The planting screen: one bank of the creek seen from the side at low tide. The screen lays it twice,
  // the second mirrored, so the two banks meet at the water in the middle.
  {
    id: 'kreek-oever',
    kind: 'scene',
    aspect: '4:3',
    prompt:
      "Background illustration for a children's game: one bank of a small tropical creek seen exactly from the side, cut through like a slice, at low tide, under a bright blue sky. " +
      'On the left third: high dry land, pale sand with green grass on top and one small palm tree at the far left edge. ' +
      'In the middle: a wide, gently sloping bank of wet, shiny grey-brown mud going down from the dry land to the right, with a few small puddles and crab holes, completely bare: no plants, no roots, no trees on the mud. ' +
      'On the right fifth, at the bottom: the low water of the creek, calm and blue-green, reaching the right edge of the picture. ' +
      'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail. No people, no animals, no text.',
  },
  // ---- the roots (hide and seek) ----
  {
    id: 'mangrove-wortels',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: under water in a calm mangrove creek, seen from the side. " +
      'Many curved brown mangrove stilt roots arch down from the surface at the top into the soft muddy sand at the bottom, all across the picture, like a forest of arches, with gaps of open green-blue water between them. ' +
      'The water is clear, a little green, with soft rays of light from the surface above. ' +
      'Modern flat cartoon style, bold rounded shapes, soft cel shading, low detail. No fish, no animals, no people, no text.',
  },
  // In front of the fish: a cluster of the same roots, cut out, so a fish can hide behind it.
  thing(
    'wortel-boog',
    'A cluster of four thick curved brown mangrove stilt roots, seen from the side: they come down from the top edge of the picture and arch out, each ending in the ground at the bottom, like the legs of a spider. ' +
      'Only the roots: no leaves, no trunk crown, no ground, no water.',
    { size: 420, trim: true },
  ),
  // The young fish that grow up in the roots.
  creature('jonge-vis', `A cute small young snapper fish: a slim silver fish with one yellow stripe along its side and a pale yellow tail. ${SWIM}`, { size: 240 }),
  creature('jonge-baars', `A cute small young grouper fish: a round little fish, brown with white spots. ${SWIM}`, { size: 240 }),
  // ---- the meadow (the dive) ----
  thing(
    'zeegras',
    `A tuft of seagrass growing under water, seen from the side: a dense bunch of long, flat, ribbon-like bright green blades growing upright from the sea floor and swaying gently at their tips. ${IN_SAND}`,
    { ref: 'g-sunflower', size: 260 },
  ),
  // ---- the mud sample ----
  // A core of mangrove mud in a clear tube: the deeper, the older and darker, with old leaves in it (CoastMud.tsx
  // knows where its layers are).
  thing(
    'modderkern',
    'A long clear plastic tube standing upright, about five times as tall as it is wide, completely filled with mud in layers: ' +
      'at the top a thin layer of light brown mud with a fresh green leaf in it, below that brown mud with brown old leaves, ' +
      'then dark brown mud with dark crumbly bits of leaves, and at the bottom almost black mud. The layers are clearly visible through the clear tube. Seen from the front.',
    { size: 520, trim: true },
  ),
];

import { thing } from '../kit.mjs';

// The branch jam screen (src/world/DriftJam.tsx): fishing branches that a storm blew into a waterway out with
// the boat hook, from the punt. The jam itself is laid by the game, from the two long branches below.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs vaart-boven tak-recht tak-krom pikhaak

/** Drawn after the floating branch, to get the same branch and the same style. */
const SAME = 'The same kind of branch as in the reference image: the same dark brown bark, the same green leaves, the same duckweed, the same outline thickness and art style.';

export default [
  {
    id: 'vaart-boven',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format, seen from straight above (a flat top-down view, like a map): a straight Dutch waterway running from the left edge to the right edge through flat green meadows. " +
      'The water is a wide band of calm blue water across the whole middle of the picture, from about one quarter of the height to about three quarters, with a few soft lighter ripples and a few small round green duckweed patches near the banks. ' +
      'Above and below the water: bright green grassy banks with a soft muddy edge along the water, a few tufts of reed and yellow flowers right at the very top and very bottom edges of the picture. ' +
      'The whole band of water is empty: no boats, no branches, no bridges, no animals, no people. ' +
      'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, bright cheerful colours, soft cel shading, low detail. No text, no numbers, no arrows.',
  },
  thing(
    'tak-recht',
    `${SAME} Now it is a long, thin, almost straight branch lying perfectly horizontal, from the left edge of the picture to the right edge: thick end on the left, thinner towards the right, with two short side twigs and a few green leaves near the right end and one little clump of duckweed on it. Seen from straight above. Very much wider than it is tall.`,
    { size: 420, trim: true, ref: 'drijftak' },
  ),
  thing(
    'tak-krom',
    `${SAME} Now it is a long, thin, slightly bent branch lying horizontal, from the left edge of the picture to the right edge: a gentle bend in the middle, thick end on the left, a small fork with three green leaves at the right end, a few reed stalks caught around its middle. Seen from straight above. Very much wider than it is tall.`,
    { size: 420, trim: true, ref: 'drijftak' },
  ),
  thing(
    'pikhaak',
    'A boat hook for pulling things out of the water, standing upright: a long straight light wooden pole with, at its bottom end, a shiny grey metal head with one straight point and one curved hook bending to the side. Seen exactly from the side. Very much taller than it is wide. No water, no rope.',
    { size: 300, trim: true, ref: 'graafschep' },
  ),
];

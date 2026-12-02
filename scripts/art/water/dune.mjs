import { PLANTED, thing } from '../kit.mjs';

// The pictures of Waterland's coast: the fan test, marram grass, sand fences, the tide gate.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The dunes themselves, the sand that blows, the trampled tracks, the doors of the tide gate and the tide
// gauge are drawn by the game (src/world/water/dune.ts): they change with what you do and with the weather.

/** Marram grass grows in dune sand, not in dark earth. */
const IN_SAND = PLANTED.replace('patch of brown earth', 'patch of pale yellow dune sand');

export default [
  // Planted over the bare dunes, three tufts to a patch; also in the fan test screen.
  thing(
    'helmgras',
    `A tuft of marram grass, the tough grass of the sand dunes: a dense bunch of many long, thin, stiff, pale grey-green grass blades growing upright and arching outwards at their tips, with a few pale straw-yellow seed spikes standing straight up among them. ${IN_SAND}`,
    { ref: 'g-sunflower', size: 240 },
  ),
  // What you carry over the dunes: young plants, still rooted in their sand.
  thing('helmgras-bak', 'A shallow wooden planting tray, a flat open wooden box with a rope handle at each end, filled to the rim with pale sandy earth. Six small young marram grass plants grow in it in two neat rows: each one a small upright tuft of thin pale grey-green grass blades, rooted in the sand. Seen from the front, slightly from above.', { size: 240 }),
  // Where the trays come from.
  thing('helmgras-kar', 'A sturdy wooden handcart with two big wooden wheels and a long handle, loaded with three flat wooden trays full of pale sandy earth in which many small young tufts of pale grey-green marram grass grow. Seen from the side, slightly from above.', { size: 300 }),
  // A sand fence: the wind drops its sand behind it.
  thing('stuifscherm', 'A short length of low sand fence for the dunes: many thin upright brushwood sticks of weathered light brown willow standing closely side by side, tied together by two horizontal wires, between two slightly thicker round wooden posts. It stands upright. Clearly wider than it is tall. Seen from the front, slightly from above. Only the fence: no sand, no ground, no plants.', { size: 280 }),
  // Closes a short cut over the dunes. A pictogram, so it reads the same in every language.
  thing('duinbord', 'A low sign on a short round wooden post: a round white sign with a thick red rim, and on it a simple black pictogram of two shoe footprints with one thick red diagonal bar across them. Seen from the front. No text, no letters, no numbers anywhere.', { size: 220 }),
  // The fan test, as it stands in the dunes.
  thing('windproef', 'A sturdy low wooden work table standing outdoors. On it, from left to right: a small round pale blue electric table fan with a wire cage that faces to the right, and next to it on a flat wooden board two low round heaps of pale yellow sand side by side: the first heap is bare, the second has a tuft of grey-green grass growing on top. Seen from the front, slightly from above.', { size: 320 }),
  // The fan in the fan test screen (src/world/water/DuneWind.tsx): it blows to the right.
  thing('ventilator', 'A big round electric fan seen exactly from the side, blowing to the right: a pale blue round housing with a domed wire cage on its right side through which three white blades show, a short sturdy neck, a heavy round pale blue foot with one big red round switch button on it. Chunky, like a toy.', { size: 320 }),
  // Behind the fan test and the tide gate screens: the dunes by the sea, calm and pale so what lies over it stands out.
  {
    id: 'duinzee',
    kind: 'scene',
    aspect: '4:3',
    prompt:
      "Background illustration for a children's game, landscape format: a calm, wide view of Dutch sand dunes by the sea on a bright day. " +
      'The lower two thirds: soft rolling dunes of pale yellow sand, with scattered tufts of grey-green marram grass on their tops and a narrow sandy path winding between them. ' +
      'Above the dunes a thin strip of calm blue sea with a few tiny white wave caps, and a wide light-blue sky with three soft white clouds. Two small white seagulls far away in the sky. ' +
      'Everything is pale, soft and low in contrast, with large calm areas, so that things laid over the picture stand out. ' +
      'Modern flat cartoon style, bold rounded shapes with a thin clean dark-navy outline, cheerful colours, soft cel shading. No people, no buildings, no fences, no text, no letters, no numbers.',
  },
  // The wheel that moves the doors of the tide gate.
  thing('sluiswiel', 'The handwheel of a lock gate: a sturdy dark green cast-iron pedestal on a small grey stone base, with one big round red handwheel with four spokes and a wooden grip mounted on its front. Chunky, like a toy. Seen from the front.', { size: 240 }),
];

import { thing } from '../kit.mjs';

// The pictures of Waterland's pole-jump game (fierljeppen) over the ditches: open at all times, not a job.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...

/** The same words for both backdrops of the game, so the second one can be laid exactly over the first. */
const POLDER_LOOK =
  'Modern flat cartoon style, bold rounded shapes with a clean dark-navy outline, soft cel shading, low detail. ' +
  'No people, no animals in the foreground, no water and no ditch in the foreground, no fence, no path, no sun, no text, no letters, no numbers.';

export default [
  // The post in the polder that opens the game (src/world/water/jump.ts): a rack of vault poles.
  thing(
    'jump-paal',
    'A wooden rack for pole vaulting poles, standing in the grass: two sturdy upright wooden posts with one wooden crossbar between them near the top, ' +
      'and three very long, slim, straight, light-yellow wooden poles leaning upright against the crossbar, side by side, each much taller than the rack and each with a round flat wooden disc at its bottom end. ' +
      'A small blue-and-white striped pennant flag flies from the top of the left post. Seen from the front. Simple and chunky, like a toy.',
    { size: 360 },
  ),
  // The vault pole itself (src/world/water/JumpGame.tsx turns it about its foot as it swings over the ditch).
  thing(
    'jump-stok',
    'One single pole vaulting pole for jumping over ditches, standing perfectly upright: an extremely long, slim, perfectly straight round wooden pole, exactly vertical, ' +
      'running from the very bottom of the picture to the very top, in the exact middle of the picture. Light-yellow varnished wood with a fine grain. ' +
      'At its bottom end a round, flat, thick wooden disc (the foot plate that keeps it from sinking into the mud), seen from the side, about five times as wide as the pole is thick. ' +
      'Near the top a short band of dark-blue grip tape, and the very top of the pole is simply rounded off, the same light-yellow wood. Only three colours: light-yellow wood, dark blue and the dark-navy outline; no red, no orange, no white. ' +
      'The pole is very thin: about thirty times as tall as it is thick. Nothing else in the picture: no hands, no person, no ground, no water. ' +
      'The background is pure bright magenta (#FF00FF) right up to the dark outline of the pole.',
    { size: 1000, trim: true },
  ),
  // The prize for a row of ditches jumped without getting wet.
  thing(
    'jump-klomp',
    'A trophy: one shiny golden Dutch wooden shoe (a clog, klomp) with a pointed turned-up toe, seen from the side, standing on a small round dark-brown wooden base. A few small yellow sparkles around it.',
    { size: 360 },
  ),
  // The game's backdrop, far behind the ditches: the polder when the island copes well. It is laid side by side with
  // its own mirror image and slides along slowly, so its left and right edges are empty land and sky.
  {
    id: 'jump-polder',
    kind: 'scene',
    aspect: '16:9',
    prompt:
      "Background illustration for a children's game, wide landscape format: a flat Dutch polder on a bright fresh day, seen exactly from the side, like a stage backdrop. " +
      'The bottom third of the picture is one flat, even, bright green meadow that runs from the left edge to the right edge, with a few tiny white and yellow flowers and nothing standing on it. Its top edge, the horizon, is one straight level line at one third of the height of the picture. ' +
      'Far away on the horizon, small: a long low green dike, one old Dutch windmill with four sails left of the middle, a row of five small pollard willows, a tiny village with a pointed church tower right of the middle, and three tiny black-and-white cows in the far meadow. ' +
      'The upper two thirds are a big open light-blue sky with four soft white clouds. ' +
      'At the far left edge and the far right edge of the picture there is only meadow and sky. ' +
      'Bright cheerful colours. ' +
      POLDER_LOOK,
  },
  // The same polder when the island cannot cope yet: sodden and grey.
  {
    id: 'jump-polder-nat',
    kind: 'scene',
    aspect: '16:9',
    ref: 'jump-polder',
    prompt:
      'The same picture as the reference image: the same flat polder seen from the side, the same horizon at exactly the same height, the same windmill, dike, pollard willows, village with church tower and cows in exactly the same places and sizes, exactly the same art style and outline. ' +
      'But now it has rained far too much and the land cannot cope. Change exactly these things and keep everything else the same. ' +
      '1. The sky is overcast: grey-blue, with big heavy dark-grey rain clouds, and thin streaks of rain falling far away on the right. ' +
      '2. The meadow in the bottom third is sodden: dull grey-green and brown instead of bright green, with several wide shallow blue-grey puddles lying on it and patches of brown mud. No flowers. ' +
      '3. All colours are duller and greyer. ' +
      POLDER_LOOK,
  },
];

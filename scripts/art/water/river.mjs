import { thing } from '../kit.mjs';

/** Drawn after an existing picture of something else, only to get the same style: a dark outline as its outermost edge. */
const LIKE = 'The reference image shows a different object: take over only its art style, outline thickness and colouring. The thick dark-navy outline is the outermost edge: there is no white or light border, rim or halo around it.';

// The pictures of Waterland's room for the river: the sand table, the side channel, the sheep to the mound, the inlet.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The channel itself, the water in it and the three river models of the sand table screen are drawn by the
// game (their shape changes); the sheep is the existing `schaap`.

export default [
  // In the world: the sand table by the dike, the spade, and the inlet gate (shut and open).
  thing(
    'zandtafel',
    'A sturdy outdoor sand table for playing with water: a big shallow rectangular wooden tray on four short thick wooden legs, filled to the rim with light yellow sand. ' +
      'A winding bright blue toy river is dug through the sand from one end to the other, with two low ridges of sand along it as tiny dikes and three tiny wooden toy houses with red roofs standing in the sand beside it. ' +
      'A small light blue watering can stands on one corner of the tray. Seen from the front and clearly from above, so we look down into the tray. Wider than it is tall. ' + LIKE,
    { size: 360, ref: 'vestenrek' },
  ),
  thing(
    'graafschep',
    'A long digging spade for digging ditches, standing perfectly upright with its blade at the bottom: a long straight light wooden handle with a wooden T-shaped grip on top, and a long narrow shiny grey steel blade with a rounded point. ' +
      'There is a little brown clay stuck on the blade. Seen exactly from the front. Very much taller than it is wide. ' + LIKE,
    { size: 260, ref: 'shovel' },
  ),
  thing(
    'inlaat-open',
    'A small wooden sluice gate for a ditch, seen exactly from the front, standing open: two sturdy upright dark wooden posts with a thick wooden beam across the top. ' +
      'Between the posts hangs one big flat wooden board of light planks, the gate. It is pulled all the way up, so it hangs high between the posts with its top edge against the beam. ' +
      'Under the board, between the bottom halves of the two posts, there is a big empty opening: nothing is there at all, we look straight through it. ' +
      'A grey metal threaded rod sticks up through the beam, with a big round red hand wheel with four spokes around it on top of the beam. ' +
      'Simple and chunky, like a toy. No water, no ground, no grass.',
    { size: 280 },
  ),
  thing(
    'inlaat',
    'The same small wooden sluice gate as in the reference image: the same two dark wooden posts, the same beam across the top, the same red hand wheel, the same outline and art style, seen exactly from the front. ' +
      'Now the gate is shut: the flat board of light planks is let all the way down, so it stands on the ground between the two posts and closes the whole opening between them from the bottom up to just under the beam. Nothing can get through. ' +
      'The grey metal rod is screwed down, so only a short end of it shows above the red hand wheel. ' +
      'The thick dark-navy outline is the outermost edge: there is no white or light border, rim or halo around it. No water, no ground, no grass.',
    { size: 280, ref: 'inlaat-open' },
  ),
  // On the sand table screen: the watering can you pour the flood with, the little town, and the flag for your guess.
  thing(
    'rivier-gieter',
    'A big light blue plastic watering can, seen exactly from the side, its long spout with a round sprinkler head pointing to the left and its handle on the right. Brimful: a little water sloshes over its rim. ' + LIKE,
    { size: 260, ref: 'watering-can' },
  ),
  thing(
    'rivier-dorpje',
    'A row of tiny wooden toy houses standing side by side, seen exactly from the front: a small white house with a red roof, a little church with a short pointed tower, a small yellow house with an orange roof and a small light blue house with a red roof. ' +
      'Simple painted wooden blocks with tiny dark windows and doors. All of them stand on one perfectly straight, level line. Much wider than it is tall. No ground, no grass.',
    { size: 300, trim: true },
  ),
  thing(
    'rivier-vlag',
    'A small pennant flag on a thin wooden stick, standing upright: a bright yellow triangular cloth flag waving to the right at the top of the stick, with a big orange star sewn on it. The stick ends in a sharp point at the bottom. Only the flag and its stick: no ground, no snow, no grass, no base. ' + LIKE,
    { size: 200, ref: 'shovel' },
  ),
];

import { plant } from '../kit.mjs';

// Oma's stall on Waterland sells plants of wet land (src/world/map.ts, SEEDS). All rooted in the ground.

export default [
  plant('g-reed', 'A clump of common reed: about seven tall thin straight green stalks with long narrow leaves, each ending in a soft feathery light-brown plume at the top. Tall and slim.'),
  plant('g-iris', 'A yellow flag iris: a clump of long upright sword-shaped green leaves with three big bright yellow iris flowers on sturdy stems between them.'),
  plant('g-kingcup', 'A marsh marigold: a low round clump of glossy dark green heart-shaped leaves with seven shiny golden-yellow buttercup-like flowers just above the leaves.'),
  plant('g-fritillary', "A snake's head fritillary: three thin green stems with a few narrow leaves, each stem bending over at the top with one nodding bell-shaped flower hanging down. Two of the bells have a chequered pattern of dark wine-red and cream squares, the third bell is plain creamy white."),
  plant('g-willow', 'A pollard willow tree: a short, thick, knobbly grey-brown trunk with a broad lumpy head at the top, from which a round crown of many thin straight upright branches with narrow fresh green leaves grows. Short and stout.', { ref: 'knotwilg' }),
];

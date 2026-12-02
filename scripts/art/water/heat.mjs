import { plant, thing } from '../kit.mjs';

// The pictures of Waterland's a hot day: the heat goggles and the heat map, shade trees, the shade sail, opa Koos's cool day.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// Older pictures the game uses here too: `tree` (a planted shade tree), `thermometer`, `kat`, `mus`, `watering-can`,
// `huis-c` and the bike shed of the rain job (`fietsenstalling`, `fietsenstalling-groen`). The shade sail on its
// posts, the heat colours and the playground's tiles are drawn by the game itself.

export default [
  // The heat goggles, and the stand at Sami's weather station they hang on.
  thing(
    'hittebril',
    'A pair of chunky heat-camera goggles for a child, seen from the front: one wide bright-orange rubber frame like ski goggles, with one big dark glass visor that shows a smooth rainbow glow from blue on the left through green and yellow to red on the right, a broad grey elastic strap going off to both sides, and a tiny round silver sensor button on top of the frame. Wide and low.',
    { size: 240, trim: true },
  ),
  thing(
    'brilrek',
    'A small wooden stand for hanging things on, standing in the grass: one short sturdy upright wooden post with a little pointed roof of two small boards on top and, just under the roof, one big empty brass hook sticking out at the front. A small plain orange metal plate is screwed to the post lower down. Nothing hangs on the hook. Seen from the front. Simple and chunky, taller than it is wide.',
    { size: 260 },
  ),
  // The cart beside the school: young trees to plant, and room for the rolled-up sail and the bowls.
  thing(
    'boomkar',
    'A wooden hand cart seen from the side, slightly from above: a flat open box of light wooden planks on two big spoked wheels with a long wooden pulling handle resting on the ground on the left. Standing upright in the cart, close together, are four young trees: each a thin straight brown trunk with a small round crown of fresh green leaves and a round root ball wrapped in brown burlap cloth tied with string. Only the cart with the trees: nobody pulling it.',
    { size: 400 },
  ),
  plant(
    'jonge-boom',
    'A young shade tree, just planted: a thin straight brown trunk, tied with one soft band to a slim wooden support stake standing beside it, and at the top a small round crown of fresh light-green leaves. Much taller than it is wide.',
    { size: 300 },
  ),
  thing(
    'schaduwdoek',
    'A rolled-up shade sail: a big thick roll of sturdy sailcloth with broad orange and cream-white stripes, lying on its side and tied around the middle with two loops of thick rope; at each end of the roll a shiny metal ring on a short strap sticks out. Seen from the side, slightly from above. Short and chunky.',
    { size: 260 },
  ),
  thing(
    'drinkbak',
    'A low, wide, round drinking bowl for animals standing on the ground, made of blue glazed pottery, filled to the rim with clear light-blue water with one small white highlight on the water. Seen from the side, clearly from above, so the round water surface is well visible. Wider than it is tall. Only the bowl: no animal.',
    { size: 200, trim: true },
  ),
  thing(
    'glijbaan',
    'A small playground slide for children, seen from the side, slightly from above: on the left a short red metal ladder with four rungs and two yellow hand rails leading up to a little platform, and from the platform a long, bare, shiny silver-grey steel chute that slopes down to the right and flattens out at the bottom. The steel chute is by far the biggest part. Only the slide: no children, no sand, no grass.',
    { size: 360 },
  ),
  // The board by the playground with the heat map of the village.
  thing(
    'hittekaartbord',
    'A wooden notice board standing in the ground on two sturdy wooden posts, with a little wooden roof on top. On the board hangs a big simple map of a small village drawn on cream paper: a few curved brown roads, a wavy blue river along the bottom, and scattered over the map six round patches of colour (one red, one orange, one yellow, two green and one blue), like a colourful heat map. A small paper thermometer picture is pinned in one corner of the map. Seen exactly from the front. No text, no letters, no numbers.',
    { size: 320 },
  ),
  // Opa Koos's cool day (src/world/water/HeatDay.tsx): what he does, each at its own time of day.
  thing(
    'dag-wandelen',
    'A walking set for a grandfather lying together: a pair of sturdy brown walking shoes with green laces, a wooden walking stick with a curved handle lying behind them, and a straw sun hat with a blue band on top. Compact, the three things close together.',
    { size: 280 },
  ),
  thing(
    'dag-gordijnen',
    'A house window seen exactly from the front, in a piece of light yellow wall: a white wooden window frame, and behind the glass two thick orange curtains that are completely closed, meeting in the middle, so nothing of the room can be seen. On the window sill outside lies bright sunlight, and a few bold yellow sun rays come in from the top left corner and stop at the window.',
    { size: 300 },
  ),
  thing(
    'dag-rusten',
    'A cosy resting corner in a cool room: a big soft green armchair with a small cushion, beside it a white electric fan on a stand with its round cage and three blades, and in front of the chair on the floor a round blue tub filled with water for cooling your feet. Nobody is sitting in the chair. Seen from the front, slightly from above. Compact, the three things close together.',
    { size: 320 },
  ),
  thing(
    'dag-raam',
    'A house window seen exactly from the front at night, in a piece of dark blue-grey wall: a white wooden window frame whose two window panels stand wide open, swung outwards to the left and to the right. Through the open window you see a deep dark-blue night sky with a big bright yellow crescent moon and four small yellow stars. Two thin white curved lines of cool breeze blow in through the window.',
    { size: 300 },
  ),
  thing(
    'dag-glas',
    'A tall clear drinking glass filled almost to the top with fresh light-blue water, with two round ice cubes and a small slice of lemon floating in it, and a few small water drops on the outside of the glass. Seen from the front, slightly from above. Taller than it is wide.',
    { size: 220, trim: true },
  ),
];

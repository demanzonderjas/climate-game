import { thing } from '../kit.mjs';

// The pictures of Waterland's the sponge town: the pour test, tiles out and plants in (the garden planner), the wadi.
// Generate with: node --env-file=/Users/demanzonderjas/projects/mikki-world/.env scripts/art/generate.mjs <id> <id> ...
//
// The plants that go into the open soil are pictures that exist already (g-iris, g-kingcup, g-daisy, ...), and so are
// the watering can and the spade. The wadi, the beds and the puddles change shape, so the engine draws those itself.

const TILE = 'plain light grey square concrete paving tiles, the kind of a Dutch garden path';

export default [
  // In the world: the tools, what they move, and where it goes.
  thing('koevoet', 'A crowbar: one long, sturdy steel bar painted bright red, with a flattened chisel tip at one end and a curved forked claw at the other end. It lies diagonally, from the bottom left to the top right of the picture. Only the crowbar, nothing else.', { size: 220 }),
  thing('kruiwagen', 'A garden wheelbarrow, completely empty: a deep green metal tray, one black rubber wheel with a yellow hub at the front, two wooden handles sticking out at the back and two short metal legs. Seen exactly from the side, the wheel on the right and the handles on the left. Only the wheelbarrow: nobody pushing it, nothing in it.', { size: 360 }),
  thing('kruiwagen-vol', `The same garden wheelbarrow as in the reference image: same green metal tray, same black wheel with a yellow hub on the right, same wooden handles on the left, same outline and art style. Now its tray is loaded with a neat pile of ${TILE}, stacked flat on top of each other and sticking out above the rim. Seen exactly from the side. Only the wheelbarrow with the tiles: nobody pushing it.`, { size: 360, ref: 'kruiwagen' }),
  thing('tegelstapel', `A small loose stack of four ${TILE}, lying flat on top of each other and a little askew, one tile leaning against the stack. Seen from the front, slightly from above. Only the tiles.`, { size: 240 }),
  thing('tegelhoop', `A big untidy heap of many ${TILE} dumped on a pile: tiles lying flat, tilted and leaning on each other, a low wide mound, wider than it is tall. Seen from the front, slightly from above. Only the heap of tiles.`, { size: 360 }),
  thing('plantenkrat', 'A low wooden carrying crate with a rope handle at each end, filled to the rim with dark soil in which many young garden plants grow close together: yellow flowers, white daisies, blue cornflowers and fresh green leaves. Seen from the front, slightly from above.', { size: 280 }),
  thing('gietproef', `A school science test standing outdoors: a long low wooden table with three shallow open wooden trays standing on it side by side. The left tray is filled with ${TILE}, the middle tray with a mat of short bright green grass, the right tray with dark soil and a few small flowering plants. A small blue watering can stands on the ground in front of the table leg. Seen from the front, slightly from above.`, { size: 400 }),

  // The garden planner: one tile, the door of the house, the garden shed and the gate to the street.
  thing('tuintegel', 'One single square concrete paving tile seen exactly from straight above: a plain light grey square with slightly rounded corners, a faint speckled concrete texture and a thin bevelled edge. It fills the picture as a perfect square. Only the tile.', { size: 200, trim: true }),
  thing('tuindeur', 'The front door of a cosy Dutch house, shown on its own: a wooden door painted bright red with a small square window in its upper half and a round brass doorknob, set in a white door frame, with one wide grey stone doorstep under it. Seen exactly from the front. Only the door in its frame and the step: no wall, no house.', { size: 280 }),
  thing('tuinschuurtje', 'A small wooden garden shed: upright planks painted blue-green, a sloping dark grey roof, and one closed wooden door in the middle of its front with a round window in it. A rake leans against its side. Seen exactly from the front. Small and simple, like a toy.', { size: 300 }),
  thing('tuinhek', 'A low wooden garden gate standing open: two short white-painted wooden posts with round tops, and a small white picket gate swung wide open to one side on its hinges, so you can walk straight through between the posts. Seen from the front. Only the posts and the gate.', { size: 260 }),
];
